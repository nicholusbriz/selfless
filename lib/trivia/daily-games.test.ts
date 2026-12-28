import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDaysUntilNewYear,
  getEatTriviaDay,
  getTriviaNewYearResumeAt,
  hasReachedDailyGameLimit,
  MAX_DAILY_TRIVIA_GAMES,
} from './daily-games';

test('trivia resumes at New Year in East Africa Time', () => {
  assert.equal(getDaysUntilNewYear(new Date('2026-12-28T10:46:05.000Z')), 4);
  assert.equal(getDaysUntilNewYear(new Date('2026-12-31T20:59:59.000Z')), 1);
  assert.equal(getDaysUntilNewYear(new Date('2026-12-31T21:00:00.000Z')), 0);
  assert.equal(getDaysUntilNewYear(new Date('2027-01-01T10:00:00.000Z')), 0);
});

test('trivia auto-resume time covers New Year Eve and New Year Day only', () => {
  assert.equal(
    getTriviaNewYearResumeAt(new Date('2026-12-28T10:00:00.000Z'))?.toISOString(),
    '2026-12-31T21:00:00.000Z',
  );
  assert.equal(
    getTriviaNewYearResumeAt(new Date('2027-01-01T10:00:00.000Z'))?.toISOString(),
    '2026-12-31T21:00:00.000Z',
  );
  assert.equal(getTriviaNewYearResumeAt(new Date('2027-01-02T10:00:00.000Z')), null);
});

test('daily games reset at midnight East Africa Time', () => {
  const before = getEatTriviaDay(new Date('2026-11-11T20:59:59.999Z'));
  assert.equal(before.start.toISOString(), '2026-11-10T21:00:00.000Z');
  assert.equal(before.reset.toISOString(), '2026-11-11T21:00:00.000Z');

  const after = getEatTriviaDay(new Date('2026-11-11T21:00:00.000Z'));
  assert.equal(after.start.toISOString(), '2026-11-11T21:00:00.000Z');
  assert.equal(after.reset.toISOString(), '2026-11-12T21:00:00.000Z');
});

test('the tenth completed game reaches the daily limit', () => {
  assert.equal(MAX_DAILY_TRIVIA_GAMES, 10);
  assert.equal(hasReachedDailyGameLimit(9), false);
  assert.equal(hasReachedDailyGameLimit(10), true);
  assert.equal(hasReachedDailyGameLimit(11), true);
});
