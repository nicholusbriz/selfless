'use client';

import { Heart, UserPlus, Check, Loader2, Eye } from 'lucide-react';
import { useSocialActions } from '@/lib/hooks/useSocialActions';
import type { PageCacheAdapter } from '@/lib/social/cacheKeys';

type Size = 'xs' | 'sm' | 'md';
type Variant = 'full' | 'compact' | 'featured' | 'text';

interface SocialActionsProps {
  userId: string;
  currentUserId?: string;
  isFollowing?: boolean;
  isLiked?: boolean;
  size?: Size;
  variant?: Variant;
  onViewProfile?: () => void;
  pageAdapters?: PageCacheAdapter[];
  className?: string;
  /** When false, "Following" is a static badge — clicking does nothing. */
  allowUnfollow?: boolean;
  /** When false, "Liked" is a static badge — clicking does nothing. */
  allowUnlike?: boolean;
}

const baseBtn =
  'inline-flex items-center justify-center gap-1 font-semibold transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1';

const stopPropagation = (e: React.MouseEvent) => e.stopPropagation();

const sizeClasses: Record<Size, string> = {
  xs: 'px-1.5 py-0.5 text-[10px] rounded',
  sm: 'px-2.5 py-1 text-[11px] rounded-full',
  md: 'px-3.5 py-1.5 text-[13px] rounded-full',
};

const iconSize: Record<Size, string> = {
  xs: 'h-3 w-3',
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
};

const likeIdleOutlined =
  'border border-border bg-card text-foreground hover:border-red-500 hover:bg-red-50 hover:text-red-600';
const likeIdleFeatured =
  'border border-border bg-card/90 text-foreground backdrop-blur-sm hover:border-red-500 hover:bg-red-50 hover:text-red-600';
const likeActive = 'border border-red-200 bg-red-50 text-red-600';
const followIdle = 'bg-navy text-white hover:brightness-110 hover:shadow-md';
const followActive = 'border border-chart-3 bg-chart-3 text-white';
const likeIdleText =
  'border-transparent bg-transparent text-muted-foreground hover:text-red-600';
const likeActiveText = 'border-transparent bg-transparent text-red-600';
const followIdleText =
  'border-transparent bg-transparent text-muted-foreground hover:text-foreground';
const followActiveText = 'border-transparent bg-transparent text-green-700';

export function SocialActions({
  userId,
  currentUserId,
  isFollowing: providedIsFollowing,
  isLiked: providedIsLiked,
  size = 'sm',
  variant = 'full',
  onViewProfile,
  pageAdapters,
  className,
  allowUnfollow = true,
  allowUnlike = true,
}: SocialActionsProps) {
  const social = useSocialActions({ pageAdapters });
  const liveState = social.readLiveState(userId);
  const isFollowing = providedIsFollowing ?? liveState.isFollowing;
  const cachedIsLiked = providedIsLiked ?? liveState.isLiked;
  const isSelf = currentUserId === userId;

  const followPending = social.isFollowPending && social.followTarget === userId;
  const unfollowPending =
    social.isUnfollowPending && social.unfollowTarget === userId;
  const likePending = social.isLikePending && social.likeTarget === userId;
  const isLiked = likePending
    ? social.likeTargetIsLiked ?? cachedIsLiked
    : cachedIsLiked;
  const followLoading = followPending || unfollowPending;

  const iconCls = iconSize[size];
  const szCls = sizeClasses[size];
  const isFeatured = variant === 'featured';
  const isText = variant === 'text';
  const wrap = `flex flex-wrap items-center gap-1.5 ${className ?? ''}`;

  /* ---------- SELF ---------- */
  if (isSelf) {
    return (
      <div className={wrap}>
        <span
          className={`${baseBtn} ${szCls} border border-border bg-card/60 text-muted-foreground cursor-not-allowed`}
          aria-disabled="true"
          title="You cannot like your own profile"
        >
          <Heart className={`${iconCls} text-red-500`} strokeWidth={2} />
          Like
        </span>
        <span
          className={`${baseBtn} ${szCls} border border-border bg-card/60 text-muted-foreground cursor-not-allowed`}
          aria-disabled="true"
          title="You cannot follow yourself"
        >
          <UserPlus className={iconCls} strokeWidth={2} />
          Follow
        </span>
        <span
          className={`${baseBtn} ${szCls} border border-gold/40 bg-gold/10 text-accent-foreground`}
        >
          This is you
        </span>
        {onViewProfile && (
          <button
            type="button"
            onClick={(e) => {
              stopPropagation(e);
              onViewProfile();
            }}
            className={`${baseBtn} ${szCls} border border-transparent text-muted-foreground hover:border-border hover:bg-card/70`}
          >
            View
          </button>
        )}
      </div>
    );
  }

  /* ---------- NORMAL USER ---------- */
  return (
    <div className={wrap}>
      {/* LIKE */}
      {isLiked ? (
        allowUnlike ? (
          <button
            type="button"
            disabled={likePending}
            onClick={(e) => {
              stopPropagation(e);
              social.toggleLike(userId);
            }}
            className={`${baseBtn} ${szCls} ${isText ? likeActiveText : likeActive}`}
            aria-label="Unlike this profile"
            title="Unlike"
          >
              <Heart className={`${iconCls} fill-red-500 text-red-500`} strokeWidth={2} />
            Liked
          </button>
        ) : (
          <span
            className={`${baseBtn} ${szCls} ${isText ? likeActiveText : likeActive} cursor-default`}
            aria-label="Already liked"
            title="You liked this profile"
          >
            <Heart className={`${iconCls} fill-red-500 text-red-500`} strokeWidth={2} />
            Liked
          </span>
        )
      ) : (
        <button
          type="button"
          disabled={likePending}
          onClick={(e) => {
            stopPropagation(e);
            social.toggleLike(userId);
          }}
          className={`${baseBtn} ${szCls} ${
            isText
              ? likeIdleText
              : isFeatured
                ? likeIdleFeatured
                : likeIdleOutlined
          }`}
          aria-label="Like this profile"
          title="Like"
        >
          <Heart className={`${iconCls} text-red-500`} strokeWidth={2} />
          Like
        </button>
      )}

      {/* FOLLOW */}
      {isFollowing ? (
        allowUnfollow ? (
          <button
            type="button"
            disabled={unfollowPending}
            onClick={(e) => {
              stopPropagation(e);
              social.unfollow(userId);
            }}
            className={`${baseBtn} ${szCls} ${isText ? followActiveText : followActive}`}
            aria-label="Unfollow this user"
            title="Unfollow"
          >
            {unfollowPending ? (
              <Loader2 className={`${iconCls} animate-spin`} strokeWidth={2.5} />
            ) : (
              <Check className={iconCls} strokeWidth={2.5} />
            )}
            Following
          </button>
        ) : (
          <span
            className={`${baseBtn} ${szCls} ${isText ? followActiveText : followActive} cursor-default`}
            aria-label="Already following"
            title="You are following this user"
          >
            <Check className={iconCls} strokeWidth={2.5} />
            Following
          </span>
        )
      ) : (
        <button
          type="button"
          disabled={followLoading}
          onClick={(e) => {
            stopPropagation(e);
            social.follow(userId);
          }}
          className={`${baseBtn} ${szCls} ${isText ? followIdleText : followIdle}`}
          aria-label="Follow this user"
          title="Follow"
        >
          {followLoading ? (
            <Loader2 className={`${iconCls} animate-spin`} strokeWidth={2} />
          ) : (
            <UserPlus className={iconCls} strokeWidth={2} />
          )}
          Follow
        </button>
      )}

      {/* OPTIONAL VIEW */}
      {onViewProfile && (
        <button
          type="button"
          onClick={(e) => {
            stopPropagation(e);
            onViewProfile();
          }}
          className={`${baseBtn} ${szCls} border border-transparent text-muted-foreground hover:border-border hover:bg-card/70`}
        >
          {variant === 'featured' ? (
            'View'
          ) : (
            <>
              <Eye className={iconCls} strokeWidth={2} />
              View
            </>
          )}
        </button>
      )}
    </div>
  );
}