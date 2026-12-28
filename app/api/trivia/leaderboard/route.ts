import { NextResponse } from 'next/server';
import { getApiErrorMessage } from '@/lib/api-response';
import { requireAuth } from '@/lib/auth/server';
import { prisma } from '@/lib/prisma/client';
import leaderboard2026 from '@/prisma/trivia-leaderboard-2026.json';

export async function GET() {
  try {
    await requireAuth();

    const currentScores = await prisma.triviaGameSession.groupBy({
      by: ['userId'],
      _sum: { points: true },
      _count: { _all: true },
      orderBy: [{ _sum: { points: 'desc' } }, { userId: 'asc' }],
      take: 10,
    });

    const scoreEntries = [
      ...currentScores.map((score) => ({
        userId: score.userId,
      })),
      ...leaderboard2026.map((score) => ({
        userId: score.userId,
      })),
    ];

    const users = await prisma.user.findMany({
      where: { id: { in: [...new Set(scoreEntries.map((score) => score.userId))] } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profileImageUrl: true,
        hasVerifiedBadge: true,
      },
    });
    const usersById = new Map(users.map((user) => [user.id, user]));

    const leaderboard = currentScores.flatMap((score, index) => {
      const user = usersById.get(score.userId);
      if (!user) return [];

      return [{
        rank: index + 1,
        user,
        points: score._sum.points ?? 0,
        gamesPlayed: score._count._all,
      }];
    });

    const top2026 = leaderboard2026.flatMap((score) => {
      const user = usersById.get(score.userId);
      if (!user) return [];

      return [{
        rank: score.rank,
        user,
        points: score.points,
        gamesPlayed: score.gamesPlayed,
      }];
    });

    return NextResponse.json({ success: true, leaderboard, top2026 });
  } catch (error) {
    console.error('Error fetching trivia leaderboard:', error);

    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: getApiErrorMessage(error, 'Failed to fetch trivia leaderboard'),
      },
      { status: 500 },
    );
  }
}
