import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/nextauth';
import { prisma } from '@/lib/prisma/client';

export const runtime = 'nodejs';

const MAX_RESULTS = 12;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        bio: { not: null },
        NOT: { bio: '' },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profileImageUrl: true,
        bio: true,
        followersCount: true,
        hasVerifiedBadge: true,
        techCenter: { select: { id: true, name: true } },
      },
      orderBy: [{ followersCount: 'desc' }, { createdAt: 'desc' }],
      take: MAX_RESULTS * 3,
    });

    const withBio = users.filter((u) => (u.bio ?? '').trim().length > 0);
    const candidates = withBio.slice(0, MAX_RESULTS);

    const follows = candidates.length
      ? await prisma.follow.findMany({
          where: {
            followerId: session.user.id,
            followingId: { in: candidates.map((u) => u.id) },
          },
          select: { followingId: true },
        })
      : [];
    const followingSet = new Set(follows.map((f) => f.followingId));

    return NextResponse.json({
      users: candidates.map((u) => ({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        profileImageUrl: u.profileImageUrl,
        bio: u.bio,
        followersCount: u.followersCount,
        hasVerifiedBadge: u.hasVerifiedBadge,
        techCenter: u.techCenter,
        isFollowing: u.id === session.user.id ? false : followingSet.has(u.id),
        isSelf: u.id === session.user.id,
      })),
    });
  } catch (error) {
    console.error('Suggested users failed:', error);
    return NextResponse.json(
      { error: 'Could not load suggestions' },
      { status: 500 },
    );
  }
}
