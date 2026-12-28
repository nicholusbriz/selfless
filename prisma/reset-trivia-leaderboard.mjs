import { PrismaClient } from '@prisma/client';
import { writeFile } from 'node:fs/promises';

const prisma = new PrismaClient();
const snapshotFile = new URL('./trivia-leaderboard-2026.json', import.meta.url);
const yearStart = new Date('2026-01-01T00:00:00.000Z');
const yearEnd = new Date('2027-01-01T00:00:00.000Z');

async function resetLeaderboard() {
  const scores = await prisma.triviaGameSession.groupBy({
    by: ['userId'],
    where: { playedAt: { gte: yearStart, lt: yearEnd } },
    _sum: { points: true },
    _count: { _all: true },
    orderBy: [{ _sum: { points: 'desc' } }, { userId: 'asc' }],
    take: 3,
  });

  const snapshot = scores.map((score, index) => ({
    rank: index + 1,
    userId: score.userId,
    points: score._sum.points ?? 0,
    gamesPlayed: score._count._all,
  }));

  if (snapshot.length !== 3) {
    throw new Error(`Expected 3 2026 leaderboard entries, found ${snapshot.length}.`);
  }

  await writeFile(snapshotFile, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  const deleted = await prisma.triviaGameSession.deleteMany({});

  console.log(
    `Trivia leaderboard reset complete: preserved the 2026 top 3; deleted ${deleted.count} game sessions.`,
  );
}

resetLeaderboard()
  .catch((error) => {
    console.error('Failed to reset the trivia leaderboard:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
