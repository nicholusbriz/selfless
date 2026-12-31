'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  Bookmark,
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Reply,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApiErrorMessage, isJsonObject } from '@/lib/api-response';
import { MAX_MEDIA_COMMENT_LENGTH } from '@/lib/media-comments';
import {
  isMediaInteractionsPending,
  subscribeMediaInteractionsPending,
} from '@/lib/hooks/useMediaInteractionsPrefetch';

interface MediaInteractions {
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
}

interface MediaComment {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  pending?: boolean;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
  };
}

interface MediaViewer {
  viewedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
  };
}

const EMPTY_MEDIA_COMMENTS: MediaComment[] = [];

function isMediaInteractions(value: unknown): value is MediaInteractions {
  return (
    isJsonObject(value) &&
    typeof value.likeCount === 'number' &&
    typeof value.commentCount === 'number' &&
    typeof value.isLiked === 'boolean' &&
    typeof value.isSaved === 'boolean'
  );
}

function isMediaComment(value: unknown): value is MediaComment {
  if (
    !isJsonObject(value) ||
    typeof value.id !== 'string' ||
    (value.parentId !== null && typeof value.parentId !== 'string') ||
    typeof value.content !== 'string' ||
    typeof value.createdAt !== 'string' ||
    !isJsonObject(value.author)
  ) {
    return false;
  }

  return (
    typeof value.author.id === 'string' &&
    typeof value.author.firstName === 'string' &&
    typeof value.author.lastName === 'string' &&
    (typeof value.author.profileImageUrl === 'string' ||
      value.author.profileImageUrl === null)
  );
}

function isMediaViewer(value: unknown): value is MediaViewer {
  return (
    isJsonObject(value) &&
    typeof value.viewedAt === 'string' &&
    isJsonObject(value.user) &&
    typeof value.user.id === 'string' &&
    typeof value.user.firstName === 'string' &&
    typeof value.user.lastName === 'string' &&
    (typeof value.user.profileImageUrl === 'string' ||
      value.user.profileImageUrl === null)
  );
}

export default function MediaPostInteractions({
  mediaId,
  currentUser,
  isPostOwner = false,
  showViews = false,
  viewCount = 0,
  showLikes = false,
  showCommentInput = false,
}: {
  mediaId: string;
  currentUser: MediaComment['author'];
  isPostOwner?: boolean;
  showViews?: boolean;
  viewCount?: number;
  showLikes?: boolean;
  showCommentInput?: boolean;
}) {
  const queryClient = useQueryClient();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [content, setContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<MediaComment | null>(null);
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | null>(null);
  const [viewerListOpen, setViewerListOpen] = useState(false);
  const commentMenuRef = useRef<HTMLDivElement | null>(null);

  // Close the comment options menu when clicking outside it
  useEffect(() => {
    if (!openCommentMenuId) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        commentMenuRef.current &&
        !commentMenuRef.current.contains(event.target as Node)
      ) {
        setOpenCommentMenuId(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [openCommentMenuId]);

  const batchPending = useSyncExternalStore(
    subscribeMediaInteractionsPending,
    () => isMediaInteractionsPending(mediaId),
  );

  const interactionsQuery = useQuery<MediaInteractions>({
    queryKey: ['media-interactions', mediaId],
    enabled: !batchPending,
    queryFn: async () => {
      const response = await fetch(`/api/media/${mediaId}/interactions`);
      const result: unknown = await response.json();
      if (!response.ok || !isJsonObject(result) || !isMediaInteractions(result)) {
        throw new Error(getApiErrorMessage(result, 'Could not load post interactions'));
      }
      return result;
    },
    staleTime: 120 * 1000,
  });

  const commentsQuery = useQuery<MediaComment[]>({
    queryKey: ['media-comments', mediaId],
    queryFn: async () => {
      const response = await fetch(`/api/media/${mediaId}/comments`);
      const result: unknown = await response.json();
      const responseComments = isJsonObject(result) ? result.comments : null;
      if (
        !response.ok ||
        !Array.isArray(responseComments) ||
        !responseComments.every(isMediaComment)
      ) {
        throw new Error(getApiErrorMessage(result, 'Could not load comments'));
      }
      return responseComments;
    },
    enabled: commentsOpen,
    staleTime: 120 * 1000,
  });

  const viewersQuery = useQuery<MediaViewer[]>({
    queryKey: ['media-viewers', mediaId, currentUser.id],
    enabled: showViews && isPostOwner && viewerListOpen,
    queryFn: async () => {
      const response = await fetch(`/api/media/${mediaId}/views`);
      const result: unknown = await response.json();
      const responseViewers = isJsonObject(result) ? result.viewers : null;
      if (
        !response.ok ||
        !Array.isArray(responseViewers) ||
        !responseViewers.every(isMediaViewer)
      ) {
        throw new Error(getApiErrorMessage(result, 'Could not load video viewers'));
      }
      return responseViewers;
    },
    staleTime: 60 * 1000,
  });

  const likeMutation = useMutation({
    mutationFn: async (liked: boolean) => {
      const response = await fetch(`/api/media/${mediaId}/likes`, {
        method: liked ? 'PUT' : 'DELETE',
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        !isJsonObject(result) ||
        typeof result.likeCount !== 'number' ||
        typeof result.isLiked !== 'boolean'
      ) {
        throw new Error(getApiErrorMessage(result, 'Could not update like'));
      }
      return {
        likeCount: result.likeCount,
        isLiked: result.isLiked,
      };
    },
    onMutate: async (liked) => {
      const queryKey = ['media-interactions', mediaId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<MediaInteractions>(queryKey);
      if (previous) {
        queryClient.setQueryData<MediaInteractions>(queryKey, {
          ...previous,
          isLiked: liked,
          likeCount: Math.max(0, previous.likeCount + (liked ? 1 : -1)),
        });
      }
      return { previous };
    },
    onError: (_error, _liked, context) => {
      if (context?.previous) {
        queryClient.setQueryData<MediaInteractions>(
          ['media-interactions', mediaId],
          (current) =>
            current
              ? {
                  ...current,
                  isLiked: context.previous?.isLiked ?? current.isLiked,
                  likeCount: context.previous?.likeCount ?? current.likeCount,
                }
              : context.previous,
        );
      }
    },
    onSuccess: (result) => {
      queryClient.setQueryData<MediaInteractions>(
        ['media-interactions', mediaId],
        (previous) => previous ? { ...previous, ...result } : previous,
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['media-interactions', mediaId] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (saved: boolean) => {
      const response = await fetch(`/api/media/${mediaId}/saves`, {
        method: saved ? 'PUT' : 'DELETE',
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        !isJsonObject(result) ||
        typeof result.isSaved !== 'boolean'
      ) {
        throw new Error(getApiErrorMessage(result, 'Could not save post'));
      }
      return result.isSaved;
    },
    onMutate: async (saved) => {
      const queryKey = ['media-interactions', mediaId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<MediaInteractions>(queryKey);
      if (previous) {
        queryClient.setQueryData<MediaInteractions>(queryKey, {
          ...previous,
          isSaved: saved,
        });
      }
      return { previous };
    },
    onError: (_error, _saved, context) => {
      if (context?.previous) {
        queryClient.setQueryData<MediaInteractions>(
          ['media-interactions', mediaId],
          (current) =>
            current
              ? { ...current, isSaved: context.previous?.isSaved ?? current.isSaved }
              : context.previous,
        );
      }
    },
    onSuccess: (isSaved) => {
      queryClient.setQueryData<MediaInteractions>(
        ['media-interactions', mediaId],
        (previous) => previous ? { ...previous, isSaved } : previous,
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['media-interactions', mediaId] });
      void queryClient.invalidateQueries({ queryKey: ['gallery-saved-posts'] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (variables: {
      content: string;
      parentId: string | null;
      optimisticId: string;
    }) => {
      const response = await fetch(`/api/media/${mediaId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: variables.content,
          parentId: variables.parentId,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok || !isJsonObject(result) || !isMediaComment(result.comment)) {
        throw new Error(getApiErrorMessage(result, 'Could not post comment'));
      }
      return { comment: result.comment, optimisticId: variables.optimisticId };
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ['media-comments', mediaId] });
      await queryClient.cancelQueries({ queryKey: ['media-interactions', mediaId] });
      const optimisticComment: MediaComment = {
        id: variables.optimisticId,
        parentId: variables.parentId,
        content: variables.content,
        createdAt: new Date().toISOString(),
        pending: true,
        author: currentUser,
      };
      queryClient.setQueryData<MediaComment[]>(
        ['media-comments', mediaId],
        (previous = []) => [...previous, optimisticComment],
      );
      queryClient.setQueryData<MediaInteractions>(
        ['media-interactions', mediaId],
        (previous) =>
          previous
            ? { ...previous, commentCount: previous.commentCount + 1 }
            : previous,
      );
      setContent('');
      return { optimisticId: variables.optimisticId };
    },
    onError: (_error, _variables, context) => {
      if (context) {
        queryClient.setQueryData<MediaComment[]>(
          ['media-comments', mediaId],
          (previous = []) => previous.filter((comment) => comment.id !== context.optimisticId),
        );
        queryClient.setQueryData<MediaInteractions>(
          ['media-interactions', mediaId],
          (previous) =>
            previous
              ? { ...previous, commentCount: Math.max(0, previous.commentCount - 1) }
              : previous,
        );
        setContent(_variables.content);
      }
    },
    onSuccess: ({ comment, optimisticId }) => {
      queryClient.setQueryData<MediaComment[]>(
        ['media-comments', mediaId],
        (previous = []) => {
          const optimisticIndex = previous.findIndex((item) => item.id === optimisticId);
          if (optimisticIndex === -1) return [...previous, comment];
          return previous.map((item) => item.id === optimisticId ? comment : item);
        },
      );
      setReplyingTo(null);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['media-comments', mediaId] });
      void queryClient.invalidateQueries({ queryKey: ['media-interactions', mediaId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await fetch(
        `/api/media/${mediaId}/comments/${commentId}`,
        { method: 'DELETE' },
      );
      const result: unknown = await response.json();
      const deletedIds = isJsonObject(result) ? result.deletedIds : null;
      if (
        !response.ok ||
        !Array.isArray(deletedIds) ||
        !deletedIds.every((id) => typeof id === 'string')
      ) {
        throw new Error(getApiErrorMessage(result, 'Could not delete comment'));
      }
      return deletedIds.filter((id): id is string => typeof id === 'string');
    },
    onSuccess: (deletedIds) => {
      const deleted = new Set(deletedIds);
      queryClient.setQueryData<MediaComment[]>(
        ['media-comments', mediaId],
        (previous = []) => previous.filter((comment) => !deleted.has(comment.id)),
      );
      queryClient.setQueryData<MediaInteractions>(
        ['media-interactions', mediaId],
        (previous) =>
          previous
            ? {
                ...previous,
                commentCount: Math.max(0, previous.commentCount - deletedIds.length),
              }
            : previous,
      );
      if (replyingTo && deleted.has(replyingTo.id)) setReplyingTo(null);
    },
  });

  const comments = commentsQuery.data ?? EMPTY_MEDIA_COMMENTS;
  const commentIsOverLimit = content.length > MAX_MEDIA_COMMENT_LENGTH;
  const commentsByParent = useMemo(() => {
    const grouped = new Map<string | null, MediaComment[]>();
    for (const comment of comments) {
      const siblings = grouped.get(comment.parentId) ?? [];
      siblings.push(comment);
      grouped.set(comment.parentId, siblings);
    }
    return grouped;
  }, [comments]);

  const renderComment = (comment: MediaComment, depth = 0): ReactNode => (
    <div
      key={comment.id}
      className="border-l border-[#E8EBF0] pl-3"
      style={{ marginLeft: `${Math.min(depth * 16, 64)}px` }}
    >
      <div className="flex items-start gap-2.5">
        {comment.author.profileImageUrl ? (
          <Image
            src={comment.author.profileImageUrl}
            alt=""
            width={30}
            height={30}
            unoptimized
            className="h-7 w-7 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8ECF3] text-[10px] font-semibold text-foreground">
            {comment.author.firstName[0]}{comment.author.lastName[0]}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs font-semibold text-foreground">
              {comment.author.firstName} {comment.author.lastName}
              <span className="ml-2 font-normal text-[#9AA3B1]">
                {new Date(comment.createdAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            </p>
            {comment.author.id === currentUser.id && !comment.pending && (
              <div ref={commentMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setOpenCommentMenuId((openId) =>
                      openId === comment.id ? null : comment.id,
                    )
                  }
                  aria-label="Comment options"
                  aria-haspopup="menu"
                  aria-expanded={openCommentMenuId === comment.id}
                  className="rounded p-1 text-[#9AA3B1] transition hover:bg-[#EEF0F4] hover:text-[#526078]"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
                {openCommentMenuId === comment.id && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-10 mt-1 min-w-36 rounded-lg border border-[#E1E5EB] bg-card p-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenCommentMenuId(null);
                        deleteMutation.mutate(comment.id);
                      }}
                      disabled={deleteMutation.isPending}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete comment
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <p className={`mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-[#526078] ${comment.pending ? 'opacity-70' : ''}`}>
            {comment.content}
            {comment.pending && (
              <span className="ml-2 text-xs text-[#8A93A2]">Sending...</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setReplyingTo(comment);
              setCommentsOpen(true);
            }}
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#526078] hover:text-foreground"
          >
            <Reply className="h-3 w-3" />
            Reply
          </button>
        </div>
      </div>
      <div className="mt-3 space-y-3">
        {(commentsByParent.get(comment.id) ?? []).map((reply) =>
          renderComment(reply, depth + 1),
        )}
      </div>
    </div>
  );

  const interactions = interactionsQuery.data;
  const renderViewControl = () => {
    if (!showViews) return null;
    const count = viewCount.toLocaleString();
    const className = `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
      showCommentInput
        ? 'text-white hover:bg-white/15'
        : 'text-muted-foreground hover:bg-indigo-50 hover:text-indigo-600'
    }`;

    return isPostOwner ? (
      <button
        type="button"
        onClick={() => setViewerListOpen(true)}
        aria-label={`View ${count} video viewers`}
        aria-expanded={viewerListOpen}
        className={className}
      >
        <Eye className="h-4 w-4" />
        {count}
      </button>
    ) : (
      <span className={className} aria-label={`${count} video views`}>
        <Eye className="h-4 w-4" />
        {count}
      </span>
    );
  };
  const renderLikeControl = (compact = false) => (
    <button
      type="button"
      onClick={() => likeMutation.mutate(!interactions?.isLiked)}
      disabled={!interactions || likeMutation.isPending}
      aria-pressed={interactions?.isLiked ?? false}
      aria-label={interactions?.isLiked ? 'Unlike post' : 'Like post'}
      className={`group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 disabled:cursor-wait disabled:opacity-60 ${
        compact
          ? interactions?.isLiked
            ? 'bg-rose-500/25 text-rose-100 hover:bg-rose-500/35'
            : 'text-white hover:bg-white/15'
          : interactions?.isLiked
            ? 'bg-rose-50 text-rose-600'
            : 'text-muted-foreground hover:bg-rose-50 hover:text-rose-600'
      }`}
    >
      {likeMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart
          className={`h-4 w-4 transition-transform duration-200 group-active:scale-125 ${
            interactions?.isLiked ? 'fill-current' : ''
          }`}
        />
      )}
      <span className="tabular-nums">{interactions?.likeCount ?? '—'}</span>
      <span className="sr-only">likes</span>
    </button>
  );
  const renderSaveControl = () => (
    <button
      type="button"
      onClick={() => saveMutation.mutate(!interactions?.isSaved)}
      disabled={!interactions || saveMutation.isPending}
      aria-pressed={interactions?.isSaved ?? false}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 disabled:cursor-wait disabled:opacity-60 ${
        interactions?.isSaved
          ? 'bg-indigo-50 text-indigo-600'
          : 'text-muted-foreground hover:bg-indigo-50 hover:text-indigo-600'
      }`}
    >
      {saveMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Bookmark className={`h-4 w-4 ${interactions?.isSaved ? 'fill-current' : ''}`} />
      )}
      {interactions?.isSaved ? 'Saved' : 'Save'}
    </button>
  );

  return (
    <div className={showCommentInput ? '' : 'border-t border-[#EEF0F4]'}>
      {!showCommentInput && (
        <div className="flex items-center gap-1.5 px-3 py-2.5">
          {renderLikeControl()}
          <button
            type="button"
            onClick={() => setCommentsOpen((open) => !open)}
            aria-expanded={commentsOpen}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              commentsOpen
                ? 'bg-indigo-50 text-indigo-600'
                : 'text-muted-foreground hover:bg-indigo-50 hover:text-indigo-600'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span className="tabular-nums">{interactions?.commentCount ?? (commentsOpen ? comments.length : '—')}</span>
            <span>Comments</span>
          </button>
          <div className="ml-auto flex items-center gap-1">
            {renderViewControl()}
            {renderSaveControl()}
          </div>
        </div>
      )}

      {showCommentInput && (showViews || showLikes) && (
        <div className="flex items-center justify-end gap-1 px-2 py-1">
          {showViews && renderViewControl()}
          {showLikes && renderLikeControl(true)}
        </div>
      )}

      {viewerListOpen && isPostOwner && showViews && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Video viewers"
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/55 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setViewerListOpen(false);
          }}
        >
          <section className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-2xl">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">Video viewers</h2>
                <p className="text-xs text-muted-foreground">
                  {viewCount.toLocaleString()} total views
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewerListOpen(false)}
                aria-label="Close viewers"
                className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="max-h-[min(60vh,420px)] overflow-y-auto p-3">
              {viewersQuery.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading viewers...
                </div>
              ) : viewersQuery.error ? (
                <p role="alert" className="py-6 text-center text-sm text-red-600">
                  {viewersQuery.error.message}
                </p>
              ) : viewersQuery.data?.length ? (
                <ul className="space-y-1">
                  {viewersQuery.data.map((viewer) => (
                    <li key={viewer.user.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                      {viewer.user.profileImageUrl ? (
                        <Image
                          src={viewer.user.profileImageUrl}
                          alt=""
                          width={36}
                          height={36}
                          unoptimized
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                          {viewer.user.firstName[0]}{viewer.user.lastName[0]}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {viewer.user.firstName} {viewer.user.lastName}
                      </span>
                      <time
                        dateTime={viewer.viewedAt}
                        className="shrink-0 text-[11px] text-muted-foreground"
                      >
                        {new Date(viewer.viewedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No views yet.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {!showCommentInput && (interactionsQuery.error || likeMutation.error || saveMutation.error || deleteMutation.error) && (
        <p className="mx-5 mb-3 flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {interactionsQuery.error?.message ??
            likeMutation.error?.message ??
            saveMutation.error?.message ??
            deleteMutation.error?.message}
        </p>
      )}

      {(commentsOpen || showCommentInput) && (
        <div className={`${showCommentInput ? 'bg-gradient-to-t from-black/75 via-black/55 to-transparent px-2 pb-2 pt-5' : 'border-t border-[#EEF0F4] bg-muted px-3 py-3'} space-y-4`}>
          {commentsOpen && !showCommentInput && (
            <>
              {commentsQuery.isLoading ? (
                <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading comments...
                </div>
              ) : comments.length ? (
                <div className="max-h-[420px] space-y-4 overflow-y-auto">
                  {(commentsByParent.get(null) ?? []).map((comment) => renderComment(comment))}
                </div>
              ) : commentsQuery.error ? (
                <p className="text-xs text-red-600">{commentsQuery.error.message}</p>
              ) : (
                <p className="text-xs text-[#8A93A2]">Be the first to comment.</p>
              )}
            </>
          )}
          {commentsOpen && !showCommentInput && commentsQuery.error && comments.length > 0 && (
            <p className="text-xs text-red-600">{commentsQuery.error.message}</p>
          )}

          {commentMutation.error && (
            <p className={`text-xs ${showCommentInput ? 'text-red-200' : 'text-red-600'}`}>
              {commentMutation.error.message}
            </p>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (
                content.trim() &&
                !commentIsOverLimit &&
                !commentMutation.isPending
              ) {
                commentMutation.mutate({
                  content: content.trim(),
                  parentId: replyingTo?.id ?? null,
                  optimisticId: `pending-${crypto.randomUUID()}`,
                });
              }
            }}
            className="space-y-2"
          >
            {replyingTo && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Replying to {replyingTo.author.firstName}</span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  aria-label="Cancel reply"
                  className="rounded p-1 hover:bg-[#EEF0F4]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <label className="sr-only" htmlFor={`media-comment-${mediaId}`}>
                {replyingTo ? 'Write a reply' : 'Write a comment'}
              </label>
              <textarea
                id={`media-comment-${mediaId}`}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                disabled={commentMutation.isPending}
                maxLength={MAX_MEDIA_COMMENT_LENGTH}
                rows={1}
                placeholder={replyingTo ? 'Write a reply...' : 'Add a comment...'}
                aria-describedby={`media-comment-count-${mediaId}`}
                className={`max-h-28 min-h-10 flex-1 resize-y rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-2 ${
                  showCommentInput
                    ? 'border-white/30 bg-black/35 text-white placeholder:text-white/70 focus:border-white/60 focus:ring-white/20'
                    : 'border-[#E1E5EB] bg-card text-foreground placeholder:text-[#9AA3B1] focus:border-[#A9B6C8] focus:ring-navy/10'
                }`}
              />
              <button
                type="submit"
                disabled={!content.trim() || commentIsOverLimit || commentMutation.isPending}
                aria-label={replyingTo ? 'Send reply' : 'Send comment'}
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  showCommentInput
                    ? 'bg-gold hover:bg-[#A7792E]'
                    : 'bg-navy hover:bg-navy'
                }`}
              >
                {commentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <p
              id={`media-comment-count-${mediaId}`}
              aria-live="polite"
              className={`${showCommentInput ? 'sr-only' : 'text-right text-xs'} ${
                commentIsOverLimit ? 'text-red-300' : 'text-[#8A93A2]'
              }`}
            >
              {content.length}/{MAX_MEDIA_COMMENT_LENGTH}
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
