'use client';

import Link from 'next/link';
import { BookOpen, Moon } from 'lucide-react';

export function WhatsNewBanner() {
  return (
    <div className="relative mb-3 overflow-hidden rounded-xl border border-gold/30 bg-gradient-to-r from-navy via-nav-surface to-navy px-4 py-3 text-white shadow-md sm:px-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
            <Moon className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[13px] leading-snug">
            <span className="font-semibold text-gold">New:</span>{' '}
            <span className="text-white/90">
              Toggle dark mode anytime — tap the{' '}
              <Moon className="inline h-3.5 w-3.5 -translate-y-px text-gold" aria-hidden="true" />{' '}
              moon icon in the top nav.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="text-[13px] leading-snug">
            <span className="font-semibold text-gold">New:</span>{' '}
            <span className="text-white/90">
              All students&apos; course units are now on the{' '}
              <Link
                href="/dashboard/course-units"
                className="font-semibold text-gold underline decoration-gold/40 underline-offset-2 hover:decoration-gold"
              >
                Course Units
              </Link>{' '}
              page.
            </span>
          </p>
        </div>
      </div>

      <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-gold/10" />
      <div className="pointer-events-none absolute -bottom-10 right-16 h-16 w-16 rounded-full bg-white/5" />
    </div>
  );
}
