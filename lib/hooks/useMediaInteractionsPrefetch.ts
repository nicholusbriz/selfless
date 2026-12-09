'use client';

import { useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

// Tracks ids whose interactions are being fetched by the batch endpoint.
// MediaPostInteractions reads this to skip its own fetch while the batch
// is in-flight, and falls back to fetching individually once the batch
// settles without covering the id.
const pendingIds = new Set<string>();
const listeners = new Set<() => void>();

function notifyPendingListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeMediaInteractionsPending(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isMediaInteractionsPending(id: string) {
  return pendingIds.has(id);
}

interface BatchCommentAuthor {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
}

interface BatchComment {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  author: BatchCommentAuthor;
}

interface BatchInteractionsItem {
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
  comments?: BatchComment[];
}

// Fetches like/comment/save counts for many posts in ONE request and seeds
// the per-post react-query cache so MediaPostInteractions never hits the
// network for these ids (until staleTime expires).
export function useMediaInteractionsPrefetch(mediaIds: string[]) {
  const queryClient = useQueryClient();
  const idsKey = mediaIds.slice(0, 50).join(',');

  // Mark ids as batch-pending during render (before child components
  // subscribe) so MediaPostInteractions doesn't fire duplicate fetches.
  const missingIds = useMemo(() => {
    if (!idsKey) return [] as string[];
    const missing = idsKey
      .split(',')
      .filter((id) => !queryClient.getQueryData(['media-interactions', id]));
    for (const id of missing) pendingIds.add(id);
    return missing;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  useEffect(() => {
    const missing = missingIds;
    if (missing.length === 0) return;

    let cancelled = false;
    const settle = () => {
      for (const id of missing) pendingIds.delete(id);
      notifyPendingListeners();
    };

    fetch(`/api/media/interactions?ids=${missing.join(',')}`)
      .then((res) => res.json())
      .then((data: unknown) => {
        const payload = data as {
          success?: boolean;
          items?: Record<string, BatchInteractionsItem>;
        };
        if (cancelled) return;
        if (!payload?.success || !payload.items) {
          settle();
          return;
        }
        for (const [id, value] of Object.entries(payload.items)) {
          const { comments, ...interactions } = value;
          queryClient.setQueryData(['media-interactions', id], interactions);
          // Only cache comments when we have ALL of them (post has <=10 comments);
          // otherwise let the per-post endpoint fetch the full thread on open.
          if (
            Array.isArray(comments) &&
            comments.length > 0 &&
            comments.length >= value.commentCount
          ) {
            queryClient.setQueryData(['media-comments', id], comments);
          }
        }
        settle();
      })
      .catch(() => {
        settle();
      });

    return () => {
      cancelled = true;
      settle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingIds, queryClient]);
}
