'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';

const TRACKED_KEY = 'ssp-tracked-pages';

function alreadyTracked(pathname: string): boolean {
  try {
    const sent: unknown = JSON.parse(
      sessionStorage.getItem(TRACKED_KEY) || '[]',
    );
    return Array.isArray(sent) && sent.includes(pathname);
  } catch {
    return false;
  }
}

function markTracked(pathname: string) {
  try {
    const sent: unknown = JSON.parse(
      sessionStorage.getItem(TRACKED_KEY) || '[]',
    );
    const list = Array.isArray(sent) ? sent.filter((p) => typeof p === 'string') : [];
    list.push(pathname);
    sessionStorage.setItem(TRACKED_KEY, JSON.stringify(list.slice(-200)));
  } catch {
    // sessionStorage unavailable — tracking is best-effort
  }
}

export function PageTracker() {
  const pathname = usePathname();
  const { status } = useSession();

  useEffect(() => {
    if (status !== 'authenticated') return;
    if (!pathname) return;

    // Client-side dedupe: send each page at most once per browser session.
    // The server still dedupes per page per 24h as a backup.
    if (alreadyTracked(pathname)) return;
    markTracked(pathname);

    void fetch('/api/user/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pagePath: pathname }),
      keepalive: true,
    }).catch(() => {
      // Tracking failures never break the app
    });
  }, [pathname, status]);

  return null;
}