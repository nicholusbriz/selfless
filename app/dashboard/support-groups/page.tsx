'use client';

import {
  ArrowRight,
  Clock3,
  MessageCircle,
  UsersRound,
  UserRoundCheck,
} from 'lucide-react';

export default function SupportGroupsPage() {
  return (
    <div className="min-h-screen bg-muted text-foreground">
      {/* Header */}
      <div className="mb-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Student Community
        </p>

        <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
          Support Groups
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Connect with support groups, mentoring programs, and other students.
        </p>
      </div>

      {/* Main placeholder */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex min-h-[500px] items-center justify-center px-5 py-12 md:px-8">
          <div className="w-full max-w-2xl text-center">
            {/* Icon */}
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D9E0EA] bg-[#F4F7FA]">
              <UsersRound className="h-8 w-8 text-foreground" />
            </div>

            {/* Status */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E5D8BC] bg-accent px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              <span className="text-xs font-medium text-[#80652F]">
                Currently under development
              </span>
            </div>

            {/* Heading */}
            <h2 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Support groups will be available here
            </h2>

            {/* Description */}
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground md:text-base">
              You will be able to discover support groups and mentoring
              programs, learn more about each group, and connect with
              communities that can support your academic journey.
            </p>

            {/* Feature preview */}
            <div className="mx-auto mt-8 grid max-w-lg grid-cols-1 gap-3 text-left sm:grid-cols-2">
              <div className="rounded-xl border border-[#E1E4E8] bg-[#FAFBFC] p-4">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3F8]">
                  <UsersRound className="h-4 w-4 text-foreground" />
                </div>

                <p className="text-sm font-semibold text-foreground">
                  Find support groups
                </p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Explore groups and communities available to students.
                </p>
              </div>

              <div className="rounded-xl border border-[#E1E4E8] bg-[#FAFBFC] p-4">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3F8]">
                  <UserRoundCheck className="h-4 w-4 text-foreground" />
                </div>

                <p className="text-sm font-semibold text-foreground">
                  Connect &amp; get support
                </p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Connect with mentors and fellow students through relevant
                  groups.
                </p>
              </div>
            </div>

            {/* Development notice */}
            <div className="mx-auto mt-8 max-w-xl rounded-xl border border-border bg-background px-5 py-4">
              <div className="flex items-start gap-3 text-left">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />

                <p className="text-sm leading-6 text-muted-foreground">
                  <span className="font-medium text-foreground">
                    This section is being prepared.
                  </span>{' '}
                  Support groups and mentoring opportunities will be added here
                  once the feature is ready.
                </p>
              </div>
            </div>

            {/* Future action */}
            <div className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-foreground">
              <MessageCircle className="h-4 w-4" />
              <span>Community support coming soon</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}