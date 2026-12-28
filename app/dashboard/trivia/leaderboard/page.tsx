'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Crown, LoaderCircle, Play, RefreshCw, Trophy } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { isJsonObject } from '@/lib/api-response';

interface LeaderboardEntry {
  rank: number;
  user: {
    id: string;
    firstName: string;
    lastName: string;
  };
  points: number;
  gamesPlayed: number;
}

interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  top2026: LeaderboardEntry[];
}

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  return (
    isJsonObject(value) &&
    typeof value.rank === 'number' &&
    typeof value.points === 'number' &&
    typeof value.gamesPlayed === 'number' &&
    isJsonObject(value.user) &&
    typeof value.user.id === 'string' &&
    typeof value.user.firstName === 'string' &&
    typeof value.user.lastName === 'string'
  );
}

async function fetchLeaderboard(): Promise<LeaderboardResponse> {
  const response = await fetch('/api/trivia/leaderboard', {
    cache: 'no-store',
  });
  const data: unknown = await response.json();

  if (
    !response.ok ||
    !isJsonObject(data) ||
    data.success !== true ||
    !Array.isArray(data.leaderboard) ||
    !data.leaderboard.every(isLeaderboardEntry) ||
    !Array.isArray(data.top2026) ||
    !data.top2026.every(isLeaderboardEntry)
  ) {
    const message =
      isJsonObject(data) && typeof data.error === 'string'
        ? data.error
        : 'Failed to load the leaderboard.';
    throw new Error(message);
  }

  return { leaderboard: data.leaderboard, top2026: data.top2026 };
}

export default function TriviaLeaderboardPage() {
  const {
    data,
    error,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['trivia-leaderboard'],
    queryFn: fetchLeaderboard,
  });
  const leaderboard = data?.leaderboard ?? [];
  const top2026 = data?.top2026 ?? [];

  useEffect(() => {
    window.dispatchEvent(new Event('open-trivia-modal'));
  }, []);

  const openQuiz = () => {
    window.dispatchEvent(new Event('open-trivia-modal'));
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-card shadow-sm">
        <div className="bg-slate-950 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 sm:h-11 sm:w-11">
              <Trophy className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-2xl">
                Trivia Leaderboard
              </h1>
              <button
                type="button"
                onClick={openQuiz}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 sm:text-sm"
              >
                <Play className="h-4 w-4" fill="currentColor" />
                Play quiz
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading leaderboard...
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-rose-700">
              {error instanceof Error ? error.message : 'Failed to load the leaderboard.'}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : (
          <div>
            <section className="border-b border-slate-100">
              <h2 className="px-5 pt-5 text-xs font-bold uppercase tracking-[0.16em] text-amber-700 sm:px-8">
                Top 3 — 2026
              </h2>
              <ol className="divide-y divide-slate-100">
                {top2026.map((entry) => (
                  <li key={`2026-${entry.user.id}`} className="flex items-center gap-4 bg-amber-50/40 px-5 py-4 sm:px-8">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 font-bold text-amber-700" aria-label={`Rank ${entry.rank}`}>
                      {entry.rank === 1 ? <Crown className="h-5 w-5" /> : entry.rank}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {entry.user.firstName} {entry.user.lastName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {entry.gamesPlayed} {entry.gamesPlayed === 1 ? 'game' : 'games'}
                      </p>
                    </div>
                    <p className="shrink-0 text-right font-bold tabular-nums text-slate-950">
                      {entry.points.toLocaleString()}
                      <span className="ml-1 text-xs font-medium text-slate-500">pts</span>
                    </p>
                  </li>
                ))}
              </ol>
            </section>
            <section>
              <h2 className="px-5 pt-5 text-xs font-bold uppercase tracking-[0.16em] text-slate-500 sm:px-8">
                Current leaderboard
              </h2>
              {leaderboard.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-slate-500">
                  No scores yet. Play a game to get on the leaderboard!
                </p>
              ) : (
                <ol className="divide-y divide-slate-100">
                  {leaderboard.map((entry) => (
                    <li key={entry.user.id} className="flex items-center gap-4 px-5 py-4 sm:px-8">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-bold text-slate-600" aria-label={`Rank ${entry.rank}`}>
                        {entry.rank}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">
                          {entry.user.firstName} {entry.user.lastName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {entry.gamesPlayed} {entry.gamesPlayed === 1 ? 'game' : 'games'}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-bold tabular-nums text-slate-950">
                        {entry.points.toLocaleString()}
                        <span className="ml-1 text-xs font-medium text-slate-500">pts</span>
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
