export const MAX_DAILY_TRIVIA_GAMES = 10;

const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getTriviaNewYearResumeAt(now = new Date()): Date | null {
  const eatNow = new Date(now.getTime() + EAT_OFFSET_MS);
  const month = eatNow.getUTCMonth();
  const year = eatNow.getUTCFullYear();

  if (month === 11) {
    return new Date(Date.UTC(year + 1, 0, 1) - EAT_OFFSET_MS);
  }
  if (month === 0 && eatNow.getUTCDate() === 1) {
    return new Date(Date.UTC(year, 0, 1) - EAT_OFFSET_MS);
  }
  return null;
}

export function getDaysUntilNewYear(now = new Date()): number {
  const eatNow = new Date(now.getTime() + EAT_OFFSET_MS);
  if (eatNow.getUTCMonth() !== 11) return 0;

  const newYearStart = Date.UTC(eatNow.getUTCFullYear() + 1, 0, 1) - EAT_OFFSET_MS;
  return Math.max(0, Math.ceil((newYearStart - now.getTime()) / DAY_MS));
}

export function getEatTriviaDay(now = new Date()) {
  const shifted = new Date(now.getTime() + EAT_OFFSET_MS);
  const start = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) -
      EAT_OFFSET_MS,
  );
  return { start, reset: new Date(start.getTime() + DAY_MS) };
}

export function hasReachedDailyGameLimit(completed: number): boolean {
  return completed >= MAX_DAILY_TRIVIA_GAMES;
}
