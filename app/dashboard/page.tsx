'use client';

export const dynamic = 'force-dynamic';

/* ============================================================
   DASHBOARD PAGE
============================================================ */

import {
  Trophy,
  Users,
  BookOpen,
  Briefcase,
  Clock,
  ArrowRight,
  User,
  MapPin,
  Video,
  GraduationCap,
  ChevronRight,
  Library,
  MessageCircle,
  MessageSquare,
  Loader2,
  Heart,
  UserPlus,
  TrendingUp,
  Sparkles,
  Eye,
  X,
  ChevronLeft,
  Plus,
} from 'lucide-react';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useSession } from 'next-auth/react';
import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { DiscoverStudents, type DiscoverStudent } from './components/DiscoverStudents';
import { VideoPlayer } from './components/VideoPlayer';
import VerifiedBadge from '@/components/VerifiedBadge';
import type { PageCacheAdapter } from '@/lib/social/cacheKeys';
import {
  findInStudentsShape,
} from '@/lib/social/patchHelpers';
import { SocialActions } from '@/components/social/SocialActions';
import { getResponseError, isRecord } from './response-guards';

/* ============================================================
   TYPES
============================================================ */

interface TechCenter {
  id: string;
  name: string;
  city?: string | null;
}

interface Tutor {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  email: string;
  techCenter?: { id: string; name: string };
  role?: { name: string };
}

interface CenterAdmin {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl: string | null;
  status: string;
  isActive: boolean;
}

interface AssignmentData {
  isTeacher: boolean;
  hasTutor?: boolean;
  tutor?: Tutor | null;
  studentCount?: number;
  students?: Student[];
}

interface QuickLink {
  icon: React.ReactNode;
  label: string;
  description: string;
  path: string;
}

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
  createdAt: string;
  loop?: boolean;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
    hasVerifiedBadge?: boolean | null;
  } | null;
}

interface MeStats {
  id: string;
  followersCount: number;
  followingCount: number;
  likesReceivedCount: number;
  profileViewsCount: number;
}

interface SocialSummary {
  me: MeStats;
  trending: {
    students: SocialUser[];
    generatedAt: string;
  };
  activity: {
    likers: Array<SocialUser & { likedAt?: string }>;
    likedUsers: Array<SocialUser & { likedAt?: string }>;
    followers: Array<SocialUser & { connectedAt?: string }>;
  };
}

interface SocialUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  hasVerifiedBadge?: boolean;
  status?: string;
  role?: string | null;
  techCenter: { id: string; name: string } | null;
  previousTechCenter?: { id: string; name: string } | null;
  followersCount: number;
  followingCount: number;
  likesReceivedCount: number;
  profileViewsCount: number;
  isFollowing: boolean;
  isLiked: boolean;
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
    typeof value.createdAt === 'string' &&
    (value.user === undefined ||
      value.user === null ||
      (isRecord(value.user) &&
        typeof value.user.id === 'string' &&
        typeof value.user.firstName === 'string' &&
        typeof value.user.lastName === 'string' &&
        (typeof value.user.profileImageUrl === 'string' ||
          value.user.profileImageUrl === null)))
  );
}

function isTechCenter(value: unknown): value is TechCenter {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (value.city === undefined ||
      typeof value.city === 'string' ||
      value.city === null)
  );
}

function isTutor(value: unknown): value is Tutor {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (typeof value.profileImageUrl === 'string' ||
      value.profileImageUrl === null) &&
    (value.status === undefined || typeof value.status === 'string') &&
    typeof value.email === 'string' &&
    (value.techCenter === undefined ||
      (isRecord(value.techCenter) &&
        typeof value.techCenter.id === 'string' &&
        typeof value.techCenter.name === 'string')) &&
    (value.role === undefined ||
      (isRecord(value.role) && typeof value.role.name === 'string'))
  );
}

function isCenterAdmin(value: unknown): value is CenterAdmin {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (typeof value.profileImageUrl === 'string' ||
      value.profileImageUrl === null)
  );
}

function isTechCenterActivityItem(
  value: unknown,
): value is TechCenterActivityItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.action === 'string' &&
    typeof value.createdAt === 'string' &&
    isRecord(value.user) &&
    typeof value.user.id === 'string' &&
    typeof value.user.firstName === 'string' &&
    typeof value.user.lastName === 'string' &&
    typeof value.user.email === 'string' &&
    (typeof value.user.profileImageUrl === 'string' ||
      value.user.profileImageUrl === null) &&
    (value.techCenter === undefined ||
      (isRecord(value.techCenter) &&
        typeof value.techCenter.id === 'string' &&
        typeof value.techCenter.name === 'string'))
  );
}

function isSocialUser(value: unknown): value is SocialUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (typeof value.profileImageUrl === 'string' ||
      value.profileImageUrl === null) &&
    (value.role === undefined ||
      typeof value.role === 'string' ||
      value.role === null) &&
    (value.techCenter === null ||
      (isRecord(value.techCenter) &&
        typeof value.techCenter.id === 'string' &&
        typeof value.techCenter.name === 'string')) &&
    (value.previousTechCenter === undefined ||
      value.previousTechCenter === null ||
      (isRecord(value.previousTechCenter) &&
        typeof value.previousTechCenter.id === 'string' &&
        typeof value.previousTechCenter.name === 'string')) &&
    typeof value.followersCount === 'number' &&
    typeof value.followingCount === 'number' &&
    typeof value.likesReceivedCount === 'number' &&
    typeof value.profileViewsCount === 'number' &&
    typeof value.isFollowing === 'boolean' &&
    typeof value.isLiked === 'boolean'
  );
}

function isLiker(value: unknown): value is SocialUser & { likedAt?: string } {
  return (
    isSocialUser(value) &&
    isRecord(value) &&
    (value.likedAt === undefined || typeof value.likedAt === 'string')
  );
}

function isFollower(
  value: unknown,
): value is SocialUser & { connectedAt?: string } {
  return (
    isSocialUser(value) &&
    isRecord(value) &&
    (value.connectedAt === undefined || typeof value.connectedAt === 'string')
  );
}

function isSocialSummary(value: unknown): value is SocialSummary {
  return (
    isRecord(value) &&
    isRecord(value.me) &&
    typeof value.me.id === 'string' &&
    typeof value.me.followersCount === 'number' &&
    typeof value.me.followingCount === 'number' &&
    typeof value.me.likesReceivedCount === 'number' &&
    typeof value.me.profileViewsCount === 'number' &&
    isRecord(value.trending) &&
    Array.isArray(value.trending.students) &&
    value.trending.students.every(isSocialUser) &&
    typeof value.trending.generatedAt === 'string' &&
    isRecord(value.activity) &&
    Array.isArray(value.activity.likers) &&
    value.activity.likers.every(isLiker) &&
    Array.isArray(value.activity.likedUsers) &&
    value.activity.likedUsers.every(isLiker) &&
    Array.isArray(value.activity.followers) &&
    value.activity.followers.every(isFollower)
  );
}

const getTrendingRoleLabel = (role?: string | null) => {
  if (!role) return null;
  const roleLabels: Record<string, string> = {
    admin: 'Manager',
    super_admin: 'Director',
    superadmin: 'Director',
    dev: 'Selfless Support',
    student: 'Student',
    teacher: 'Tutor',
  };
  return (
    roleLabels[role.toLowerCase()] ??
    role.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
};

const DASHBOARD_TRENDING_ADAPTERS: PageCacheAdapter[] = [
  {
    queryKey: ['dashboard', 'social-summary'],
    patch: (old, targetId, patch) => {
      if (!old || typeof old !== 'object') return old;
      const data = old as SocialSummary;
      if (!data.trending?.students) return old;
      return {
        ...data,
        trending: {
          ...data.trending,
          students: data.trending.students.map((s) =>
            s.id === targetId ? { ...s, ...patch } : s,
          ),
        },
      };
    },
    find: (old, targetId) =>
      findInStudentsShape(
        (old as SocialSummary)?.trending?.students || [],
        targetId,
      ),
  },
];

/* ============================================================
   DIRECTORS
============================================================ */

function DirectorsDisplay({
  trending = [],
  isLoading,
}: {
  trending?: SocialUser[];
  isLoading?: boolean;
}) {
  const directors = trending.filter(
    (profile) =>
      profile.role === 'super_admin' &&
      profile.status === 'ACTIVE' &&
      Boolean(profile.previousTechCenter),
  );

  return (
    <SuggestedStudents
      trending={directors}
      isLoading={isLoading}
      showVerified
      circular
    />
  );
}

/* ============================================================
   SECTION HEADER — flat
============================================================ */

function SectionHeader({
  label,
  count,
  action,
  bordered = false,
}: {
  label: string;
  count?: number;
  action?: React.ReactNode;
  bordered?: boolean;
}) {
  return (
    <div className={`mb-3 flex items-end justify-between gap-3 ${bordered ? 'border-b border-border pb-2' : ''}`}>
      <div className="flex items-baseline gap-2">
        <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
          {label}
        </h2>
        {typeof count === 'number' && (
          <span className="text-[11px] font-semibold tabular-nums text-gold">
            {count}
          </span>
        )}
      </div>
      {action}
    </div>
  );
}

/* ============================================================
   NEW YEAR VIDEO — slim banner under the header
============================================================ */

function NewYearVideo() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-navy shadow-sm">
      {!loaded && <div className="absolute inset-0 animate-pulse bg-navy" />}
      <video
        src="/happy%20new%20year.mp4"
        autoPlay
        muted
        loop
        playsInline
        onLoadedData={() => setLoaded(true)}
        className={`h-28 w-full object-cover transition-opacity duration-500 sm:h-40 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Scrolling New Year greeting */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden bg-gradient-to-b from-black/60 via-black/20 to-transparent px-4 pb-10 pt-3">
        <div className="ny-marquee flex w-max items-center gap-12 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex items-center gap-12 text-4xl font-black uppercase tracking-[0.15em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] sm:text-6xl"
              aria-hidden={copy === 1}
            >
              <span>Happy New Year</span>
              <span className="text-brass-light">2027</span>
              <span>Welcome to 2027</span>
              <span className="text-brass-light">✦</span>
            </div>
          ))}
        </div>

        {/* Small scrolling subtitle */}
        <div className="ny-marquee-reverse mt-2 flex w-max items-center gap-8 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.3em] text-white/70 sm:text-xs">
          {[0, 1].map((copy) => (
            <span key={copy} aria-hidden={copy === 1}>
              Welcome to Selfless <span className="text-brass-light">•</span> Learn • Grow • Lead{' '}
              <span className="text-brass-light">•</span> Freedom City Tech Center{' '}
              <span className="text-brass-light">•</span> Fresh starts, brighter futures{' '}
              <span className="text-brass-light">•</span> Happy New Year 2027{' '}
              <span className="text-brass-light">•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   POSTS MARQUEE — latest videos, slow auto-scroll, draggable
============================================================ */

const MARQUEE_SPEED = 0.4; // px per frame (~24px/s — slow drift)

function PostsMarquee() {
  const { data: posts = [], isLoading } = useQuery<MediaItem[]>({
    queryKey: ['dashboard-posts-marquee'],
    queryFn: async () => {
      const response = await fetch('/api/media/list?limit=10');
      if (!response.ok) throw new Error('Failed to fetch posts');
      const data: unknown = await response.json();
      if (!isRecord(data) || data.success !== true || !Array.isArray(data.items)) {
        throw new Error(getResponseError(data, 'Failed'));
      }
      return data.items
        .filter(isMediaItem)
        .filter(
          (item) =>
            item.approvalStatus === 'APPROVED' &&
            item.contentType.startsWith('video/'),
        )
        .slice(0, 10);
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const progressRef = useRef(0);
  const scrollLengthRef = useRef(0);
  const draggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, offset: 0 });

  /* Auto-scroll loop — transform-based for a seamless -50% wrap */
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const track = trackRef.current;
      if (track) {
        if (!draggingRef.current) offsetRef.current -= MARQUEE_SPEED;

        const half = track.scrollWidth / 2;
        if (half > 0) {
          // Normalize into [-half, 0) so the duplicated list loops seamlessly.
          let o = offsetRef.current % half;
          if (o > 0) o -= half;
          if (o === 0 && offsetRef.current < 0) o = -half;
          offsetRef.current = o;
          track.style.transform = `translateX(${o}px)`;

          // Sync the scrollbar thumb.
          scrollLengthRef.current = half;
          const p = Math.min(1, Math.max(0, -o / half));
          progressRef.current = p;
          const thumb = thumbRef.current;
          const viewport = containerRef.current?.clientWidth ?? 0;
          if (thumb && viewport > 0) {
            const thumbWidth = Math.max(32, (viewport / half) * viewport);
            thumb.style.width = `${thumbWidth}px`;
            thumb.style.transform = `translateY(-50%) translateX(${p * (viewport - thumbWidth)}px)`;
          }
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* Mouse wheel scrolls the marquee horizontally */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      offsetRef.current -= e.deltaY;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    dragStartRef.current = { x: e.clientX, offset: offsetRef.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    offsetRef.current =
      dragStartRef.current.offset + (e.clientX - dragStartRef.current.x);
  };

  const stopDragging = () => {
    draggingRef.current = false;
  };

  /* Drag the scrollbar thumb to scrub through the marquee */
  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const bar = e.currentTarget.parentElement;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const thumbWidth = e.currentTarget.offsetWidth;
    const startX = e.clientX;
    const startProgress = progressRef.current;

    const onMove = (ev: PointerEvent) => {
      const p = Math.min(
        1,
        Math.max(0, startProgress + (ev.clientX - startX) / (rect.width - thumbWidth)),
      );
      progressRef.current = p;
      offsetRef.current = -p * scrollLengthRef.current;
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl bg-card py-3 shadow-sm">
        <div className="flex gap-4 px-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="w-60 shrink-0 animate-pulse overflow-hidden rounded-xl bg-muted sm:w-64"
            >
              <div className="h-36 w-full bg-border sm:h-40" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (posts.length === 0) return null;

  // Duplicate the list so the -50% loop is seamless.
  const items = [...posts, ...posts];

  return (
    <div
      ref={containerRef}
      className="relative cursor-grab select-none overflow-hidden rounded-2xl bg-card pb-5 pt-3 shadow-sm active:cursor-grabbing"
      style={{ touchAction: 'pan-y' }}
    >
      <div
        ref={trackRef}
        className="flex w-max gap-4 px-4"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={stopDragging}
      >
        {items.map((post, index) => (
          <div
            key={`${post.id}-${index}`}
            className="w-60 shrink-0 overflow-hidden rounded-xl bg-black sm:w-64"
          >
            <video
              src={post.publicUrl}
              muted
              autoPlay
              loop
              playsInline
              preload="metadata"
              aria-label={post.title || 'Community video'}
              className="h-36 w-full object-cover sm:h-40"
              draggable={false}
            />
          </div>
        ))}
      </div>
      {/* Scrollbar */}
      <div className="pointer-events-none absolute inset-x-8 bottom-2 h-3">
        <div className="relative h-full">
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-border" />
          <div
            ref={thumbRef}
            role="scrollbar"
            aria-label="Posts scroll position"
            onPointerDown={handleThumbPointerDown}
            className="pointer-events-auto absolute left-0 top-1/2 h-[3px] w-16 cursor-pointer rounded-full bg-gold/80 transition-colors hover:bg-gold"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MEDIA LIBRARY (Reels)
============================================================ */

function MediaLibrary() {
  const { data: items = [], isLoading, error } = useQuery<MediaItem[]>({
    queryKey: ['dashboard-media'],
    queryFn: async () => {
      const response = await fetch('/api/media/list?category=dashboard');
      if (!response.ok) throw new Error('Failed to fetch media');
      const data: unknown = await response.json();
      if (!isRecord(data) || data.success !== true || !Array.isArray(data.items)) {
        throw new Error(getResponseError(data, 'Failed'));
      }
      return data.items.filter(isMediaItem);
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const videos = useMemo(
    () => {
      return items.filter((item) => item.contentType.startsWith('video/'));
    },
    [items],
  );

  const [rawIndex, setRawIndex] = useState(0);
  const videoPlayerRef = useRef<{ play: () => void } | null>(null);

  const currentIndex =
    videos.length === 0 ? 0 : Math.min(rawIndex, videos.length - 1);
  const current = videos[currentIndex] ?? null;

  const goNext = useCallback(() => {
    if (videos.length <= 1) return;
    setRawIndex((prev) => (prev + 1) % videos.length);
    setTimeout(() => videoPlayerRef.current?.play(), 100);
  }, [videos.length]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-card py-12 text-[12.5px] text-muted-foreground shadow-sm">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading reels…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-[12.5px] text-red-700">
        {error instanceof Error ? error.message : 'Could not load reels'}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card">
        <div className="px-5 py-10 text-center">
          <Video className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
          <p className="text-[13px] font-semibold text-foreground">No reels yet</p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Be the first to share a video with the community
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full overflow-hidden rounded-2xl bg-card shadow-sm">
      <div className="mx-auto w-full bg-black">
        {current && (
          <VideoPlayer
            key={`video-${current.id}`}
            src={current.publicUrl}
            title={current.title}
            description={current.description || undefined}
            className="w-full"
            playRef={videoPlayerRef}
            autoplay={false}
            loop={current.loop || false}
            onEnded={() => {
              if (videos.length > 1) goNext();
            }}
          />
        )}
      </div>
      <ul
        aria-label="Available videos"
        className="mx-auto max-h-56 w-full space-y-0.5 overflow-y-auto bg-card p-2"
      >
        {videos.map((video, index) => {
          const isCurrentVideo = index === currentIndex;
          return (
            <li key={video.id}>
              <button
                type="button"
                aria-current={isCurrentVideo ? 'true' : undefined}
                onClick={() => {
                  setRawIndex(index);
                  window.setTimeout(() => videoPlayerRef.current?.play(), 150);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                  isCurrentVideo
                    ? 'bg-accent font-semibold text-accent-foreground'
                    : 'text-muted-foreground hover:bg-background'
                }`}
              >
                <Video className="h-3.5 w-3.5 shrink-0 text-gold" />
                <span className="min-w-0 flex-1 truncate">{video.title}</span>
                {isCurrentVideo && (
                  <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-gold">
                    Playing
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ============================================================
   LOADING SKELETON — matches full hero with status bar + globe
============================================================ */

function DashboardLoadingSkeleton() {
  return (
    <main
      className="min-h-screen bg-background text-foreground"
      aria-label="Loading dashboard"
      aria-busy="true"
    >
      <div className="w-full min-w-0 py-3 sm:py-5">
        <header className="relative overflow-hidden bg-navy text-white">
          <div className="absolute inset-0 bg-gradient-to-b from-navy/95 via-navy/80 to-navy/95" />
          <div className="relative px-4 py-5 sm:px-6 sm:py-6">
            <div className="flex items-start justify-between gap-5">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="h-2.5 w-24 animate-pulse rounded bg-white/15" />
                <div className="h-8 w-48 max-w-full animate-pulse rounded bg-white/15 sm:h-9" />
                <div className="h-2.5 w-44 max-w-full animate-pulse rounded bg-white/10" />
              </div>
              <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl bg-white/10 sm:h-16 sm:w-16" />
            </div>
            <div className="mt-6 grid grid-cols-4 gap-3 border-t border-white/10 pt-5">
              {[0, 1, 2, 3].map((stat) => (
                <div key={stat} className="space-y-1.5">
                  <div className="h-5 w-10 animate-pulse rounded bg-white/15 sm:h-6" />
                  <div className="h-2 w-14 animate-pulse rounded bg-white/10" />
                </div>
              ))}
            </div>
          </div>
        </header>

        <section className="mt-8">
          <div className="mb-2 h-3.5 w-40 animate-pulse rounded bg-border" />
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="w-40 shrink-0">
                <div className="aspect-square w-full animate-pulse rounded-lg bg-border" />
                <div className="mt-2 h-2.5 w-3/4 animate-pulse rounded bg-border" />
                <div className="mt-1.5 h-2 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </section>

        <section
          className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-lg border border-border bg-card"
            />
          ))}
        </section>
      </div>
    </main>
  );
}

/* ============================================================
   SUGGESTED STUDENTS
============================================================ */

function SuggestedStudents({
  trending = [],
  isLoading,
  showVerified = false,
  circular = false,
}: {
  trending?: SocialUser[];
  isLoading?: boolean;
  showVerified?: boolean;
  circular?: boolean;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  // Order comes from the API — do not re-sort here
  const sortedTrending = useMemo(() => trending.slice(0, 50), [trending]);

  if (isLoading) {
    return (
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-64 w-[240px] shrink-0 animate-pulse rounded-lg bg-muted sm:w-[260px]"
          />
        ))}
      </div>
    );
  }

  if (sortedTrending.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card px-5 py-8 text-center">
        <TrendingUp className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
        <p className="text-[13px] font-semibold text-foreground">
          No active students yet
        </p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Students appear here as they get followers and likes
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {sortedTrending.map((user) => {
          const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
          const isSelf = user.id === currentUserId;
          const centerName =
            (user.role === 'super_admin'
              ? user.previousTechCenter ?? user.techCenter
              : user.techCenter)?.name ?? null;
          const roleLabel = getTrendingRoleLabel(user.role);

          if (circular) {
            return (
              <article
                key={user.id}
                className="flex w-[190px] shrink-0 flex-col items-center rounded-lg border border-border bg-card px-4 pb-4 pt-5 text-center shadow-sm transition-colors hover:border-gold/50 sm:w-[210px]"
              >
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/dashboard/students/${user.id}`)
                  }
                  className="group relative"
                  aria-label={`View ${user.firstName} ${user.lastName}'s profile`}
                >
                  <div className="h-40 w-40 overflow-hidden rounded-full bg-navy transition-transform duration-300 group-hover:scale-105 sm:h-44 sm:w-44">
                    {user.profileImageUrl ? (
                      <Image
                        src={user.profileImageUrl}
                        alt={`${user.firstName} ${user.lastName}`}
                        width={176}
                        height={176}
                        sizes="176px"
                        className="h-full w-full object-cover object-[center_20%]"
                        quality={95}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="text-2xl font-bold text-white/90">
                          {initials}
                        </span>
                      </div>
                    )}
                  </div>
                </button>

                <div className="mt-3 flex items-center justify-center gap-1">
                  <p className="truncate text-[13px] font-bold leading-tight text-foreground">
                    {user.firstName} {user.lastName}
                  </p>
                  {(showVerified || user.hasVerifiedBadge) && (
                    <VerifiedBadge className="h-3.5 w-3.5 shrink-0" />
                  )}
                </div>

                <p className="mt-0.5 flex items-center justify-center gap-1 truncate text-[10.5px] text-muted-foreground">
                  {centerName && <span className="truncate">{centerName}</span>}
                  {centerName && roleLabel && (
                    <span className="shrink-0 text-muted-foreground/60">•</span>
                  )}
                  {roleLabel && <span className="shrink-0">{roleLabel}</span>}
                </p>

                <p className="mt-2 text-[10px] tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {user.followersCount}
                  </span>{' '}
                  followers ·{' '}
                  <span className="font-semibold text-foreground">
                    {user.likesReceivedCount}
                  </span>{' '}
                  likes
                </p>

                <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1">
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/dashboard/messages?userId=${user.id}`)
                      }
                      className="text-[10.5px] font-semibold text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
                      aria-label={`Message ${user.firstName} ${user.lastName}`}
                    >
                      Message
                    </button>
                  )}
                  {!isSelf && (
                    <SocialActions
                      userId={user.id}
                      currentUserId={currentUserId}
                      isFollowing={user.isFollowing}
                      isLiked={user.isLiked}
                      pageAdapters={DASHBOARD_TRENDING_ADAPTERS}
                      size="xs"
                      variant="text"
                      allowUnfollow={false}
                      allowUnlike={true}
                      className="!flex-nowrap shrink-0 justify-center gap-2"
                    />
                  )}
                </div>
              </article>
            );
          }

          return (
            <article
              key={user.id}
              className="w-[240px] shrink-0 overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-colors hover:border-gold/50 sm:w-[260px]"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-navy">
                {user.profileImageUrl ? (
                  <Image
                    src={user.profileImageUrl}
                    alt={`${user.firstName} ${user.lastName}`}
                    fill
                    sizes="260px"
                    className="object-cover object-top"
                    quality={95}
                    priority
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <span className="text-2xl font-bold text-white/90">
                      {initials}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/dashboard/students/${user.id}`);
                  }}
                  className="absolute right-2 top-2 z-10 rounded border border-white/30 bg-black/40 px-2 py-0.5 text-[9.5px] font-semibold text-white transition-colors hover:border-white/50 hover:bg-black/60"
                  aria-label={`View ${user.firstName} ${user.lastName}'s profile`}
                >
                  View
                </button>

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

                <div className="absolute inset-0 flex flex-col justify-end p-2.5">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-[12.5px] font-bold leading-tight text-white">
                      {user.firstName} {user.lastName}
                    </p>
                    {(showVerified || user.hasVerifiedBadge) && (
                      <VerifiedBadge className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 truncate text-[10px] leading-snug text-white/85">
                    {(user.role === 'super_admin'
                      ? user.previousTechCenter ?? user.techCenter
                      : user.techCenter) && (
                      <span className="truncate">
                        {(user.role === 'super_admin'
                          ? user.previousTechCenter ?? user.techCenter
                          : user.techCenter)?.name}
                      </span>
                    )}
                    {getTrendingRoleLabel(user.role) && (
                      <>
                        {(user.role === 'super_admin'
                          ? user.previousTechCenter ?? user.techCenter
                          : user.techCenter) && (
                          <span className="shrink-0 text-white/60">•</span>
                        )}
                        <span className="shrink-0">
                          {getTrendingRoleLabel(user.role)}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9.5px] text-white/85">
                    <span className="font-semibold text-white tabular-nums">
                      {user.followersCount}
                    </span>
                    <span>followers</span>
                    <span className="text-white/50">·</span>
                    <span className="font-semibold text-white tabular-nums">
                      {user.likesReceivedCount}
                    </span>
                    <span>likes</span>
                    <span className="text-white/50">·</span>
                    <span className="font-semibold text-white tabular-nums">
                      {user.profileViewsCount}
                    </span>
                    <span>views</span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-1">
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/dashboard/messages?userId=${user.id}`)
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-white/30 bg-black/25 px-1.5 py-0.5 text-[9.5px] font-semibold text-white transition-colors hover:border-white/50 hover:bg-black/35"
                        aria-label={`Message ${user.firstName} ${user.lastName}`}
                      >
                        <MessageSquare className="h-2.5 w-2.5 shrink-0" />
                        Message
                      </button>
                    )}
                    {!isSelf && (
                      <div className="flex shrink-0 items-center justify-end gap-1">
                        <SocialActions
                          userId={user.id}
                          currentUserId={currentUserId}
                          isFollowing={user.isFollowing}
                          isLiked={user.isLiked}
                          pageAdapters={DASHBOARD_TRENDING_ADAPTERS}
                          size="xs"
                          allowUnfollow={false}
                          allowUnlike={true}
                          className="!flex-nowrap shrink-0 gap-1"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

    </div>
  );
}

/* ============================================================
   RECENT SOCIAL ACTIVITY
============================================================ */

function RecentSocialActivity({
  likers = [],
  followers = [],
}: {
  likers?: Array<SocialUser & { likedAt?: string }>;
  followers?: Array<SocialUser & { connectedAt?: string }>;
}) {
  const events = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'like' | 'follow';
      user: {
        id: string;
        firstName: string;
        lastName: string;
        profileImageUrl: string | null;
      };
      at: string;
    }> = [];

    for (const liker of likers) {
      items.push({
        id: `like-${liker.id}`,
        kind: 'like',
        user: {
          id: liker.id,
          firstName: liker.firstName,
          lastName: liker.lastName,
          profileImageUrl: liker.profileImageUrl,
        },
        at: liker.likedAt ?? new Date().toISOString(),
      });
    }

    for (const follower of followers) {
      items.push({
        id: `follow-${follower.id}`,
        kind: 'follow',
        user: {
          id: follower.id,
          firstName: follower.firstName,
          lastName: follower.lastName,
          profileImageUrl: follower.profileImageUrl,
        },
        at: follower.connectedAt ?? new Date().toISOString(),
      });
    }

    return items.sort(
      (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
    );
  }, [likers, followers]);

  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card px-5 py-8 text-center">
        <Heart className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
        <p className="text-[13px] font-semibold text-foreground">No activity yet</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Likes and follows on your profile appear here
        </p>
      </div>
    );
  }

  return (
    <ul className="max-h-[328px] divide-y divide-border overflow-y-auto rounded-xl bg-card shadow-sm">
      {events.map((event) => {
        const initials = `${event.user.firstName[0] ?? ''}${event.user.lastName[0] ?? ''}`.toUpperCase();
        const isLike = event.kind === 'like';
        const eventKey = `${event.id}-${event.at}`;

        return (
          <li key={eventKey} className="flex items-center gap-2.5 px-3 py-2">
            <div className="relative h-8 w-8 shrink-0">
              {event.user.profileImageUrl ? (
                <Image
                  src={event.user.profileImageUrl}
                  alt={`${event.user.firstName} ${event.user.lastName}`}
                  fill
                  sizes="32px"
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
                  {initials}
                </div>
              )}
              <span
                className={`absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-card ${
                  isLike ? 'bg-chart-5' : 'bg-chart-3'
                }`}
              >
                {isLike ? (
                  <Heart className="h-2 w-2 text-white" fill="currentColor" />
                ) : (
                  <UserPlus className="h-2 w-2 text-white" />
                )}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] leading-5 text-foreground">
                <span className="font-semibold">
                  {event.user.firstName} {event.user.lastName}
                </span>{' '}
                <span className="text-muted-foreground">
                  {isLike ? 'liked your profile' : 'started following you'}
                </span>
              </p>
            </div>

            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
              {new Date(event.at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ============================================================
   TECH CENTER ACTIVITY
============================================================ */

interface TechCenterActivityItem {
  id: string;
  action: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImageUrl: string | null;
  };
  techCenter?: {
    id: string;
    name: string;
  };
  createdAt: string;
}

function TechCenterActivity({
  techCenterId,
  userRole,
}: {
  techCenterId?: string;
  userRole?: string;
}) {
  const isSuperAdminOrDev = userRole === 'super_admin' || userRole === 'dev';

  const { data: activities, isLoading } = useQuery<TechCenterActivityItem[]>({
    queryKey: ['tech-center', 'activity', techCenterId, isSuperAdminOrDev],
    queryFn: async () => {
      if (isSuperAdminOrDev) {
        const res = await fetch(
          '/api/admin/activity-logs?limit=20&scope=tech-center',
        );
        if (!res.ok) throw new Error('Failed to fetch all activities');
        const json: unknown = await res.json();
        if (!isRecord(json) || !Array.isArray(json.logs)) return [];
        return json.logs.filter(isTechCenterActivityItem);
      } else if (techCenterId) {
        const res = await fetch(
          `/api/tech-centers/${techCenterId}/activity?limit=10`,
        );
        if (!res.ok) throw new Error('Failed to fetch tech center activity');
        const result: unknown = await res.json();
        return Array.isArray(result)
          ? result.filter(isTechCenterActivityItem)
          : [];
      }
      return [];
    },
    enabled: isSuperAdminOrDev || !!techCenterId,
    staleTime: 60 * 1000,
  });

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      course_submission: 'submitted a course',
      cleaning_registration: 'registered for cleaning',
      cleaning_day_change: 'changed cleaning day',
      cleaning_week_created: 'created a cleaning week',
      cleaning_day_created: 'created a cleaning day',
      football_team_joined: 'joined the football team',
    };
    return labels[action] || action.replace(/_/g, ' ');
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'course_submission':
        return <BookOpen className="h-2.5 w-2.5" />;
      case 'cleaning_registration':
      case 'cleaning_day_change':
      case 'cleaning_week_created':
      case 'cleaning_day_created':
        return <Briefcase className="h-2.5 w-2.5" />;
      case 'football_team_joined':
        return <Trophy className="h-2.5 w-2.5" />;
      default:
        return <Sparkles className="h-2.5 w-2.5" />;
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl bg-card p-3 shadow-sm">
        <div className="space-y-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2.5">
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
              <div className="flex-1 space-y-1">
                <div className="h-2.5 w-32 animate-pulse rounded bg-muted" />
                <div className="h-2 w-24 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!activities || activities.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card px-5 py-8 text-center">
        <Sparkles className="mx-auto mb-2 h-5 w-5 text-muted-foreground" />
        <p className="text-[13px] font-semibold text-foreground">No activity yet</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          {isSuperAdminOrDev
            ? 'Activities from all tech centers will appear here'
            : 'Recent activities from your tech center will appear here'}
        </p>
      </div>
    );
  }

  return (
    <ul className="max-h-[400px] divide-y divide-border overflow-y-auto rounded-xl bg-card shadow-sm">
      {activities.map((activity) => {
        const initials = `${activity.user.firstName[0] ?? ''}${activity.user.lastName[0] ?? ''}`.toUpperCase();

        return (
          <li key={activity.id} className="flex items-center gap-2.5 px-3 py-2">
            <div className="relative h-8 w-8 shrink-0">
              {activity.user.profileImageUrl ? (
                <Image
                  src={activity.user.profileImageUrl}
                  alt={`${activity.user.firstName} ${activity.user.lastName}`}
                  fill
                  sizes="32px"
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
                  {initials}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-card bg-gold">
                {getActionIcon(activity.action)}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] leading-5 text-foreground">
                <span className="font-semibold">
                  {activity.user.firstName} {activity.user.lastName}
                </span>{' '}
                <span className="text-muted-foreground">
                  {getActionLabel(activity.action)}
                </span>
                {activity.techCenter && (
                  <span className="ml-1.5 text-[10.5px] text-gold">
                    ({activity.techCenter.name})
                  </span>
                )}
              </p>
            </div>

            <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
              {new Date(activity.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ============================================================
   MAIN PAGE
============================================================ */

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const techCenterId = user?.techCenterId;

  // Kept: motivation message rotation state
  const [, setMessageIndex] = useState(0);
  // Kept: real-time clock
  const [currentTime, setCurrentTime] = useState(new Date());

  const { data: socialSummary } = useQuery<SocialSummary>({
    queryKey: ['dashboard', 'social-summary'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard/social-summary?limit=100');
      if (!res.ok) throw new Error('Failed to fetch social summary');
      const result: unknown = await res.json();
      if (!isSocialSummary(result)) {
        throw new Error('Invalid social summary response');
      }
      return result;
    },
    enabled: !!currentUserId,
    staleTime: 5 * 60 * 1000,
    refetchInterval: false,
  });

  const meStats = socialSummary?.me;
  const directorProfiles =
    socialSummary?.trending.students.filter(
      (profile) =>
        profile.role === 'super_admin' &&
        profile.status === 'ACTIVE' &&
        Boolean(profile.previousTechCenter),
    ) ?? [];
  const trendingProfiles = socialSummary?.trending.students.filter(
    (profile) => profile.role !== 'super_admin',
  );

  const { data: techCenter = null } = useQuery<TechCenter | null>({
    queryKey: ['dashboard-tech-center', techCenterId],
    queryFn: async () => {
      if (!techCenterId) {
        throw new Error('A tech center is required to fetch tech center details');
      }
      const response = await fetch(`/api/tech-centers/${techCenterId}`);
      if (!response.ok) throw new Error('Failed to fetch tech center');
      const data: unknown = await response.json();
      if (!isTechCenter(data)) throw new Error('Invalid tech center response');
      return data;
    },
    enabled: !!techCenterId,
    staleTime: 10 * 60 * 1000,
  });

  const { data: tutorsData, isLoading: tutorsLoading } = useQuery({
    queryKey: ['tutors', user?.techCenterId],
    queryFn: async () => {
      const response = await fetch('/api/tech-centers/tutors?limit=100');
      if (!response.ok) throw new Error('Failed to fetch tutors');
      const data: unknown = await response.json();
      const allTutors =
        isRecord(data) && Array.isArray(data.tutors)
          ? data.tutors.filter(isTutor)
          : [];
      if (user?.techCenterId) {
        return allTutors.filter(
          (tutor: Tutor) => tutor.techCenter?.id === user.techCenterId,
        );
      }
      return allTutors;
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    enabled: !!user?.techCenterId,
  });

  const tutors = tutorsData || [];

  const { data: adminsData, isLoading: adminsLoading } = useQuery({
    queryKey: ['tech-center-admins', user?.techCenterId],
    queryFn: async () => {
      const response = await fetch('/api/tech-centers/admins');
      if (!response.ok) throw new Error('Failed to fetch tech center admins');
      const data: unknown = await response.json();
      return isRecord(data) && Array.isArray(data.admins)
        ? data.admins.filter(isCenterAdmin)
        : [];
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    enabled: !!user?.techCenterId && user?.role !== 'super_admin',
  });

  const centerAdmins = adminsData || [];

  const { data: discoverStudents = [], isLoading: discoverStudentsLoading } =
    useQuery<DiscoverStudent[]>({
      queryKey: ['dashboard-discover-students'],
      queryFn: async () => {
        const response = await fetch('/api/dashboard/discover-students?limit=1000');
        if (!response.ok) throw new Error('Failed to fetch discover students');
        return response.json();
      },
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      enabled: !!user?.id,
    });

  const { data: assignmentData, isLoading: loadingAssignment } = useQuery({
    queryKey: ['assignment-info', user?.id, user?.role],
    queryFn: async () => {
      const response = await fetch('/api/user/tutor');
      if (!response.ok)
        throw new Error('Failed to fetch assignment information');
      return response.json() as Promise<AssignmentData>;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled:
      !!user?.id && (user?.role === 'student' || user?.role === 'teacher'),
  });

  const isTeacher = assignmentData?.isTeacher || false;
  const tutorInfo = assignmentData?.tutor || null;
  const studentCount = assignmentData?.studentCount || 0;

  // Kept: motivation messages + rotation
  const motivationMessages = useMemo(
    () => [
      'Learn with purpose. Build with confidence.',
      'Every lesson is another step toward your future.',
      'Your skills grow through practice and consistency.',
      'Stay curious. Ask questions. Keep moving forward.',
      'Small progress today creates opportunities tomorrow.',
      'Consistency compounds. Show up daily.',
      'Skills are built one session at a time.',
      'Great things take time. Trust the process.',
    ],
    [],
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setMessageIndex((current) =>
        current === motivationMessages.length - 1 ? 0 : current + 1,
      );
    }, 6000);
    return () => window.clearInterval(interval);
  }, [motivationMessages.length]);

  // Kept: real-time clock update
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const festiveMessage = (() => {
    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    // Christmas: Dec 1–25. New Year: Dec 26–31 and Jan 1–15.
    const isChristmas = month === 11 && day >= 1 && day <= 25;
    const isNewYear =
      (month === 11 && day >= 26) || (month === 0 && day <= 15);
    if (isNewYear) return 'Happy New Year — fresh starts ahead';
    if (isChristmas) return 'Happy Christmas — season greetings';
    return null;
  })();

  const getRoleLabel = (role?: string | null) => {
    if (!role) return '';
    const roleLabels: Record<string, string> = {
      admin: 'Manager',
      super_admin: 'Director',
      superadmin: 'Director',
      teacher: 'Tutor',
      dev: 'Selfless Support',
    };
    return roleLabels[role.toLowerCase()] ?? role.replace(/_/g, ' ');
  };

  const greeting = getGreeting();
  const userName = user ? `${user.firstName} ${user.lastName}` : 'Guest';
  const firstName = user?.firstName || 'Guest';

  const quickLinks: QuickLink[] = useMemo(() => {
    const userRole = user?.role;

    if (userRole === 'super_admin') {
      return [
        { icon: <Users className="h-4 w-4" />, label: 'Tech Centers', description: 'Manage all', path: '/dashboard/super-admin/centers' },
        { icon: <Users className="h-4 w-4" />, label: 'All Users', description: 'Manage system', path: '/dashboard/super-admin/users' },
        { icon: <Briefcase className="h-4 w-4" />, label: 'Internships', description: 'Opportunities', path: '/dashboard/internships' },
        { icon: <Library className="h-4 w-4" />, label: 'Policy Book', description: 'Read policies', path: '/dashboard/policies' },
        { icon: <BookOpen className="h-4 w-4" />, label: 'Tuition', description: 'View info', path: '/dashboard/courses' },
        { icon: <MessageCircle className="h-4 w-4" />, label: 'Support', description: 'IT team', path: '/dashboard/support' },
      ];
    }

    if (userRole === 'admin') {
      return [
        { icon: <GraduationCap className="h-4 w-4" />, label: 'Tutors', description: 'Assign students', path: '/dashboard/admin/teachers' },
        { icon: <BookOpen className="h-4 w-4" />, label: 'Courses', description: 'Enrolled units', path: '/dashboard/courses' },
        { icon: <Users className="h-4 w-4" />, label: 'Students', description: 'Peer network', path: '/dashboard/students' },
        { icon: <Briefcase className="h-4 w-4" />, label: 'Internships', description: 'Opportunities', path: '/dashboard/internships' },
        { icon: <Clock className="h-4 w-4" />, label: 'Cleaning', description: 'Your schedule', path: '/dashboard/cleaning' },
        { icon: <MessageCircle className="h-4 w-4" />, label: 'Support', description: 'IT team', path: '/dashboard/support' },
      ];
    }

    return [
      { icon: <BookOpen className="h-4 w-4" />, label: 'Courses', description: 'Enrolled units', path: '/dashboard/courses' },
      { icon: <Users className="h-4 w-4" />, label: 'Students', description: 'Peer network', path: '/dashboard/students' },
      { icon: <Briefcase className="h-4 w-4" />, label: 'Internships', description: 'Opportunities', path: '/dashboard/internships' },
      { icon: <Clock className="h-4 w-4" />, label: 'Cleaning', description: 'Your schedule', path: '/dashboard/cleaning' },
      { icon: <Library className="h-4 w-4" />, label: 'Policies', description: 'Read policies', path: '/dashboard/policies' },
      { icon: <Trophy className="h-4 w-4" />, label: 'Sports', description: 'Join team', path: '/dashboard/football-team' },
    ];
  }, [user?.role]);

  if (isLoading) {
    return <DashboardLoadingSkeleton />;
  }

  return (
    <div className="min-h-screen w-full min-w-0 bg-background text-foreground">
      <div className="w-full min-w-0 py-2 sm:py-3">
        {/* ============================================================
            HERO — full featured with globe, status bar, clock, stats
        ============================================================ */}
        <header className="relative overflow-hidden text-white" style={{
          background: 'linear-gradient(135deg, #0D182C 0%, #12203B 45%, #1A2D49 80%, #0D182C 100%)'
        }}>
          {/* Premium navy backdrop */}
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute inset-0" style={{
              background: 'radial-gradient(ellipse 55% 50% at 78% 12%, rgba(232,163,61,0.18), transparent 70%)',
            }} />
            <div className="absolute inset-0" style={{
              background: 'radial-gradient(ellipse 45% 45% at 12% 85%, rgba(26,45,73,0.55), transparent 70%)',
            }} />
          </div>

          <div className="relative z-10">
            {/* Status Bar — kept, tightened */}
            <div className="border-b border-white/10 px-4 py-1 sm:px-6">
              <div className="flex items-center justify-between text-[9px] text-white/65">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
                    <span className="uppercase tracking-wider text-gold">Live</span>
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="uppercase tracking-wider">
                    {currentTime.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="text-white/20">·</span>
                  <span className="uppercase tracking-wider">
                    {currentTime.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="hidden items-center gap-1 sm:flex">
                  <span className="inline-flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-wider text-gold">
                    <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-gold" />
                    Online
                  </span>
                </div>
              </div>
            </div>

            {/* Profile + Stats */}
            <div className="px-4 pb-4 pt-2 sm:px-6 sm:pb-5">
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(14rem,0.7fr)] md:items-start md:gap-6">
                <div className="min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="relative shrink-0 animate-scale-in">
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg sm:h-12 sm:w-12">
                        {user?.profileImageUrl ? (
                          <Image
                            src={user.profileImageUrl}
                            alt={userName}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gold/15">
                            <span className="text-lg font-bold text-gold">
                              {firstName?.charAt(0) ?? <User className="h-4 w-4" />}
                            </span>
                          </div>
                        )}
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-navy bg-chart-3" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="animate-fade-in text-[10px] font-semibold uppercase tracking-[0.14em] text-gold [animation-delay:100ms] [animation-fill-mode:both]">
                        {greeting}
                      </p>
                      <h1 className="mt-0.5 flex animate-slide-up items-center gap-1.5 text-[18px] font-bold leading-tight tracking-tight text-white sm:text-[21px] [animation-delay:180ms] [animation-fill-mode:both]">
                        <span>
                          {userName}
                          <span className="text-gold">.</span>
                        </span>
                        {user?.hasVerifiedBadge && (
                          <VerifiedBadge className="h-4 w-4 shrink-0" />
                        )}
                      </h1>
                      {festiveMessage && (
                        <p className="mt-1 animate-fade-in text-[12px] font-semibold tracking-wide text-gold [animation-delay:280ms] [animation-fill-mode:both] [text-shadow:0_0_14px_rgba(230,199,121,0.4)]">
                          {festiveMessage}
                        </p>
                      )}
                      <div className="mt-1.5 flex animate-fade-in flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] [animation-delay:380ms] [animation-fill-mode:both]">
                        <span className="inline-flex items-center gap-1 text-gold">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" />
                          <span className="uppercase tracking-wide">Active</span>
                        </span>
                        {user?.role && (
                          <span className="uppercase tracking-wide text-white/70">
                            {getRoleLabel(user.role)}
                          </span>
                        )}
                        {techCenter && (
                          <span className="inline-flex items-center gap-1 text-white/70">
                            <MapPin className="h-2.5 w-2.5 text-gold" />
                            <span>{techCenter.name}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
                    {[
                      { icon: <Users className="h-3 w-3" />, label: 'Followers', value: meStats?.followersCount ?? 0 },
                      { icon: <UserPlus className="h-3 w-3" />, label: 'Following', value: meStats?.followingCount ?? 0 },
                      { icon: <Eye className="h-3 w-3" />, label: 'Views', value: meStats?.profileViewsCount ?? 0 },
                      { icon: <Heart className="h-3 w-3" />, label: 'Likes', value: meStats?.likesReceivedCount ?? 0 },
                    ].map(({ icon, label, value }, i) => (
                      <div
                        key={label}
                        className="flex animate-slide-up flex-col gap-0.5"
                        style={{
                          animationDelay: `${450 + i * 90}ms`,
                          animationFillMode: 'both',
                        }}
                      >
                        <div className="flex items-center gap-0.5 text-gold">
                          {icon}
                          <span className="truncate text-[8.5px] font-semibold uppercase tracking-[0.06em] text-white/65">
                            {label}
                          </span>
                        </div>
                        <span className="text-[13px] font-bold tabular-nums text-gold sm:text-[14px]">
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ============================================================
            MAIN CONTENT
        ============================================================ */}
        <div className="mt-4 space-y-6 px-4 sm:px-6">
          <NewYearVideo />

          <section>
            <SectionHeader
              label="Posts"
              action={
                <Link
                  href="/dashboard/gallery"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  9+ posts
                  <ChevronRight className="h-3 w-3" />
                </Link>
              }
            />
            <PostsMarquee />
          </section>

          {(!socialSummary || directorProfiles.length > 0) && (
            <section>
              <SectionHeader label="Organization Directors" bordered={false} />
              <DirectorsDisplay
                trending={directorProfiles}
                isLoading={!socialSummary}
              />
            </section>
          )}

          {discoverStudents.length > 0 && (
            <section className="relative z-10 -mt-8">
              <SectionHeader label="Discover students" />
              <DiscoverStudents
                students={discoverStudents}
                isLoading={discoverStudentsLoading}
              />
            </section>
          )}

          <section>
            <SectionHeader
              label="Trending student profiles"
              action={
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/students')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  See all
                  <ChevronRight className="h-3 w-3" />
                </button>
              }
            />
            <SuggestedStudents
              trending={trendingProfiles}
              isLoading={!socialSummary}
              circular
            />
          </section>

          <div className="grid grid-cols-1 gap-8">
            <section>
              <SectionHeader label="Reels" />
              <MediaLibrary />
            </section>

            <section>
              <SectionHeader label="On your profile" />
              <RecentSocialActivity
                likers={socialSummary?.activity?.likers}
                followers={socialSummary?.activity?.followers}
              />
            </section>
          </div>

          {(techCenter?.id ||
            user?.role === 'super_admin' ||
            user?.role === 'dev') && (
            <section>
              <SectionHeader
                label={
                  user?.role === 'super_admin' || user?.role === 'dev'
                    ? 'All tech centers activity'
                    : `${techCenter?.name || 'Your tech center'} activity`
                }
              />
              <TechCenterActivity
                techCenterId={techCenter?.id}
                userRole={user?.role}
              />
            </section>
          )}

          {/* Quick Access */}
          <section>
            <SectionHeader label="Quick access" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {quickLinks.slice(0, 6).map((link) => (
                <button
                  key={`${link.label}-${link.path}`}
                  type="button"
                  onClick={() => router.push(link.path)}
                  className="group flex flex-col items-center gap-1.5 rounded-xl bg-card p-3 text-center shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent hover:shadow-md"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white transition-colors group-hover:bg-gold">
                    {link.icon}
                  </span>
                  <span className="text-[12px] font-semibold leading-tight text-foreground">
                    {link.label}
                  </span>
                  <span className="text-[10.5px] leading-snug text-muted-foreground">
                    {link.description}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Action Needed */}
          {user?.role === 'admin' && (
            <section>
              <div className="flex flex-col gap-3 rounded-xl border-l-[3px] border-l-gold bg-accent p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-foreground">
                    Action needed
                  </p>
                  <h3 className="mt-0.5 text-[13px] font-semibold text-foreground">
                    Assign students to tutors
                  </h3>
                  <p className="mt-0.5 max-w-2xl text-[11.5px] leading-5 text-muted-foreground">
                    Help students get regular support by assigning them to tutors.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/admin/teachers')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-navy"
                >
                  Open
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </section>
          )}

          {/* Admins */}
          {(adminsLoading || centerAdmins.length > 0) &&
            user?.role !== 'super_admin' && (
              <section>
                <SectionHeader
                  label={`${techCenter?.name || 'Your'} admins`}
                  count={centerAdmins.length}
                />
                {adminsLoading ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="h-12 animate-pulse rounded-md bg-muted"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {centerAdmins.map((admin) => (
                      <div
                        key={admin.id}
                        className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 shadow-sm transition-shadow hover:shadow-md"
                      >
                        {admin.profileImageUrl ? (
                          <Image
                            src={admin.profileImageUrl}
                            alt={`${admin.firstName} ${admin.lastName}`}
                            width={24}
                            height={24}
                            className="h-6 w-6 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[9px] font-bold text-white">
                            {admin.firstName.charAt(0)}
                            {admin.lastName.charAt(0)}
                          </div>
                        )}
                        <span className="truncate text-[11.5px] font-medium text-foreground">
                          {admin.firstName} {admin.lastName}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

          {/* Tutors */}
          {(tutorsLoading || tutors.length > 0) &&
            user?.role !== 'super_admin' && (
              <section>
                <SectionHeader
                  label={`${techCenter?.name || 'Your'} tutors`}
                  count={tutors.length}
                />
                {tutorsLoading ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="h-12 animate-pulse rounded-md bg-muted"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {tutors.map((tutor: Tutor) => (
                      <div
                        key={tutor.id}
                        className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 shadow-sm transition-shadow hover:shadow-md"
                      >
                        {tutor.profileImageUrl ? (
                          <Image
                            src={tutor.profileImageUrl}
                            alt={`${tutor.firstName} ${tutor.lastName}`}
                            width={24}
                            height={24}
                            className="h-6 w-6 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[9px] font-bold text-white">
                            {tutor.firstName.charAt(0)}
                            {tutor.lastName.charAt(0)}
                          </div>
                        )}
                        <span className="truncate text-[11.5px] font-medium text-foreground">
                          {tutor.firstName} {tutor.lastName}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

          {/* Assignment */}
          {(user?.role === 'student' || user?.role === 'teacher') && (
            <section>
              <SectionHeader label={isTeacher ? 'Your students' : 'Your tutor(s)'} />
              {loadingAssignment ? (
                <div className="rounded-xl bg-card p-3.5 shadow-sm">
                  <div className="h-3.5 w-40 animate-pulse rounded bg-muted" />
                </div>
              ) : isTeacher ? (
                studentCount > 0 ? (
                  <div className="rounded-xl bg-card p-3.5 shadow-sm">
                    <p className="text-[13px] font-semibold text-foreground">
                      {studentCount} student{studentCount > 1 ? 's' : ''} under
                      your mentorship
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-card p-3.5 shadow-sm">
                    <p className="text-[13px] font-semibold text-foreground">
                      No students assigned yet
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      Contact your tech center admin to be assigned students.
                    </p>
                  </div>
                )
              ) : tutorInfo ? (
                <div className="rounded-xl bg-card p-3.5 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    {tutorInfo.profileImageUrl ? (
                      <Image
                        src={tutorInfo.profileImageUrl}
                        alt={`${tutorInfo.firstName} ${tutorInfo.lastName}`}
                        width={36}
                        height={36}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">
                        {tutorInfo.firstName.charAt(0)}
                        {tutorInfo.lastName.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-foreground">
                        {tutorInfo.firstName} {tutorInfo.lastName}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {tutorInfo.email}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-card p-3.5 shadow-sm">
                  <p className="text-[13px] font-semibold text-foreground">
                    Not assigned to a tutor yet
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    Contact your tech center admin for support.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}