'use client';

export const dynamic = 'force-dynamic';

import {
  Loader2,
  AlertCircle,
  X,
  Plus,
  RefreshCw,
  Trash2,
  Image as ImageIcon,
  Maximize2,
  CheckCircle2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  MoreVertical,
  Home,
  Sparkles,
  Scissors,
  Type,
  Music,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { isRecord } from '@/app/dashboard/response-guards';
import { getApiErrorMessage, readJsonObject } from '@/lib/api-response';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import AzureMediaUpload from '@/components/AzureMediaUpload';
import MediaPostInteractions from './components/MediaPostInteractions';
import { useMediaInteractionsPrefetch } from '@/lib/hooks/useMediaInteractionsPrefetch';
import { useMediaVideoViews } from '@/lib/hooks/useMediaVideoViews';
import VerifiedBadge from '@/components/VerifiedBadge';

/* ─────────────────────────────────────────────────────────────────────────────
   Types + guards
   ───────────────────────────────────────────────────────────────────────────── */

interface MediaItem {
  id: string;
  publicUrl: string;
  blobName: string;
  contentType: string;
  size: number;
  title: string;
  description: string | null;
  category: string | null;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  viewCount?: number;
  approvedAt: string | null;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
    hasVerifiedBadge?: boolean;
    techCenter?: { id: string; name: string } | null;
    isFollowing?: boolean;
  } | null;
}

interface SuggestedUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  bio: string | null;
  followersCount: number;
  hasVerifiedBadge?: boolean;
  techCenter?: { id: string; name: string } | null;
  isFollowing: boolean;
  isSelf?: boolean;
}

interface VideoControlsState {
  currentTime: number;
  duration: number;
  isMuted: boolean;
  isPlaying: boolean;
}

interface MediaPage {
  items: MediaItem[];
  hasMore: boolean;
  totalCount: number;
  statusCounts?: { APPROVED: number; PENDING: number; REJECTED: number };
}

function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function isMediaItem(value: unknown): value is MediaItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.publicUrl === 'string' &&
    typeof value.blobName === 'string' &&
    typeof value.contentType === 'string' &&
    typeof value.size === 'number' &&
    typeof value.title === 'string' &&
    (typeof value.description === 'string' || value.description === null) &&
    (typeof value.category === 'string' || value.category === null) &&
    (value.approvalStatus === 'PENDING' ||
      value.approvalStatus === 'APPROVED' ||
      value.approvalStatus === 'REJECTED') &&
    (value.viewCount === undefined || typeof value.viewCount === 'number') &&
    (typeof value.approvedAt === 'string' || value.approvedAt === null) &&
    typeof value.createdAt === 'string' &&
    (value.user === undefined ||
      value.user === null ||
      (isRecord(value.user) &&
        typeof value.user.id === 'string' &&
        typeof value.user.firstName === 'string' &&
        typeof value.user.lastName === 'string' &&
        (typeof value.user.profileImageUrl === 'string' ||
          value.user.profileImageUrl === null) &&
        (value.user.techCenter === undefined ||
          value.user.techCenter === null ||
          (isRecord(value.user.techCenter) &&
            typeof value.user.techCenter.id === 'string' &&
            typeof value.user.techCenter.name === 'string') &&
        (value.user.isFollowing === undefined ||
          typeof value.user.isFollowing === 'boolean'))))
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Skeletons
   ───────────────────────────────────────────────────────────────────────────── */

function PostCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-video w-full animate-pulse bg-muted" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

function StoriesSkeleton() {
  return (
    <div className="mb-1 -mx-3 sm:-mx-6">
      <div className="flex gap-4 overflow-hidden px-3 pb-3 pt-1 sm:px-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex shrink-0 flex-col items-center gap-2">
            <div className="h-[88px] w-[88px] animate-pulse rounded-full bg-[#e8edf4] p-[3px]">
              <div className="h-full w-full animate-pulse rounded-full bg-muted" />
            </div>
            <div className="h-2.5 w-12 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FullscreenVideo({
  onVideoPlay,
  src,
  title,
}: {
  onVideoPlay: () => void;
  src: string;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  return (
    <div className="relative h-full w-full">
      <video
        data-post-video="true"
        ref={videoRef}
        src={src}
        autoPlay
        playsInline
        preload="auto"
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true);
          onVideoPlay();
        }}
        onPause={() => setIsPlaying(false)}
        className="h-full w-full cursor-pointer object-contain"
      />
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/80 to-transparent px-4 pb-4 pt-10">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}

function SponsoredCreators({ users }: { users: SuggestedUser[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  if (users.length === 0) return null;
  return (
    <div>
      <div className="mb-2.5 flex items-center gap-2">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-gold">
          Sponsored
        </p>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
          Creators to follow
        </span>
      </div>
      <div className="relative">
        <div
          ref={railRef}
          className="flex gap-3 overflow-x-auto pb-1 scrollbar-none"
        >
        {users.map((u) => (
          <div
            key={u.id}
            className="flex h-[230px] w-[170px] shrink-0 flex-col items-center rounded-xl border border-border bg-card px-2.5 py-3 shadow-sm"
          >
            <div className="mb-2.5 flex justify-center">
              {u.profileImageUrl ? (
                <Image
                  src={u.profileImageUrl}
                  alt={`${u.firstName} ${u.lastName}`}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full border-2 border-card object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-card bg-muted text-base font-bold text-foreground shadow-sm">
                  {u.firstName[0]}
                  {u.lastName[0]}
                </div>
              )}
            </div>
            <p className="flex items-center justify-center gap-1 text-center">
              <span
                className="line-clamp-2 text-[11px] font-bold leading-tight text-foreground"
                title={`${u.firstName} ${u.lastName}`}
              >
                {u.firstName} {u.lastName}
              </span>
              {u.hasVerifiedBadge && (
                <VerifiedBadge className="h-3 w-3 shrink-0" />
              )}
            </p>
            {u.techCenter?.name && (
              <p className="mt-0.5 truncate text-center text-[9px] font-medium text-muted-foreground">
                {u.techCenter.name}
              </p>
            )}
            {u.bio && (
              <p className="mt-1 min-h-[44px] flex-1 overflow-y-auto text-center text-[9.5px] leading-3.5 text-muted-foreground [scrollbar-width:thin]">
                {u.bio}
              </p>
            )}
            {!u.bio && <div className="flex-1" />}
            <p className="mt-0.5 text-center text-[9px] font-semibold tabular-nums text-muted-foreground">
              {u.followersCount} {u.followersCount === 1 ? 'follower' : 'followers'}
            </p>
            <div className="mt-auto flex w-full justify-center pt-1.5">
              {u.isSelf ? (
                <span className="rounded-full bg-muted px-3 py-1 text-[10px] font-semibold text-foreground">
                  You
                </span>
              ) : (
                <PostFollowButton
                  userId={u.id}
                  initialFollowing={u.isFollowing}
                />
              )}
            </div>
          </div>
        ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent" />
        <button
          type="button"
          onClick={() =>
            railRef.current?.scrollBy({ left: 220, behavior: 'smooth' })
          }
          aria-label="Scroll to discover more creators"
          title="Scroll to discover more"
          className="absolute -right-1 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition hover:bg-muted"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function PostFollowButton({
  userId,
  initialFollowing,
}: {
  userId: string;
  initialFollowing: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    const next = !following;
    try {
      const response = await fetch(`/api/social/follow/${userId}`, {
        method: next ? 'POST' : 'DELETE',
      });
      if (response.ok) {
        setFollowing(next);
      } else if (response.status === 400) {
        // Already following / cannot follow — sync to server truth
        setFollowing(next ? true : following);
      }
    } catch {
      // keep previous state on network failure
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-60 ${
        following
          ? 'border border-border bg-card text-muted-foreground hover:bg-muted'
          : 'bg-navy text-white hover:bg-navy'
      }`}
    >
      {pending ? '…' : following ? 'Following' : 'Follow'}
    </button>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Page
   ───────────────────────────────────────────────────────────────────────────── */

export default function GalleryPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { viewCounts, recordVideoView } = useMediaVideoViews();

  const [activeFilter, setActiveFilter] = useState<
    'all' | 'photos' | 'videos' | 'mine' | 'saved'
  >('all');
  const [userPostsFilter, setUserPostsFilter] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [deletePostError, setDeletePostError] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const [openPostMenuId, setOpenPostMenuId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [fullscreenMedia, setFullscreenMedia] = useState<MediaItem | null>(null);
  const [videoControls, setVideoControls] = useState<
    Record<string, VideoControlsState>
  >({});
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [postUploadNotice, setPostUploadNotice] = useState<string | null>(null);

  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});

  /* ────────────── Queries ────────────── */

  const {
    data: items = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<MediaItem[]>({
    queryKey: ['gallery-media'],
    queryFn: async () => {
      const response = await fetch('/api/media/list?category=gallery');
      if (!response.ok) throw new Error('Failed to fetch media');
      const data: unknown = await response.json();
      if (!isRecord(data) || data.success !== true || !Array.isArray(data.items)) {
        throw new Error('Failed to load gallery');
      }
      return data.items.filter(isMediaItem);
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const myPostsQuery = useInfiniteQuery<MediaPage>({
    queryKey: ['gallery-my-posts', currentUser?.id],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        category: 'gallery',
        mine: 'true',
        limit: '10',
        offset: String(pageParam),
      });
      const response = await fetch(`/api/media/list?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch your posts');
      const data: unknown = await response.json();
      if (
        !isRecord(data) ||
        data.success !== true ||
        !Array.isArray(data.items) ||
        typeof data.hasMore !== 'boolean' ||
        typeof data.totalCount !== 'number'
      ) {
        throw new Error('Failed to load your posts');
      }
      const statusCounts =
        isRecord(data.statusCounts) &&
          typeof data.statusCounts.APPROVED === 'number' &&
          typeof data.statusCounts.PENDING === 'number' &&
          typeof data.statusCounts.REJECTED === 'number'
          ? {
            APPROVED: data.statusCounts.APPROVED,
            PENDING: data.statusCounts.PENDING,
            REJECTED: data.statusCounts.REJECTED,
          }
          : undefined;
      return {
        items: data.items.filter(isMediaItem),
        hasMore: data.hasMore,
        totalCount: data.totalCount,
        statusCounts,
      };
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length * 10 : undefined,
    enabled: activeFilter === 'mine' && Boolean(currentUser),
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const savedPostsQuery = useQuery<MediaItem[]>({
    queryKey: ['gallery-saved-posts', currentUser?.id],
    queryFn: async () => {
      const response = await fetch('/api/media/list?category=gallery&saved=true');
      if (!response.ok) throw new Error('Failed to fetch saved posts');
      const data: unknown = await response.json();
      if (!isRecord(data) || data.success !== true || !Array.isArray(data.items)) {
        throw new Error('Failed to load saved posts');
      }
      return data.items.filter(isMediaItem);
    },
    enabled: activeFilter === 'saved' && Boolean(currentUser),
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  /* ────────────── Derived data ────────────── */

  const myPosts = useMemo(
    () => myPostsQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [myPostsQuery.data?.pages],
  );
  const savedPosts = useMemo(() => savedPostsQuery.data ?? [], [savedPostsQuery.data]);

  const photos = useMemo(
    () => items.filter((i) => i.contentType.startsWith('image/')),
    [items],
  );
  const videos = useMemo(
    () => items.filter((i) => i.contentType.startsWith('video/')),
    [items],
  );

  const sourceItems =
    activeFilter === 'mine'
      ? myPosts
      : activeFilter === 'saved'
        ? savedPosts
        : activeFilter === 'photos'
          ? photos
          : activeFilter === 'videos'
            ? videos
            : items;

  const visibleItems = useMemo(() => {
    const base =
      activeFilter === 'mine'
        ? myPosts
        : activeFilter === 'saved'
          ? savedPosts
          : activeFilter === 'photos'
            ? photos
            : activeFilter === 'videos'
              ? videos
              : items;
    return userPostsFilter
      ? base.filter((i) => i.user?.id === userPostsFilter.id)
      : base;
  }, [activeFilter, myPosts, savedPosts, photos, videos, items, userPostsFilter]);

  const suggestedUsersQuery = useQuery<SuggestedUser[]>({
    queryKey: ['social', 'suggested'],
    queryFn: async () => {
      const response = await fetch('/api/social/suggested');
      const result: unknown = await response.json();
      if (!response.ok || !isRecord(result) || !Array.isArray(result.users)) {
        return [];
      }
      return result.users.filter(
        (u): u is SuggestedUser => isRecord(u) && typeof u.id === 'string',
      );
    },
    staleTime: 5 * 60 * 1000,
  });
  const suggestedUsers = suggestedUsersQuery.data ?? [];

  useMediaInteractionsPrefetch(
    useMemo(() => visibleItems.map((i) => i.id), [visibleItems]),
  );

  const visibleCount =
    activeFilter === 'mine'
      ? myPostsQuery.data?.pages[0]?.totalCount ?? myPosts.length
      : activeFilter === 'saved'
        ? savedPosts.length
        : activeFilter === 'photos'
          ? photos.length
          : activeFilter === 'videos'
            ? videos.length
            : items.length;

  const myPostStats =
    myPostsQuery.data?.pages[0]?.statusCounts ??
    myPosts.reduce(
      (s, i) => {
        s[i.approvalStatus] += 1;
        return s;
      },
      { APPROVED: 0, PENDING: 0, REJECTED: 0 },
    );

  /* ────────────── Effects ────────────── */

  useEffect(() => {
    if (!openPostMenuId) return;
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (t && !t.closest('[data-post-menu]')) setOpenPostMenuId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPostMenuId(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openPostMenuId]);

  const fullscreenIndex = fullscreenMedia
    ? visibleItems.findIndex((i) => i.id === fullscreenMedia.id)
    : -1;

  const navigateFullscreen = useCallback(
    (direction: 1 | -1) => {
      if (fullscreenIndex < 0) return;
      const next = visibleItems[fullscreenIndex + direction];
      if (next) setFullscreenMedia(next);
    },
    [fullscreenIndex, visibleItems],
  );

  useEffect(() => {
    if (!fullscreenMedia) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenMedia(null);
      if (e.key === 'ArrowLeft') navigateFullscreen(-1);
      if (e.key === 'ArrowRight') navigateFullscreen(1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [fullscreenMedia, navigateFullscreen]);

  useEffect(() => {
    return () => {
      videoRefs.current = {};
    };
  }, []);

  /* ────────────── Handlers ────────────── */

  const handleDeletePost = async (mediaId: string) => {
    setDeletingPostId(mediaId);
    setDeletePostError(null);
    try {
      const response = await fetch('/api/media/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaId }),
      });
      const result = await readJsonObject(response);
      if (!response.ok || result.success !== true) {
        throw new Error(getApiErrorMessage(result, 'Could not delete post'));
      }
      const removePost = (prev: MediaItem[] | undefined) =>
        prev?.filter((i) => i.id !== mediaId);
      queryClient.setQueryData<MediaItem[]>(['gallery-media'], removePost);
      queryClient.setQueryData<InfiniteData<MediaPage>>(
        ['gallery-my-posts', currentUser?.id],
        (prev) =>
          prev
            ? {
              ...prev,
              pages: prev.pages.map((p) => ({
                ...p,
                items: p.items.filter((i) => i.id !== mediaId),
                totalCount: Math.max(0, p.totalCount - 1),
              })),
            }
            : prev,
      );
      queryClient.setQueryData<MediaItem[]>(
        ['gallery-saved-posts', currentUser?.id],
        removePost,
      );
      setFullscreenMedia((prev) => (prev?.id === mediaId ? null : prev));
      void queryClient.invalidateQueries({ queryKey: ['gallery-post-count'] });
      void queryClient.invalidateQueries({
        queryKey: ['gallery-my-posts', currentUser?.id],
      });
    } catch (err) {
      setDeletePostError({
        id: mediaId,
        message: err instanceof Error ? err.message : 'Could not delete post',
      });
    } finally {
      setDeletingPostId(null);
    }
  };

  const handleUploadsComplete = (count: number) => {
    if (count === 0) return;
    setIsCreatePostModalOpen(false);
    setActiveFilter('mine');
    setPostUploadNotice(
      currentUser?.role === 'dev' || currentUser?.role === 'super_admin'
        ? 'Your post is published and visible in the community feed.'
        : 'Your post was submitted for review. It will appear in the community feed after approval.',
    );
    void refetch();
    void myPostsQuery.refetch();
  };

  const updateVideoControls = useCallback(
    (videoId: string, patch: Partial<VideoControlsState>) => {
      setVideoControls((curr) => ({
        ...curr,
        [videoId]: {
          ...(curr[videoId] ?? {
            currentTime: 0,
            duration: 0,
            isMuted: false,
            isPlaying: false,
          }),
          ...patch,
        },
      }));
    },
    [],
  );

  const toggleVideoMute = useCallback(
    (videoId: string) => {
      const video = videoRefs.current[videoId];
      if (!video) return;
      video.muted = !video.muted;
      updateVideoControls(videoId, { isMuted: video.muted });
    },
    [updateVideoControls],
  );

  const openFullscreenMedia = useCallback((item: MediaItem) => {
    Object.values(videoRefs.current).forEach((v) => v?.pause());
    setFullscreenMedia(item);
  }, []);

  const handleVideoPlay = (videoId: string) => {
    Object.entries(videoRefs.current).forEach(([id, v]) => {
      if (id !== videoId && v) v.pause();
    });
  };

  const toggleVideoPlayback = (videoId: string) => {
    const v = videoRefs.current[videoId];
    if (!v) return;
    if (v.paused) {
      handleVideoPlay(videoId);
      void v.play().catch(() => updateVideoControls(videoId, { isPlaying: false }));
    } else {
      v.pause();
    }
  };

  /* ────────────── Flags ────────────── */

  const isRefreshing =
    activeFilter === 'mine'
      ? myPostsQuery.isFetching
      : activeFilter === 'saved'
        ? savedPostsQuery.isFetching
        : isFetching;

  const isInitialLoading =
    activeFilter === 'mine'
      ? myPostsQuery.isLoading
      : activeFilter === 'saved'
        ? savedPostsQuery.isLoading
        : isLoading;

  const activeError =
    activeFilter === 'mine'
      ? myPostsQuery.error && !myPostsQuery.isFetchNextPageError
        ? myPostsQuery.error
        : null
      : activeFilter === 'saved'
        ? savedPostsQuery.error
        : error;

  const handleRefresh = () => {
    void (activeFilter === 'mine'
      ? myPostsQuery.refetch()
      : activeFilter === 'saved'
        ? savedPostsQuery.refetch()
        : refetch());
  };

  const handleTryAgain = () => {
    void (activeFilter === 'mine'
      ? myPostsQuery.refetch()
      : activeFilter === 'saved'
        ? savedPostsQuery.refetch()
        : refetch());
  };

  const statCards = [
    {
      label: 'Total posts',
      value: visibleCount,
      icon: ImageIcon,
      tone: 'bg-card text-foreground border-border',
      accent: 'text-foreground',
    },
    {
      label: 'Live in feed',
      value: myPostStats.APPROVED,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      accent: 'text-emerald-700',
    },
    {
      label: 'In review',
      value: myPostStats.PENDING,
      icon: Loader2,
      tone: 'bg-amber-50 text-amber-800 border-amber-200',
      accent: 'text-amber-700',
    },
    {
      label: 'Needs changes',
      value: myPostStats.REJECTED,
      icon: AlertCircle,
      tone: 'bg-red-50 text-red-800 border-red-200',
      accent: 'text-red-700',
    },
  ];

  /* ────────────── Render ────────────── */

  return (
    <main className="min-h-screen bg-muted text-foreground">

      {/* ── Full-width header: stories + filters + actions ── */}
      <div className="w-full px-3 pt-4 pb-0 sm:px-6">

        {/* ── Stories bar ── */}
        {isLoading && <StoriesSkeleton />}
        {!isLoading && items.length > 0 && (() => {
          const seen = new Set<string>();
          const posters = items
            .filter((i) => i.approvalStatus === 'APPROVED' && i.user?.id)
            .reduce<MediaItem[]>((acc, item) => {
              if (!seen.has(item.user!.id)) {
                seen.add(item.user!.id);
                acc.push(item);
              }
              return acc;
            }, []);

          if (posters.length === 0) return null;

          return (
            <div className="mb-1 -mx-3 sm:-mx-6">
              <div className="flex gap-4 overflow-x-auto px-3 pb-3 pt-1 sm:px-6 scrollbar-none">
                {posters.map((item) => {
                  const u = item.user!;
                  const initials = `${u.firstName[0]}${u.lastName[0]}`;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      title={`View all posts by ${u.firstName} ${u.lastName}`}
                      onClick={() => {
                        setUserPostsFilter({
                          id: u.id,
                          name: `${u.firstName} ${u.lastName}`,
                        });
                        setActiveFilter('all');
                      }}
                      className="flex shrink-0 flex-col items-center gap-2 focus:outline-none group"
                    >
                      {/* gradient ring */}
                      <div className="rounded-full p-[3px] bg-gradient-to-tr from-navy via-chart-4 to-[#90cdf4] shadow-md group-hover:shadow-lg transition-shadow">
                        <div className="rounded-full p-[2.5px] bg-muted">
                          {u.profileImageUrl ? (
                            <Image
                              src={u.profileImageUrl}
                              alt={`${u.firstName} ${u.lastName}`}
                              width={82}
                              height={82}
                              className="rounded-full object-cover"
                              style={{ width: 82, height: 82 }}
                            />
                          ) : (
                            <div
                              className="flex items-center justify-center rounded-full bg-gradient-to-br from-navy to-[#2b6cb0] text-lg font-bold text-white tracking-wide"
                              style={{ width: 82, height: 82 }}
                            >
                              {initials}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="max-w-[72px] truncate text-[11px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                        {u.firstName}
                      </span>
                      <span className="text-[9px] font-medium leading-none text-muted-foreground">
                        View posts
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Header row */}
        <header className="mb-4 flex flex-col gap-2">
          {/* Single tab row with actions on the right */}
          <div
            role="group"
            aria-label="Filter posts"
            className="flex items-center gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 shadow-sm scrollbar-none"
          >
            {(
              [
                ['all', 'Feed'],
                ['mine', 'My posts'],
                ['saved', 'Saved'],
              ] as const
            ).map(([f, label]) => (
              <button
                key={f}
                type="button"
                aria-pressed={activeFilter === f}
                onClick={() => setActiveFilter(f)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 sm:px-4 sm:text-xs ${activeFilter === f
                  ? 'bg-navy text-white shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
              >
                {label}
              </button>
            ))}

            {/* Spacer */}
            <div className="min-w-1 flex-1" />

            {/* Refresh */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-busy={isRefreshing}
              className="shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted disabled:opacity-60 sm:h-8 sm:w-8"
              aria-label="Refresh posts"
            >
              <RefreshCw className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            {/* Create post */}
            <button
              type="button"
              onClick={() => setIsCreatePostModalOpen(true)}
              className="shrink-0 inline-flex h-7 items-center gap-1 rounded-full bg-navy px-2.5 text-[11px] font-semibold text-white transition hover:bg-navy active:scale-95 sm:h-8 sm:px-3 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Post
            </button>
          </div>
        </header>
      </div>

      {/* ── Centred posts feed ── */}
      <div className="mx-auto w-full max-w-xl px-3 pb-3 sm:px-4">

        {postUploadNotice && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <p className="flex-1">{postUploadNotice}</p>
            <button
              type="button"
              onClick={() => setPostUploadNotice(null)}
              aria-label="Dismiss message"
              className="rounded p-0.5 text-emerald-800 hover:bg-emerald-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeFilter === 'mine' && (
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {myPostsQuery.isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[68px] animate-pulse rounded-xl border border-border bg-muted"
                />
              ))
              : statCards.map(({ label, value, icon: Icon, tone, accent }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 ${tone}`}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-70" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium opacity-70">{label}</p>
                    <p className={`text-lg font-bold tabular-nums leading-tight ${accent}`}>
                      {value}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Main layout */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            {/* User posts filter chip */}
            {userPostsFilter && (
              <div className="mb-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-navy/20 bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                  Posts by {userPostsFilter.name}
                  <button
                    type="button"
                    onClick={() => setUserPostsFilter(null)}
                    aria-label="Clear user filter"
                    className="rounded-full p-0.5 hover:bg-navy/10"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              </div>
            )}

            {/* Feed */}
            {isInitialLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <PostCardSkeleton key={i} />
                ))}
              </div>
            ) : activeError ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-red-100 bg-card px-4 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold">Could not load posts</h3>
                <p className="mt-1 text-xs text-muted-foreground">Please try again.</p>
                <button
                  type="button"
                  onClick={handleTryAgain}
                  className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-xs font-semibold text-white hover:bg-navy"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold">
                  {activeFilter === 'mine'
                    ? 'Your gallery is empty'
                    : activeFilter === 'saved'
                      ? 'No saved posts'
                      : activeFilter === 'all'
                        ? 'Your feed starts here'
                        : `No ${activeFilter} to show`}
                </h3>
                <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                  {activeFilter === 'mine'
                    ? 'Share your first photo or video.'
                    : activeFilter === 'saved'
                      ? 'Posts you save appear here.'
                      : activeFilter === 'all'
                        ? 'Share a photo or video to bring your community feed to life.'
                        : 'Try another filter.'}
                </p>
                {activeFilter === 'mine' ? (
                  <button
                    type="button"
                    onClick={() => setIsCreatePostModalOpen(true)}
                    className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-xs font-semibold text-white hover:bg-navy"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create your first post
                  </button>
                ) : activeFilter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className="mt-3 text-xs font-semibold text-foreground hover:underline"
                  >
                    Show all posts
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <div className="grid gap-4 grid-cols-1">
                  {visibleItems.map((item, itemIndex) => {
                    const isVideo = item.contentType.startsWith('video/');
                    const authorId = item.user?.id;
                    const isOwnPost =
                      Boolean(currentUser) && authorId === currentUser?.id;
                    const displayDate =
                      activeFilter === 'mine' &&
                        item.approvalStatus === 'APPROVED' &&
                        item.approvedAt
                        ? item.approvedAt
                        : item.createdAt;
                    const state = videoControls[item.id] ?? {
                      currentTime: 0,
                      duration: 0,
                      isMuted: false,
                      isPlaying: false,
                    };

                    return (
                      <Fragment key={item.id}>
                      <article
                        className="group overflow-hidden rounded-xl border border-border bg-card shadow-sm hover:shadow-md transition-shadow flex flex-col h-full"
                      >
                        <div className="flex flex-col flex-1 overflow-hidden">
                          <div className="flex items-center gap-2 px-3 py-2.5">
                            {item.user?.id ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setUserPostsFilter({
                                    id: item.user!.id,
                                    name: `${item.user!.firstName} ${item.user!.lastName}`,
                                  })
                                }
                                className="shrink-0 rounded-full transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy"
                                aria-label={`Show posts by ${item.user.firstName} ${item.user.lastName}`}
                              >
                                {item.user.profileImageUrl ? (
                                  <Image
                                    src={item.user.profileImageUrl}
                                    alt={`${item.user.firstName} ${item.user.lastName}`}
                                    width={32}
                                    height={32}
                                    className="h-8 w-8 rounded-full object-cover ring-1 ring-border"
                                  />
                                ) : (
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground ring-1 ring-border">
                                    {item.user.firstName[0]}
                                    {item.user.lastName[0]}
                                  </div>
                                )}
                              </button>
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                                U
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <h3 className="flex items-center gap-1 truncate text-sm font-semibold">
                                {item.user?.id ? (
                                  <Link
                                    href={`/dashboard/students/${item.user.id}`}
                                    className="truncate hover:underline"
                                  >
                                    {item.user.firstName} {item.user.lastName}
                                  </Link>
                                ) : (
                                  <span className="truncate">Community</span>
                                )}
                                {item.user?.hasVerifiedBadge && (
                                  <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />
                                )}
                              </h3>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {item.user?.techCenter?.name} ·{' '}
                                {new Date(displayDate).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                            {item.user?.id && !isOwnPost && (
                              <PostFollowButton
                                userId={item.user.id}
                                initialFollowing={item.user.isFollowing === true}
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => openFullscreenMedia(item)}
                              aria-label={`View ${item.title || 'post'} fullscreen`}
                              title="View fullscreen"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            >
                              <Maximize2 className="h-3.5 w-3.5" />
                            </button>
                            {isOwnPost && item.approvalStatus !== 'APPROVED' && (
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.approvalStatus === 'REJECTED'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-amber-50 text-amber-700'
                                  }`}
                              >
                                {item.approvalStatus === 'REJECTED' ? 'Rejected' : 'Pending'}
                              </span>
                            )}
                            {activeFilter === 'mine' && isOwnPost && (
                              <div className="relative shrink-0" data-post-menu>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenPostMenuId((o) =>
                                      o === item.id ? null : item.id,
                                    )
                                  }
                                  aria-label="Post options"
                                  aria-haspopup="menu"
                                  aria-expanded={openPostMenuId === item.id}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                                {openPostMenuId === item.id && (
                                  <div
                                    role="menu"
                                    className="absolute right-0 top-full z-20 mt-1 min-w-32 rounded-lg border border-border bg-card p-1 shadow-lg"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenPostMenuId(null);
                                        setConfirmDelete({
                                          id: item.id,
                                          title: item.title,
                                        });
                                      }}
                                      disabled={deletingPostId === item.id}
                                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                                    >
                                      {deletingPostId === item.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Trash2 className="h-3.5 w-3.5" />
                                      )}
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="relative aspect-video w-full overflow-hidden bg-navy">
                            {isVideo ? (
                              <div className="relative h-full w-full">
                                <video
                                  data-post-video="true"
                                  ref={(el) => {
                                    if (el) videoRefs.current[item.id] = el;
                                  }}
                                  src={item.publicUrl}
                                  playsInline
                                  preload="metadata"
                                  onClick={() => toggleVideoPlayback(item.id)}
                                  className="h-full w-full cursor-pointer object-contain"
                                  onLoadedMetadata={(e) =>
                                    updateVideoControls(item.id, {
                                      duration: e.currentTarget.duration,
                                      isMuted: e.currentTarget.muted,
                                    })
                                  }
                                  onTimeUpdate={(e) =>
                                    updateVideoControls(item.id, {
                                      currentTime: e.currentTarget.currentTime,
                                    })
                                  }
                                  onVolumeChange={(e) =>
                                    updateVideoControls(item.id, {
                                      isMuted: e.currentTarget.muted,
                                    })
                                  }
                                  onPlay={() => {
                                    handleVideoPlay(item.id);
                                    if (item.approvalStatus === 'APPROVED') {
                                      void recordVideoView(item.id);
                                    }
                                    updateVideoControls(item.id, { isPlaying: true });
                                  }}
                                  onPause={() =>
                                    updateVideoControls(item.id, { isPlaying: false })
                                  }
                                />
                                {!state.isPlaying && (
                                  <button
                                    type="button"
                                    onClick={() => toggleVideoPlayback(item.id)}
                                    aria-label={`Play ${item.title || 'video'}`}
                                    className="absolute inset-0 flex items-center justify-center"
                                  >
                                    <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white shadow-lg backdrop-blur-sm transition hover:scale-105 hover:bg-black/60">
                                      <Play className="ml-1 h-6 w-6 fill-current" />
                                    </span>
                                  </button>
                                )}

                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2 pb-2 pt-8">
                                  <div className="flex items-center gap-2 text-white">
                                    <button
                                      type="button"
                                      onClick={() => toggleVideoPlayback(item.id)}
                                      aria-label={state.isPlaying ? 'Pause' : 'Play'}
                                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                                    >
                                      {state.isPlaying ? (
                                        <Pause className="h-3 w-3" />
                                      ) : (
                                        <Play className="h-3 w-3 fill-current" />
                                      )}
                                    </button>
                                    <span className="min-w-0 flex-1 whitespace-nowrap text-[10px] font-medium tabular-nums text-white/90">
                                      {formatVideoTime(state.currentTime)} /{' '}
                                      {formatVideoTime(state.duration)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => toggleVideoMute(item.id)}
                                      aria-label={state.isMuted ? 'Unmute' : 'Mute'}
                                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                                    >
                                      {state.isMuted ? (
                                        <VolumeX className="h-3 w-3" />
                                      ) : (
                                        <Volume2 className="h-3 w-3" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="relative h-full w-full">
                                <Image
                                  src={item.publicUrl}
                                  alt={item.title}
                                  fill
                                  sizes="(max-width: 1024px) 100vw, 60vw"
                                  className="object-contain"
                                />

                              </div>
                            )}
                          </div>

                          {deletePostError?.id === item.id && (
                            <p role="alert" className="px-3 pb-2 text-[11px] text-red-600">
                              {deletePostError.message}
                            </p>
                          )}

                          {item.title && (
                            <div className="px-3 pt-2 pb-0.5">
                              <h4 className="line-clamp-1 text-xs font-semibold leading-snug">
                                {item.title}
                              </h4>
                            </div>
                          )}

                          {item.description && (
                            <div className="px-3 pb-2 flex-1 overflow-hidden">
                              <p className="line-clamp-2 text-[11px] leading-4 text-muted-foreground">
                                {item.description}
                              </p>
                            </div>
                          )}

                          {currentUser && item.approvalStatus === 'APPROVED' && (
                            <MediaPostInteractions
                              mediaId={item.id}
                              showViews={item.contentType.startsWith('video/')}
                              viewCount={viewCounts[item.id] ?? item.viewCount ?? 0}
                              isPostOwner={item.user?.id === currentUser.id}
                              currentUser={{
                                id: currentUser.id,
                                firstName: currentUser.firstName,
                                lastName: currentUser.lastName,
                                profileImageUrl: currentUser.profileImageUrl,
                              }}
                            />
                          )}
                        </div>
                      </article>
                      {itemIndex === 0 && activeFilter === 'all' && !userPostsFilter && (
                        <SponsoredCreators users={suggestedUsers} />
                      )}
                      </Fragment>
                    );
                  })}
                </div>

                {activeFilter === 'mine' && myPostsQuery.hasNextPage && (
                  <div className="mt-4 flex flex-col items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void myPostsQuery.fetchNextPage()}
                      disabled={myPostsQuery.isFetchingNextPage}
                      className="inline-flex h-9 min-w-36 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-60"
                    >
                      {myPostsQuery.isFetchingNextPage ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        'Load more'
                      )}
                    </button>
                    {myPostsQuery.isFetchNextPageError && (
                      <p role="alert" className="text-[11px] text-red-600">
                        Could not load more. Try again.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Delete confirmation */}
        {confirmDelete && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-delete-title"
              className="w-full max-w-sm rounded-xl bg-card p-5 shadow-xl"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 id="confirm-delete-title" className="mt-3 text-base font-semibold">
                Delete this post?
              </h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                &ldquo;{confirmDelete.title || 'Untitled post'}&rdquo; and all its
                comments will be permanently deleted. This cannot be undone.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmDelete.id;
                    setConfirmDelete(null);
                    void handleDeletePost(id);
                  }}
                  className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen */}
        {fullscreenMedia && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fullscreenMedia.title || 'Fullscreen media'}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFullscreenMedia(null);
            }}
          >
            <button
              type="button"
              onClick={() => setFullscreenMedia(null)}
              className="absolute right-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-white/20"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            {fullscreenIndex > 0 && (
              <button
                type="button"
                onClick={() => navigateFullscreen(-1)}
                aria-label="Previous post"
                className="absolute left-3 top-1/2 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {fullscreenIndex >= 0 && fullscreenIndex < visibleItems.length - 1 && (
              <button
                type="button"
                onClick={() => navigateFullscreen(1)}
                aria-label="Next post"
                className="absolute right-3 top-1/2 z-50 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
            {(fullscreenMedia.title || fullscreenMedia.description || fullscreenMedia.user) && (
              <div className="absolute inset-x-0 top-0 z-40 bg-gradient-to-b from-black/80 to-transparent px-5 pb-8 pt-14 pr-16 text-white">
                {fullscreenMedia.user && (
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
                    {fullscreenMedia.user.firstName} {fullscreenMedia.user.lastName}
                    {fullscreenMedia.user.techCenter?.name
                      ? ` · ${fullscreenMedia.user.techCenter.name}`
                      : ''}
                  </p>
                )}
                {fullscreenMedia.title && (
                  <h3 className="mt-0.5 text-sm font-bold leading-snug">
                    {fullscreenMedia.title}
                  </h3>
                )}
                {fullscreenMedia.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-white/80">
                    {fullscreenMedia.description}
                  </p>
                )}
              </div>
            )}
            {fullscreenMedia.contentType.startsWith('video/') ? (
              <FullscreenVideo
                key={fullscreenMedia.id}
                src={fullscreenMedia.publicUrl}
                title={fullscreenMedia.title || 'Video'}
                onVideoPlay={() => {
                  if (fullscreenMedia.approvalStatus === 'APPROVED') {
                    void recordVideoView(fullscreenMedia.id);
                  }
                }}
              />
            ) : (
              <div className="relative h-full w-full">
                <Image
                  src={fullscreenMedia.publicUrl}
                  alt={fullscreenMedia.title || 'Photo'}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority
                />
              </div>
            )}
          </div>
        )}

        {/* Create post modal */}
        {isCreatePostModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-post-title"
              className="w-full max-w-2xl overflow-hidden rounded-2xl bg-card shadow-2xl"
              style={{ maxHeight: '90vh' }}
            >
              <div className="flex items-center justify-between border-b border-border bg-muted px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-white">
                    <ImageIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 id="create-post-title" className="text-[15px] font-bold leading-tight text-foreground">
                      Create post
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Share a photo or video with the community
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatePostModalOpen(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto p-4" style={{ maxHeight: 'calc(90vh - 64px)' }}>
                <AzureMediaUpload
                  label="Drop files here, or click to browse"
                  accept="image/*,video/*"
                  defaultCategory="gallery"
                  showFormWhenEmpty
                  submitLabel="Share post"
                  allowAudio={false}
                  allowMultiple={currentUser?.role === 'dev'}
                  onAllUploadsComplete={handleUploadsComplete}
                />

                {/* Coming soon tools */}
                <div className="mt-4 border-t border-border pt-4">
                  <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    More options
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { icon: Sparkles, label: 'Create with Atbriz AI' },
                      { icon: Scissors, label: 'Edit with CapCut' },
                      { icon: Type, label: 'Add text' },
                      { icon: Music, label: 'Add music' },
                    ].map(({ icon: Icon, label }) => (
                      <button
                        key={label}
                        type="button"
                        disabled
                        title="Coming soon"
                        className="flex cursor-not-allowed flex-col items-center gap-1.5 rounded-xl border border-dashed border-border bg-muted px-2 py-3 text-center opacity-70"
                      >
                        <Icon className="h-[18px] w-[18px] text-muted-foreground" />
                        <span className="text-[10.5px] font-semibold leading-tight text-muted-foreground">
                          {label}
                        </span>
                        <span className="rounded-full bg-muted px-1.5 py-px text-[8px] font-bold uppercase tracking-wide text-muted-foreground">
                          Soon
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}