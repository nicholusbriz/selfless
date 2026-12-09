'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Loader2,
  AlertCircle,
  X,
  Plus,
  ImageIcon,
} from 'lucide-react';
import {
  useInfiniteQuery,
  useQuery,
  useMutation,
} from '@tanstack/react-query';
import { useAuth } from '@/lib/hooks/useAuth';
import { isRecord } from '@/app/dashboard/response-guards';
import AzureMediaUpload from '@/components/AzureMediaUpload';
import { StoriesBar } from './components/StoriesBar';
import { FeedPost } from './components/FeedPost';
import { FeedSidebar } from './components/FeedSidebar';
import MediaPostInteractions from './components/MediaPostInteractions';

/* ─────────────────────────────────────────────────────────────────────────────
   Types
   ───────────────────────────────────────────────────────────────────────────── */

interface FeedPostType {
  id: string;
  mediaUrl: string;
  contentType: string;
  title: string;
  description: string | null;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
    hasVerifiedBadge?: boolean;
  };
  techCenter?: { name: string } | null;
  createdAt: string;
  stats: {
    likes: number;
    comments: number;
    isLiked: boolean;
    isSaved: boolean;
  };
}

interface FeedResponse {
  posts: FeedPostType[];
  hasMore: boolean;
  nextOffset: number;
}

interface StoryUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  hasNewStory: boolean;
}

interface TrendingPost {
  id: string;
  title: string;
  author: { firstName: string; lastName: string };
  likeCount: number;
  commentCount: number;
  image?: string;
}

interface SuggestedUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  techCenter?: string;
  postCount?: number;
}

/* ─────────────────────────────────────────────────────────────────────────────
   Type Guards
   ───────────────────────────────────────────────────────────────────────────── */

function isFeedResponse(value: unknown): value is FeedResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.posts) &&
    typeof value.hasMore === 'boolean' &&
    typeof value.nextOffset === 'number'
  );
}

function isFeedPost(value: unknown): value is FeedPostType {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.mediaUrl === 'string' &&
    typeof value.contentType === 'string' &&
    typeof value.title === 'string' &&
    (value.description === null || typeof value.description === 'string') &&
    isRecord(value.author) &&
    isRecord(value.stats)
  );
}

function isStoryUser(value: unknown): value is StoryUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (value.profileImageUrl === null || typeof value.profileImageUrl === 'string') &&
    typeof value.hasNewStory === 'boolean'
  );
}

function isTrendingPost(value: unknown): value is TrendingPost {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.likeCount === 'number' &&
    typeof value.commentCount === 'number'
  );
}

function isSuggestedUser(value: unknown): value is SuggestedUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (value.profileImageUrl === null || typeof value.profileImageUrl === 'string')
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Skeletons
   ───────────────────────────────────────────────────────────────────────────── */

function PostCardSkeleton() {
  return (
    <div className="mb-4 overflow-hidden rounded-lg border border-[#e2e8f0] bg-white">
      <div className="flex items-center gap-3 border-b border-[#e2e8f0] px-4 py-3">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#f1f5f9]" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-[#f1f5f9]" />
          <div className="h-2.5 w-16 animate-pulse rounded bg-[#f1f5f9]" />
        </div>
      </div>
      <div className="aspect-square w-full animate-pulse bg-[#f1f5f9]" />
    </div>
  );
}

function StoriesSkeleton() {
  return (
    <div className="mb-4 flex gap-3 rounded-xl border border-[#e2e8f0] bg-white p-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-20 w-20 shrink-0 animate-pulse rounded-xl bg-[#f1f5f9]"
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Main Page
   ───────────────────────────────────────────────────────────────────────────── */

export default function GalleryPage() {
  const { user: currentUser } = useAuth();
  const observerTarget = useRef<HTMLDivElement>(null);

  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [postUploadNotice, setPostUploadNotice] = useState<string | null>(null);

  /* ────────────── Feed Query ────────────── */

  const feedQuery = useInfiniteQuery<FeedResponse>({
    queryKey: ['gallery-feed'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const response = await fetch(
        `/api/media/feed?offset=${pageParam}&limit=10`
      );
      if (!response.ok) throw new Error('Failed to fetch feed');
      const data: unknown = await response.json();
      if (!isFeedResponse(data)) throw new Error('Invalid feed response');
      return data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextOffset : undefined,
    staleTime: 2 * 60 * 1000,
  });

  /* ────────────── Stories Query ────────────── */

  const storiesQuery = useQuery<StoryUser[]>({
    queryKey: ['gallery-stories'],
    queryFn: async () => {
      const response = await fetch('/api/media/stories');
      if (!response.ok) throw new Error('Failed to fetch stories');
      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data.users)) {
        throw new Error('Invalid stories response');
      }
      return data.users.filter(isStoryUser);
    },
    staleTime: 10 * 60 * 1000,
  });

  /* ────────────── Trending Query ────────────── */

  const trendingQuery = useQuery<TrendingPost[]>({
    queryKey: ['gallery-trending'],
    queryFn: async () => {
      const response = await fetch('/api/media/trending');
      if (!response.ok) throw new Error('Failed to fetch trending');
      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data.posts)) {
        throw new Error('Invalid trending response');
      }
      return data.posts.filter(isTrendingPost);
    },
    staleTime: 10 * 60 * 1000,
  });

  /* ────────────── Suggested Users Query ────────────── */

  const suggestedQuery = useQuery<SuggestedUser[]>({
    queryKey: ['gallery-suggested'],
    queryFn: async () => {
      const response = await fetch('/api/media/suggested-users');
      if (!response.ok) throw new Error('Failed to fetch suggested users');
      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data.users)) {
        throw new Error('Invalid suggested users response');
      }
      return data.users.filter(isSuggestedUser);
    },
    staleTime: 10 * 60 * 1000,
  });

  /* ────────────── Mutations ────────────── */

  const likeMutation = useMutation({
    mutationFn: async (mediaId: string) => {
      const response = await fetch(`/api/media/${mediaId}/likes`, {
        method: 'PUT',
      });
      if (!response.ok) throw new Error('Failed to like');
      return response.json();
    },
    onSuccess: () => {
      void feedQuery.refetch();
      void trendingQuery.refetch();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (mediaId: string) => {
      const response = await fetch(`/api/media/${mediaId}/saves`, {
        method: 'PUT',
      });
      if (!response.ok) throw new Error('Failed to save');
      return response.json();
    },
  });

  /* ────────────── Infinite Scroll ────────────── */

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && feedQuery.hasNextPage) {
          void feedQuery.fetchNextPage();
        }
      },
      { threshold: 0.5 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [feedQuery.hasNextPage, feedQuery]);

  /* ────────────── Handlers ────────────── */

  const handleUploadsComplete = (count: number) => {
    if (count === 0) return;
    setIsCreatePostModalOpen(false);
    setPostUploadNotice(
      currentUser?.role === 'dev' || currentUser?.role === 'super_admin'
        ? 'Your post is live in the feed!'
        : 'Your post was submitted for review and will appear after approval.'
    );
    void feedQuery.refetch();
    void trendingQuery.refetch();
  };

  /* ────────────── Derived Data ────────────── */

  const posts = useMemo(
    () => feedQuery.data?.pages.flatMap((p) => p.posts) ?? [],
    [feedQuery.data?.pages]
  );

  const stories = storiesQuery.data ?? [];
  const trending = trendingQuery.data ?? [];
  const suggested = suggestedQuery.data ?? [];

  /* ────────────── Render ────────────── */

  return (
    <main className="min-h-screen bg-[#f8fafc]">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#0f172a]">Community Feed</h1>
            <p className="mt-1 text-sm text-[#64748b]">
              Photos and videos from your community
            </p>
          </div>

          <button
            onClick={() => setIsCreatePostModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1a365d] px-4 py-2.5 font-semibold text-white transition hover:bg-[#14294a] active:scale-95"
          >
            <Plus className="h-5 w-5" />
            Create Post
          </button>
        </div>

        {/* Success Notice */}
        {postUploadNotice && (
          <div className="mb-4 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <div className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-emerald-700" />
            <p className="flex-1">{postUploadNotice}</p>
            <button
              onClick={() => setPostUploadNotice(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Feed Column */}
          <div className="lg:col-span-2 space-y-4">
            {/* Stories Bar */}
            {storiesQuery.isLoading ? (
              <StoriesSkeleton />
            ) : stories.length > 0 ? (
              <StoriesBar
                users={stories}
                onAddStory={() => setIsCreatePostModalOpen(true)}
                onViewStory={(userId) => {
                  console.log('View story:', userId);
                }}
              />
            ) : null}

            {/* Posts Feed */}
            {feedQuery.isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <PostCardSkeleton key={i} />
                ))}
              </div>
            ) : feedQuery.isError ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 p-6">
                <AlertCircle className="h-12 w-12 text-red-600" />
                <h3 className="mt-3 text-lg font-semibold text-red-900">
                  Failed to load feed
                </h3>
                <p className="mt-1 text-sm text-red-700">
                  {feedQuery.error?.message || 'Please try again later'}
                </p>
                <button
                  onClick={() => void feedQuery.refetch()}
                  className="mt-4 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                >
                  Try Again
                </button>
              </div>
            ) : posts.length === 0 ? (
              <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-dashed border-[#cbd5e1] bg-white p-6">
                <ImageIcon className="h-12 w-12 text-[#cbd5e1]" />
                <h3 className="mt-3 text-lg font-semibold text-[#0f172a]">
                  No posts yet
                </h3>
                <p className="mt-1 text-sm text-[#64748b]">
                  Be the first to share a photo or video
                </p>
                <button
                  onClick={() => setIsCreatePostModalOpen(true)}
                  className="mt-4 rounded-lg bg-[#1a365d] px-4 py-2 font-semibold text-white hover:bg-[#14294a]"
                >
                  Create First Post
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {posts.map((post) => (
                    <div key={post.id} className="relative">
                      <FeedPost
                        {...post}
                        onLike={() => void likeMutation.mutateAsync(post.id)}
                        onComment={() => {
                          console.log('Comment on:', post.id);
                        }}
                        onSave={() => void saveMutation.mutateAsync(post.id)}
                        onMenu={() => {
                          console.log('Menu for:', post.id);
                        }}
                      />
                      {currentUser && (
                        <div className="mt-2 px-4">
                          <MediaPostInteractions
                            mediaId={post.id}
                            currentUser={{
                              id: currentUser.id,
                              firstName: currentUser.firstName,
                              lastName: currentUser.lastName,
                              profileImageUrl: currentUser.profileImageUrl,
                            }}
                            showCommentInput={false}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Infinite scroll observer */}
                <div ref={observerTarget} className="py-4">
                  {feedQuery.isFetchingNextPage ? (
                    <div className="flex justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-[#1a365d]" />
                    </div>
                  ) : feedQuery.hasNextPage ? (
                    <p className="text-center text-sm text-[#64748b]">
                      Scroll for more
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </div>

          {/* Sidebar */}
          <div className="hidden lg:block">
            {trendingQuery.isLoading || suggestedQuery.isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-64 animate-pulse rounded-lg border border-[#e2e8f0] bg-[#f1f5f9]"
                  />
                ))}
              </div>
            ) : (
              <FeedSidebar
                trendingPosts={trending}
                suggestedUsers={suggested}
                onFollowClick={(userId) => {
                  console.log('Follow:', userId);
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Create Post Modal */}
      {isCreatePostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
            style={{ maxHeight: '90vh' }}
          >
            <div className="flex items-center justify-between border-b border-[#e2e8f0] p-4">
              <h2 className="text-lg font-semibold text-[#0f172a]">
                Create Post
              </h2>
              <button
                onClick={() => setIsCreatePostModalOpen(false)}
                className="rounded p-1 text-[#64748b] hover:bg-[#f1f5f9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4">
              <AzureMediaUpload
                label="Drop files here or click to browse"
                accept="image/*,video/*"
                defaultCategory="gallery"
                showFormWhenEmpty
                submitLabel="Publish Post"
                allowAudio={false}
                allowMultiple={currentUser?.role === 'dev'}
                onAllUploadsComplete={handleUploadsComplete}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
