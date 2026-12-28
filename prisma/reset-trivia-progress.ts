import { PrismaClient } from '@prisma/client';
import { MAX_DAILY_HEARTS } from '../lib/trivia/heart-sharing';

const prisma = new PrismaClient();

async function resetTriviaProgress() {
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const result = await prisma.$transaction(
    async (tx) => {
      const sessions = await tx.triviaGameSession.deleteMany({});
      const heartRequests = await tx.triviaHeartRequest.deleteMany({});
      const users = await tx.user.updateMany({
        data: {
          currentLevel: 1,
          triviaLockedUntil: null,
          triviaHeartsRemaining: MAX_DAILY_HEARTS,
          triviaHeartsDate: todayUtc,
          triviaFailureIds: [],
          triviaSubmissionToken: null,
          triviaPoints: 0,
        },
      });

      return { sessions: sessions.count, heartRequests: heartRequests.count, users: users.count };
    },
    { maxWait: 10_000, timeout: 60_000 },
  );

  console.log(
    `Trivia progress reset complete: reset ${result.users} users to Level 1 with ${MAX_DAILY_HEARTS} hearts and 0 points; removed ${result.sessions} game sessions and ${result.heartRequests} heart requests.`,
  );
}

resetTriviaProgress()
  .catch((error) => {
    console.error('Failed to reset trivia progress:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
