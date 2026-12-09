'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [confirmReligion, setConfirmReligion] = useState(false);
  const [clearingReligion, setClearingReligion] = useState(false);
  const [religionResult, setReligionResult] = useState<string | null>(null);
  const [confirmTuition, setConfirmTuition] = useState(false);
  const [clearingTuition, setClearingTuition] = useState(false);
  const [tuitionResult, setTuitionResult] = useState<string | null>(null);
  const [confirmWeeks, setConfirmWeeks] = useState(false);
  const [resettingWeeks, setResettingWeeks] = useState(false);
  const [weeksResult, setWeeksResult] = useState<string | null>(null);

  const handleResetWeeks = async () => {
    if (!confirmWeeks) {
      setConfirmWeeks(true);
      return;
    }
    setResettingWeeks(true);
    setWeeksResult(null);
    try {
      const response = await fetch('/api/dev/reset-weeks', { method: 'POST' });
      const data: unknown = await response.json();
      if (!response.ok) {
        setWeeksResult('Reset failed — please try again.');
      } else {
        const d = data as {
          deletedWeeks?: number;
          deletedDays?: number;
          deletedRegistrations?: number;
          deletedAttendance?: number;
        };
        setWeeksResult(
          `Weeks reset — ${d.deletedWeeks ?? 0} weeks, ${d.deletedDays ?? 0} days, ${d.deletedRegistrations ?? 0} registrations, ${d.deletedAttendance ?? 0} attendance records deleted.`,
        );
      }
    } catch {
      setWeeksResult('Reset failed — please try again.');
    } finally {
      setResettingWeeks(false);
      setConfirmWeeks(false);
    }
  };

  const handleClearTuition = async () => {
    if (!confirmTuition) {
      setConfirmTuition(true);
      return;
    }
    setClearingTuition(true);
    setTuitionResult(null);
    try {
      const response = await fetch('/api/dev/clear-tuition', { method: 'POST' });
      const data: unknown = await response.json();
      if (!response.ok) {
        setTuitionResult('Update failed — please try again.');
      } else {
        const d = data as { updatedUsers?: number; updatedCourses?: number };
        setTuitionResult(
          `Tuition set to 0 for ${d.updatedUsers ?? 0} students (${d.updatedCourses ?? 0} course records updated).`,
        );
      }
    } catch {
      setTuitionResult('Update failed — please try again.');
    } finally {
      setClearingTuition(false);
      setConfirmTuition(false);
    }
  };

  const handleClearReligion = async () => {
    if (!confirmReligion) {
      setConfirmReligion(true);
      return;
    }
    setClearingReligion(true);
    setReligionResult(null);
    try {
      const response = await fetch('/api/dev/clear-religion', { method: 'POST' });
      const data: unknown = await response.json();
      if (!response.ok) {
        setReligionResult('Update failed — please try again.');
      } else {
        const d = data as { updatedUsers?: number; updatedCourses?: number };
        setReligionResult(
          `Religion set to No for ${d.updatedUsers ?? 0} students (${d.updatedCourses ?? 0} course records updated).`,
        );
      }
    } catch {
      setReligionResult('Update failed — please try again.');
    } finally {
      setClearingReligion(false);
      setConfirmReligion(false);
    }
  };

  const handleTermReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setResetting(true);
    setResetResult(null);
    try {
      const response = await fetch('/api/dev/reset-term', { method: 'POST' });
      const data: unknown = await response.json();
      if (!response.ok) {
        setResetResult('Reset failed — please try again.');
      } else {
        const d = data as { deletedGrades?: number; deletedCourses?: number };
        setResetResult(
          `Term reset complete — ${d.deletedCourses ?? 0} course enrollments and ${d.deletedGrades ?? 0} grades deleted.`,
        );
      }
    } catch {
      setResetResult('Reset failed — please try again.');
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  };

  useEffect(() => {
    if (!isLoading && user && user.role !== 'dev') {
      router.replace('/dashboard');
    }
  }, [isLoading, user, router]);

  if (isLoading || !user || user.role !== 'dev') {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#f4f6f9]">
        <Settings className="h-6 w-6 animate-pulse text-[#94a3b8]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6f9] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a365d] text-white">
              <Settings className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#172033]">
                Settings
              </h1>
              <p className="text-xs text-[#64748b]">
                Developer configuration and preferences
              </p>
            </div>
          </div>
        </header>

        {/* Danger zone */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#172033]">
                End of term reset
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#64748b]">
                Deletes all student course enrollments, course units, credits,
                and grades. This cannot be undone — use at the end of each term.
              </p>
              <button
                type="button"
                onClick={handleTermReset}
                disabled={resetting}
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                  confirmReset
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'border border-red-200 bg-white text-red-600 hover:bg-red-50'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {resetting
                  ? 'Resetting…'
                  : confirmReset
                    ? 'Click again to confirm delete'
                    : 'Delete all enrollments & grades'}
              </button>
              {resetResult && (
                <p className="mt-2 text-[11px] font-medium text-[#64748b]">
                  {resetResult}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-red-100 px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#172033]">
                Clear religion status
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#64748b]">
                Sets religion status to No for all students and their course
                records.
              </p>
              <button
                type="button"
                onClick={handleClearReligion}
                disabled={clearingReligion}
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                  confirmReligion
                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                    : 'border border-amber-200 bg-white text-amber-700 hover:bg-amber-50'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {clearingReligion
                  ? 'Updating…'
                  : confirmReligion
                    ? 'Click again to confirm'
                    : 'Set religion to No for all'}
              </button>
              {religionResult && (
                <p className="mt-2 text-[11px] font-medium text-[#64748b]">
                  {religionResult}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-red-100 px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <DollarSign className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#172033]">
                Clear tuition amounts
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#64748b]">
                Sets tuition to 0 for all students and their course records.
              </p>
              <button
                type="button"
                onClick={handleClearTuition}
                disabled={clearingTuition}
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                  confirmTuition
                    ? 'bg-sky-600 text-white hover:bg-sky-700'
                    : 'border border-sky-200 bg-white text-sky-700 hover:bg-sky-50'
                }`}
              >
                <DollarSign className="h-3.5 w-3.5" />
                {clearingTuition
                  ? 'Updating…'
                  : confirmTuition
                    ? 'Click again to confirm'
                    : 'Set tuition to 0 for all'}
              </button>
              {tuitionResult && (
                <p className="mt-2 text-[11px] font-medium text-[#64748b]">
                  {tuitionResult}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 border-t border-red-100 px-4 py-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <Calendar className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#172033]">
                Reset cleaning weeks
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#64748b]">
                Deletes all weeks, cleaning days, registrations, and attendance
                records across every tech center.
              </p>
              <button
                type="button"
                onClick={handleResetWeeks}
                disabled={resettingWeeks}
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                  confirmWeeks
                    ? 'bg-violet-600 text-white hover:bg-violet-700'
                    : 'border border-violet-200 bg-white text-violet-700 hover:bg-violet-50'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {resettingWeeks
                  ? 'Resetting…'
                  : confirmWeeks
                    ? 'Click again to confirm delete'
                    : 'Delete all weeks & records'}
              </button>
              {weeksResult && (
                <p className="mt-2 text-[11px] font-medium text-[#64748b]">
                  {weeksResult}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
