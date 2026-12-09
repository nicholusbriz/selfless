'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';

interface StoryUser {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  hasNewStory?: boolean;
}

interface StoriesBarProps {
  users: StoryUser[];
  onAddStory?: () => void;
  onViewStory?: (userId: string) => void;
}

export function StoriesBar({
  users,
  onAddStory,
  onViewStory,
}: StoriesBarProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(
      container.scrollLeft < container.scrollWidth - container.clientWidth - 10
    );
  };

  useEffect(() => {
    checkScroll();
    const container = scrollContainerRef.current;
    container?.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);

    return () => {
      container?.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollAmount = 200;
    const currentScroll = container.scrollLeft;
    const targetScroll =
      direction === 'left'
        ? currentScroll - scrollAmount
        : currentScroll + scrollAmount;

    container.scrollTo({
      left: targetScroll,
      behavior: 'smooth',
    });
  };

  return (
    <div className="mb-4 rounded-xl border border-[#e2e8f0] bg-white p-3 shadow-sm">
      <div className="relative flex items-center gap-2">
        {/* Left scroll button */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow-md transition hover:bg-white"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-4 w-4 text-[#0f172a]" />
          </button>
        )}

        {/* Stories container */}
        <div
          ref={scrollContainerRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide px-2"
        >
          {/* Add story button */}
          {onAddStory && (
            <button
              onClick={onAddStory}
              className="flex-shrink-0"
              aria-label="Add story"
            >
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] transition hover:border-[#1a365d] hover:bg-[#eef2f8]">
                <Plus className="h-5 w-5 text-[#64748b]" />
                <span className="text-[9px] font-semibold text-[#64748b]">
                  Story
                </span>
              </div>
            </button>
          )}

          {/* Story items */}
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => onViewStory?.(user.id)}
              className="flex-shrink-0 text-center transition hover:opacity-80"
            >
              <div className="relative mb-1">
                {user.profileImageUrl ? (
                  <Image
                    src={user.profileImageUrl}
                    alt={`${user.firstName} ${user.lastName}`}
                    width={80}
                    height={80}
                    className={`h-20 w-20 rounded-xl object-cover ring-2 ${
                      user.hasNewStory
                        ? 'ring-[#1a365d]'
                        : 'ring-[#e2e8f0]'
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-xl text-sm font-bold text-white ring-2 ${
                      user.hasNewStory
                        ? 'bg-[#1a365d] ring-[#1a365d]'
                        : 'bg-[#cbd5e1] ring-[#e2e8f0]'
                    }`}
                  >
                    {user.firstName[0]}
                    {user.lastName[0]}
                  </div>
                )}
                {user.hasNewStory && (
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-[#1a365d] ring-2 ring-white" />
                )}
              </div>
              <p className="max-w-20 truncate text-[11px] font-medium text-[#0f172a]">
                {user.firstName}
              </p>
            </button>
          ))}
        </div>

        {/* Right scroll button */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow-md transition hover:bg-white"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-4 w-4 text-[#0f172a]" />
          </button>
        )}
      </div>
    </div>
  );
}
