'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { Pause, Play, Maximize2, Move, Volume2, VolumeX, X, ChevronLeft, ChevronRight } from 'lucide-react';

const DISMISS_KEY = 'featured-video-dismissed-session';
const REEL_AUDIO_FADE_DURATION_MS = 1800;

interface FeaturedVideo {
  id: string;
  publicUrl: string;
  title: string | null;
}

export function FeaturedVideoCard() {
  const pathname = usePathname();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fsVideoRef = useRef<HTMLVideoElement>(null);
  const dragBoundsRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const suppressVideoClickRef = useRef(false);
  const activePostVideosRef = useRef(new Set<HTMLVideoElement>());
  const originalReelVolumeRef = useRef<number | null>(null);
  const volumeFadeFrameRef = useRef<number | null>(null);
  const isReelDuckedRef = useRef(false);
  const [videos, setVideos] = useState<FeaturedVideo[]>([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [postVideoPlaying, setPostVideoPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const current = videos[index % Math.max(videos.length, 1)];
  const currentId = current?.id;
  const setVideoRef = useCallback((video: HTMLVideoElement | null) => {
    videoRef.current = video;
    if (video && isReelDuckedRef.current) video.volume = 0;
  }, []);

  // Load featured videos (dashboard + gallery categories)
  useEffect(() => {
    if (pathname !== '/dashboard') return;
    let cancelled = false;
    const load = async () => {
      try {
        const [dashRes, galRes] = await Promise.all([
          fetch('/api/media/list?category=dashboard&featured=true', { cache: 'no-store' }),
          fetch('/api/media/list?category=gallery&featured=true', { cache: 'no-store' }),
        ]);
        const dash: any = await dashRes.json();
        const gal: any = await galRes.json();
        const items: FeaturedVideo[] = [];
        for (const data of [dash, gal]) {
          if (data?.success && Array.isArray(data.items)) {
            for (const item of data.items) {
              if (
                typeof item?.id === 'string' &&
                typeof item?.publicUrl === 'string' &&
                typeof item?.contentType === 'string' &&
                item.contentType.startsWith('video/')
              ) {
                items.push({
                  id: item.id,
                  publicUrl: item.publicUrl,
                  title: typeof item.title === 'string' ? item.title : null,
                });
              }
            }
          }
        }
        if (!cancelled) {
          setVideos(items);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoaded(true);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Modal watcher
  useEffect(() => {
    sessionStorage.removeItem(DISMISS_KEY);

    const checkModal = window.setInterval(() => {
      setModalOpen(document.body.dataset.triviaModal === 'open');
    }, 800);

    return () => {
      window.clearInterval(checkModal);
    };
  }, [pathname]);

  // Keep the reel playing with sound through route changes.
  useEffect(() => {
    if (!currentId || dismissed || modalOpen) return;

    const video = videoRef.current;
    if (!video) return;

    let active = true;
    const startPlayback = async () => {
      video.muted = false;
      setIsMuted(false);

      try {
        await video.play();
      } catch {
        if (active) setIsPlaying(false);
        return;
      }

      if (active) setIsPlaying(true);
    };

    void startPlayback();
    return () => {
      active = false;
    };
  }, [pathname, currentId, dismissed, modalOpen]);

  useEffect(() => {
    const syncPostVideos = () => {
      const activeVideos = activePostVideosRef.current;
      for (const activeVideo of activeVideos) {
        if (!activeVideo.isConnected || activeVideo.paused) {
          activeVideos.delete(activeVideo);
        }
      }
      document.querySelectorAll<HTMLVideoElement>('video[data-post-video="true"]').forEach((video) => {
        if (!video.paused) activeVideos.add(video);
      });
      setPostVideoPlaying(activeVideos.size > 0);
    };

    const handlePostVideoPlayback = (event: Event) => {
      const postVideo = event.target;
      if (
        !(postVideo instanceof HTMLVideoElement) ||
        postVideo.dataset.postVideo !== 'true'
      ) {
        return;
      }

      if (event.type === 'play') {
        activePostVideosRef.current.add(postVideo);
      } else {
        activePostVideosRef.current.delete(postVideo);
      }
      setPostVideoPlaying(activePostVideosRef.current.size > 0);
    };

    syncPostVideos();
    document.addEventListener('play', handlePostVideoPlayback, true);
    document.addEventListener('pause', handlePostVideoPlayback, true);
    document.addEventListener('ended', handlePostVideoPlayback, true);
    return () => {
      document.removeEventListener('play', handlePostVideoPlayback, true);
      document.removeEventListener('pause', handlePostVideoPlayback, true);
      document.removeEventListener('ended', handlePostVideoPlayback, true);
    };
  }, [pathname]);

  useEffect(() => {
    const reel = videoRef.current;
    if (!reel) return;

    if (postVideoPlaying && !isReelDuckedRef.current) {
      originalReelVolumeRef.current = reel.volume;
      isReelDuckedRef.current = true;
    } else if (!postVideoPlaying && !isReelDuckedRef.current) {
      return;
    }

    const targetVolume = postVideoPlaying
      ? 0
      : originalReelVolumeRef.current ?? reel.volume;
    if (volumeFadeFrameRef.current !== null) {
      window.cancelAnimationFrame(volumeFadeFrameRef.current);
    }

    const startVolume = reel.volume;
    const startTime = performance.now();
    const fade = (time: number) => {
      const progress = Math.min((time - startTime) / REEL_AUDIO_FADE_DURATION_MS, 1);
      reel.volume = startVolume + (targetVolume - startVolume) * progress;

      if (progress < 1) {
        volumeFadeFrameRef.current = window.requestAnimationFrame(fade);
      } else {
        volumeFadeFrameRef.current = null;
        if (!postVideoPlaying && activePostVideosRef.current.size === 0) {
          isReelDuckedRef.current = false;
          originalReelVolumeRef.current = null;
        }
      }
    };

    volumeFadeFrameRef.current = window.requestAnimationFrame(fade);
    return () => {
      if (volumeFadeFrameRef.current !== null) {
        window.cancelAnimationFrame(volumeFadeFrameRef.current);
        volumeFadeFrameRef.current = null;
      }
    };
  }, [postVideoPlaying, currentId]);

  useEffect(() => {
    const startOnDashboardNavigation = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const link = event.target.closest('a[href]');
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.origin !== window.location.origin ||
        link.pathname !== '/dashboard'
      ) {
        return;
      }

      const video = videoRef.current;
      if (!video) return;

      video.muted = false;
      setIsMuted(false);
      void video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    };

    document.addEventListener('click', startOnDashboardNavigation, true);
    return () => {
      document.removeEventListener('click', startOnDashboardNavigation, true);
    };
  }, []);

  useEffect(() => {
    if (modalOpen) videoRef.current?.pause();
  }, [modalOpen]);

  // Show the card when returning to the dashboard.
  useEffect(() => {
    if (pathname === '/dashboard') {
      sessionStorage.removeItem(DISMISS_KEY);
      setDismissed(false);
    }
  }, [pathname]);

  // Reset playback state when the video changes
  useEffect(() => {
    setIsPlaying(true);
    setVideoReady(false);
  }, [current?.id]);

  // Sync fullscreen position once when it opens
  useEffect(() => {
    if (isFullscreen && fsVideoRef.current && videoRef.current) {
      fsVideoRef.current.currentTime = videoRef.current.currentTime;
      fsVideoRef.current.muted = videoRef.current.muted;
    }
  }, [isFullscreen]);

  const goNext = () => setIndex((i) => i + 1);
  const goPrev = () => setIndex((i) => (i - 1 + videos.length) % Math.max(videos.length, 1));

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {
        setIsPlaying(false);
      });
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    videoRef.current?.pause();
    setIsPlaying(false);
    setDismissed(true);
  };

  const openFullscreen = () => {
    videoRef.current?.pause();
    setIsPlaying(false);
    setIsFullscreen(true);
  };

  const closeFullscreen = () => {
    setIsFullscreen(false);
    const v = videoRef.current;
    if (v && fsVideoRef.current) {
      v.currentTime = fsVideoRef.current.currentTime;
      v.muted = fsVideoRef.current.muted;
      v.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  if (loaded && videos.length === 0) return null;
  const isVisible = pathname === '/dashboard' && !dismissed && !modalOpen;

  return (
    <>
      <div
        ref={dragBoundsRef}
        className={`pointer-events-none fixed inset-0 z-[90] ${isVisible ? '' : 'invisible'}`}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          drag
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={dragBoundsRef}
          dragMomentum={false}
          onDragStart={() => {
            suppressVideoClickRef.current = true;
          }}
          onDragEnd={() => {
            window.setTimeout(() => {
              suppressVideoClickRef.current = false;
            }, 150);
          }}
          aria-hidden={!isVisible}
          inert={!isVisible}
          className="pointer-events-auto absolute bottom-24 right-3 w-[92vw] max-w-md touch-none select-none overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl shadow-black/40 sm:bottom-28 sm:right-6 sm:w-[26rem] sm:max-w-none lg:w-[30rem]"
        >
        <div
          onPointerDown={(event) => {
            if (event.target instanceof Element && event.target.closest('button')) return;
            dragControls.start(event);
          }}
          title="Drag anywhere on the video to move the reel"
          className="relative aspect-video w-full cursor-grab bg-black active:cursor-grabbing"
        >
          {!current ? (
            <div className="flex h-full w-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
            </div>
          ) : (
          <>
          <video
            key={current.id}
            ref={setVideoRef}
            src={current.publicUrl}
            autoPlay
            muted={isMuted}
            playsInline
            className="h-full w-full object-cover"
            onClick={() => {
              if (suppressVideoClickRef.current) {
                suppressVideoClickRef.current = false;
                return;
              }
              togglePlay();
            }}
            onEnded={goNext}
            onCanPlay={() => setVideoReady(true)}
            onLoadedData={() => setVideoReady(true)}
          />
          {!videoReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
            </div>
          )}
          </>
          )}
          {current && (
          <>
          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent px-2.5 pb-4 pt-2">
            <div
              className="flex min-w-0 flex-1 cursor-grab touch-none items-center gap-1.5 active:cursor-grabbing"
            >
              <Move className="h-3 w-3 shrink-0 text-white/70" />
              <p className="truncate text-[10px] font-semibold text-white/90">
                {current.title || 'Featured video'}
                <span className="ml-1.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[8px] font-bold text-white/80">
                  {index + 1}/{videos.length}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss video"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/50 text-white/80 transition hover:bg-black/70 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              {videos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous video"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next video"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={openFullscreen}
                aria-label="Open fullscreen"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          </>
          )}
        </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isFullscreen && current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95"
            onClick={closeFullscreen}
          >
            <video
              key={current.id}
              ref={fsVideoRef}
              src={current.publicUrl}
              autoPlay
              controls
              playsInline
              className="max-h-full max-w-full object-contain"
              onClick={(e) => e.stopPropagation()}
              onEnded={goNext}
            />
            <button
              type="button"
              aria-label="Close fullscreen"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              onClick={(e) => {
                e.stopPropagation();
                closeFullscreen();
              }}
            >
              <X className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
