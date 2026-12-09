'use client';

import Image from 'next/image';
import Link from 'next/link';
import { TrendingUp, Users } from 'lucide-react';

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
  mutualCount?: number;
}

interface FeedSidebarProps {
  trendingPosts: TrendingPost[];
  suggestedUsers: SuggestedUser[];
  onFollowClick?: (userId: string) => void;
}

export function FeedSidebar({
  trendingPosts,
  suggestedUsers,
  onFollowClick,
}: FeedSidebarProps) {
  return (
    <aside className="sticky top-20 h-fit space-y-4">
      {/* Trending Section */}
      {trendingPosts.length > 0 && (
        <div className="rounded-lg border border-[#e2e8f0] bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#1a365d]" />
            <h2 className="font-semibold text-[#0f172a]">Trending Now</h2>
          </div>

          <div className="space-y-3">
            {trendingPosts.slice(0, 5).map((post) => (
              <Link
                key={post.id}
                href={`#post-${post.id}`}
                className="block rounded-lg border border-[#e2e8f0] p-3 transition hover:border-[#1a365d] hover:bg-[#f8fafc]"
              >
                <p className="line-clamp-2 text-sm font-semibold text-[#0f172a]">
                  {post.title}
                </p>
                <p className="mt-1 text-xs text-[#64748b]">
                  {post.likeCount} likes · {post.commentCount} comments
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Users Section */}
      {suggestedUsers.length > 0 && (
        <div className="rounded-lg border border-[#e2e8f0] bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-[#1a365d]" />
            <h2 className="font-semibold text-[#0f172a]">Suggested</h2>
          </div>

          <div className="space-y-3">
            {suggestedUsers.slice(0, 5).map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {user.profileImageUrl ? (
                    <Image
                      src={user.profileImageUrl}
                      alt={`${user.firstName} ${user.lastName}`}
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a365d] text-xs font-bold text-white shrink-0">
                      {user.firstName[0]}
                      {user.lastName[0]}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/students/${user.id}`}
                      className="block truncate font-semibold text-sm text-[#0f172a] hover:underline"
                    >
                      {user.firstName} {user.lastName}
                    </Link>
                    {user.techCenter && (
                      <p className="text-xs text-[#64748b]">{user.techCenter}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onFollowClick?.(user.id)}
                  className="whitespace-nowrap rounded-full bg-[#1a365d] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#14294a]"
                >
                  Follow
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-2 py-4 text-center text-xs text-[#64748b]">
        <p>© 2024 Selfless Community</p>
      </div>
    </aside>
  );
}
