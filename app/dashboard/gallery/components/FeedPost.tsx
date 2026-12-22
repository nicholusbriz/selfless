'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  MoreVertical,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import VerifiedBadge from '@/components/VerifiedBadge';

interface FeedPostProps {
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
  onLike?: () => void;
  onComment?: () => void;
  onSave?: () => void;
  onMenu?: () => void;
}

export function FeedPost({
  id,
  mediaUrl,
  contentType,
  title,
  description,
  author,
  techCenter,
  createdAt,
  stats,
  onMenu,
}: FeedPostProps) {
  const isVideo = contentType.startsWith('video/');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const togglePlayback = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      void videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(!isMuted);
  };

  return (
    <article className="mb-4 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          {author.profileImageUrl ? (
            <Image
              src={author.profileImageUrl}
              alt={`${author.firstName} ${author.lastName}`}
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
              {author.firstName[0]}
              {author.lastName[0]}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/dashboard/students/${author.id}`}
                className="font-semibold text-foreground hover:underline"
              >
                {author.firstName} {author.lastName}
              </Link>
              {author.hasVerifiedBadge && (
                <VerifiedBadge className="h-3.5 w-3.5" />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {techCenter?.name && `${techCenter.name} · `}
              {formatDate(createdAt)}
            </p>
          </div>
        </div>

        {onMenu && (
          <button
            onClick={onMenu}
            aria-label="Post options"
            className="rounded-full p-2 text-muted-foreground hover:bg-muted"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Media */}
      <div className="relative aspect-square w-full overflow-hidden bg-navy">
        {isVideo ? (
          <div className="relative h-full w-full">
            <video
              data-post-video="true"
              ref={videoRef}
              src={mediaUrl}
              className="h-full w-full cursor-pointer object-cover"
              playsInline
              preload="metadata"
              muted={isMuted}
            />

            {!isPlaying && (
              <button
                onClick={togglePlayback}
                className="absolute inset-0 flex items-center justify-center bg-black/20"
                aria-label="Play video"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 hover:bg-card">
                  <Play className="ml-1 h-6 w-6 fill-current text-black" />
                </span>
              </button>
            )}

            {isPlaying && (
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/50 to-transparent px-4 py-2">
                <div className="flex items-center gap-2 text-white">
                  <button
                    onClick={togglePlayback}
                    className="rounded-full bg-white/20 p-1.5 hover:bg-white/30"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                  </button>
                  <button
                    onClick={toggleMute}
                    className="rounded-full bg-white/20 p-1.5 hover:bg-white/30"
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Image
            src={mediaUrl}
            alt={title || 'Post media'}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        )}
      </div>

      {/* Stats */}
      {stats.likes > 0 && (
        <div className="px-4 py-1.5 text-sm font-semibold text-foreground">
          {stats.likes} {stats.likes === 1 ? 'like' : 'likes'}
        </div>
      )}

      {/* Caption */}
      {title || description ? (
        <div className="px-4 py-2">
          {title && (
            <h3 className="font-semibold text-foreground">{title}</h3>
          )}
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      ) : null}

    </article>
  );
}
