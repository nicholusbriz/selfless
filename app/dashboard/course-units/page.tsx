'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react';

import { useAuth } from '@/lib/hooks/useAuth';

interface StudentCourse {
  id: string;
  courseUnit: string;
  credits: number;
  takesReligion: boolean;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string | null;
  role?: {
    name: string;
  } | null;
  techCenter: {
    id: string;
    name: string;
  } | null;
  studentCourses: StudentCourse[];
}

function CountDisplay({ value, loading }: { value: number; loading: boolean }) {
  if (loading) {
    return (
      <span
        className="inline-block h-4 w-7 animate-pulse rounded-sm bg-current opacity-25"
        aria-label="Loading count"
      />
    );
  }

  return <>{value}</>;
}

interface TechCenter {
  id: string;
  name: string;
}

interface StudentDirectoryData {
  studentsByTechCenter: Record<string, Student[]>;
  techCenters: TechCenter[];
}

type StudyLoad = 'all' | 'full-time' | 'half-time';
type CourseEnrollment = 'all' | 'with-courses' | 'without-courses';
const STUDENTS_PER_PAGE = 50;

function CourseUnitsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl animate-pulse px-4 py-6 sm:px-6" aria-label="Loading course units" aria-busy="true">
      <div className="mb-6 border-b border-border pb-4">
        <div className="h-7 w-48 bg-border" />
        <div className="mt-2 h-4 w-72 max-w-full bg-border" />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-2 h-4 w-24 bg-border" />
          <div className="h-10 bg-border" />
        </div>
        <div>
          <div className="mb-2 h-4 w-24 bg-border" />
          <div className="h-10 bg-border" />
        </div>
      </div>
      <div className="mb-6 flex gap-2">
        <div className="h-11 w-32 bg-border" />
        <div className="h-11 w-32 bg-border" />
        <div className="h-11 w-32 bg-border" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="rounded-2xl bg-card p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-muted" />
              <div className="min-w-0 flex-1">
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-muted" />
              </div>
              <div className="h-6 w-16 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const getTotalCredits = (student: Student): number =>
  student.studentCourses.reduce((total, course) => {
    const credits = Number(course.credits);
    return total + (Number.isFinite(credits) ? credits : 0);
  }, 0);

const isVisibleStudent = (student: Student): boolean => {
  const roleName = student.role?.name?.toLowerCase();
  return (
    roleName !== 'dev' &&
    roleName !== 'super_admin' &&
    roleName !== 'superadmin'
  );
};

export default function CourseUnitsPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [selectedTechCenter, setSelectedTechCenter] = useState('all');
  const [studyLoad, setStudyLoad] = useState<StudyLoad>('all');
  const [courseEnrollment, setCourseEnrollment] =
    useState<CourseEnrollment>('with-courses');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const canViewCourseUnits = [
    'student',
    'teacher',
    'admin',
    'dev',
    'super_admin',
  ].includes(user?.role ?? '');
  // Every allowed role sees the org-wide roster — it is the source of truth
  // for all students' course units across every tech center.
  const canViewAllCenters = canViewCourseUnits;

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['courseUnitRoster', user?.role],
    queryFn: async (): Promise<StudentDirectoryData> => {
      const response = await fetch('/api/course-units');
      if (!response.ok) {
        throw new Error('Failed to fetch students and course units');
      }
      return response.json() as Promise<StudentDirectoryData>;
    },
    enabled: canViewCourseUnits && !isAuthLoading,
    staleTime: 30_000,
  });

  const centers = data?.techCenters ?? [];
  const students = useMemo(
    () =>
      Object.values(data?.studentsByTechCenter ?? {}).flat().filter(
        (student) =>
          selectedTechCenter === 'all' ||
          student.techCenter?.id === selectedTechCenter,
      ),
    [data?.studentsByTechCenter, selectedTechCenter],
  );
  const studyLoadCounts = useMemo(
    () =>
      students.reduce(
        (counts, student) => {
          const totalCredits = getTotalCredits(student);
          if (totalCredits >= 6) {
            counts.fullTime += 1;
          } else if (totalCredits > 0) {
            counts.halfTime += 1;
          }
          return counts;
        },
        { fullTime: 0, halfTime: 0 },
      ),
    [students],
  );
  const visibleStudentCount = useMemo(
    () => students.filter(isVisibleStudent).length,
    [students],
  );
  const courseEnrollmentCounts = useMemo(
    () =>
      students.reduce(
        (counts, student) => {
          if (student.studentCourses.length > 0) {
            counts.withCourses += 1;
          } else {
            counts.withoutCourses += 1;
          }
          return counts;
        },
        { withCourses: 0, withoutCourses: 0 },
      ),
    [students],
  );
  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        if (!isVisibleStudent(student)) return false;

        const matchesStudyLoad =
          studyLoad === 'all' ||
          (studyLoad === 'full-time'
            ? getTotalCredits(student) >= 6
            : getTotalCredits(student) > 0 &&
              getTotalCredits(student) < 6);
        if (!matchesStudyLoad) return false;

        const hasCourses = student.studentCourses.length > 0;
        const matchesCourseEnrollment =
          courseEnrollment === 'all' ||
          (courseEnrollment === 'with-courses'
            ? hasCourses
            : !hasCourses);
        if (!matchesCourseEnrollment) return false;

        const query = searchQuery.trim().toLocaleLowerCase();
        if (!query) return true;

        const fullName = `${student.firstName} ${student.lastName}`.toLocaleLowerCase();
        const matchesName = fullName.includes(query);
        const matchesTechCenter =
          student.techCenter?.name.toLocaleLowerCase().includes(query) ?? false;
        const matchesCourse = student.studentCourses.some((course) =>
          course.courseUnit.toLocaleLowerCase().includes(query),
        );

        return matchesName || matchesTechCenter || matchesCourse;
      }).sort((a, b) =>
        `${a.firstName} ${a.lastName}`.localeCompare(
          `${b.firstName} ${b.lastName}`,
          undefined,
          { sensitivity: 'base' },
        ),
      ),
    [students, studyLoad, courseEnrollment, searchQuery],
  );
  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE),
  );
  const currentStudents = filteredStudents.slice(
    (currentPage - 1) * STUDENTS_PER_PAGE,
    currentPage * STUDENTS_PER_PAGE,
  );
  const firstStudentIndex =
    filteredStudents.length === 0
      ? 0
      : (currentPage - 1) * STUDENTS_PER_PAGE + 1;
  const lastStudentIndex = Math.min(
    currentPage * STUDENTS_PER_PAGE,
    filteredStudents.length,
  );

  const goToPage = (page: number) => {
    setCurrentPage(Math.min(Math.max(page, 1), totalPages));
  };

  if (isAuthLoading) {
    return <CourseUnitsSkeleton />;
  }

  if (!canViewCourseUnits) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-foreground">
        You do not have permission to view the course units roster.
      </div>
    );
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-muted text-foreground">
      <header className="w-full bg-navy px-4 py-3 sm:px-6">
        <div className="mx-auto w-full max-w-5xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <BookOpen className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">
                Academics
              </p>
              <span className="text-white/40" aria-hidden="true">/</span>
              <h1 className="truncate text-[20px] font-bold tracking-tight text-white sm:text-[22px]">
                All Course Units
              </h1>
            </div>
            <Link
              href="/dashboard/courses"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 text-sm font-semibold text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add courses
            </Link>
          </div>
          <p className="mt-1 text-[12px] text-white/70">
            View course units from all students across every tech center.
          </p>
          <div className="mt-2 h-[2px] w-7 bg-gold" />
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl px-4 pb-6 pt-5 sm:px-6">

        <section
          aria-label="Roster filters"
          className="mb-6 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"
        >
          <div className="min-w-0">
            <label
              htmlFor="tech-center-filter"
              className="mb-1 block text-sm font-semibold"
            >
              Filter by tech center
            </label>
            <select
              id="tech-center-filter"
              value={selectedTechCenter}
              onChange={(event) => {
                setSelectedTechCenter(event.target.value);
                setCurrentPage(1);
              }}
              className="h-10 w-full min-w-0 border border-border bg-card px-3 text-sm focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold"
            >
              <option value="all">
                {canViewAllCenters ? 'All tech centers' : 'My tech center'}
              </option>
              {centers.map((center) => (
                <option key={center.id} value={center.id}>
                  {center.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <nav
              aria-label="Filter students by study load"
              className="flex flex-nowrap gap-2 overflow-x-auto"
            >
              {(
                [
                  {
                    id: 'all',
                    label: 'With courses',
                    count: courseEnrollmentCounts.withCourses,
                  },
                  {
                    id: 'full-time',
                    label: 'Full-time',
                    count: studyLoadCounts.fullTime,
                  },
                  {
                    id: 'half-time',
                    label: 'Part-time',
                    count: studyLoadCounts.halfTime,
                  },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={studyLoad === option.id}
                  onClick={() => {
                    setStudyLoad(option.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 whitespace-nowrap border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:px-4 ${
                    studyLoad === option.id
                      ? 'border-navy bg-navy text-white'
                      : 'border-border bg-card text-foreground hover:border-gold'
                  }`}
                >
                  <span className="min-w-0 truncate text-sm font-semibold">{option.label}</span>
                  <span
                    className={`shrink-0 font-mono text-sm font-bold ${
                      studyLoad === option.id
                        ? 'text-[#F3D9A8]'
                        : 'text-chart-3'
                    }`}
                    aria-label={
                      isLoading
                        ? `Loading ${option.label.toLowerCase()} count`
                        : `${option.count} students`
                    }
                  >
                    <CountDisplay value={option.count} loading={isLoading} />
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </section>

        {isLoading ? (
          <div className="mt-6" role="status">
            <CourseUnitsSkeleton />
          </div>
        ) : error ? (
          <div className="py-6" role="alert">
            <div className="flex items-center gap-2 text-sm font-semibold text-chart-5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Could not load the course units roster.
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 text-sm font-semibold text-foreground underline underline-offset-2 hover:text-gold"
            >
              Try again
            </button>
          </div>
        ) : (
          <section aria-label="Students and course units">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {filteredStudents.length}{' '}
                {filteredStudents.length === 1 ? 'student' : 'students'}
              </p>
              <div className="relative w-full max-w-xs sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="course-units-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search name or course unit…"
                  aria-label="Search students by name or course unit"
                  className="h-10 w-full min-w-0 border border-border bg-card py-2 pl-10 pr-3 text-[15px] focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
            </div>
            {filteredStudents.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">
                No students match the selected filters.
              </p>
            ) : (
              <ul className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                {currentStudents.map((student) => {
                  const totalCredits = getTotalCredits(student);
                  const fullName =
                    `${student.firstName} ${student.lastName}`.trim();
                  const takesReligion =
                    student.studentCourses[0]?.takesReligion ?? false;
                  const hasCourses = student.studentCourses.length > 0;

                  const initials = fullName
                    .split(' ')
                    .map((part) => part.charAt(0))
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <li
                      key={student.id}
                      className="min-w-0 rounded-2xl bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Link
                          href={`/dashboard/students/${student.id}`}
                          className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted transition-transform hover:scale-105"
                          aria-label={`View ${fullName || 'student'} profile`}
                        >
                          {student.profileImageUrl ? (
                            <Image
                              src={student.profileImageUrl}
                              alt={fullName || 'Student'}
                              fill
                              sizes="48px"
                              className="object-cover object-[center_30%]"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-sm font-bold text-muted-foreground">
                              {initials || '?'}
                            </span>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <h2 className="break-words text-[15px] font-bold leading-tight text-foreground">
                            {fullName || 'Unnamed student'}
                          </h2>
                          <p className="mt-0.5 break-words text-[11.5px] text-muted-foreground">
                            {student.techCenter?.name ?? 'No tech center'}
                            {hasCourses &&
                              ` · Religion: ${takesReligion ? 'Yes' : 'No'}`}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-gold/10 px-2.5 py-1 text-[11px] font-bold tabular-nums text-gold">
                          {totalCredits}{' '}
                          {totalCredits === 1 ? 'credit' : 'credits'}
                        </span>
                      </div>
                      {student.studentCourses.length > 0 ? (
                        <ul className="mt-3 min-w-0 space-y-1.5 border-t border-border/60 pt-3">
                          {student.studentCourses.map((course) => (
                            <li
                              key={course.id}
                              className="flex min-w-0 items-baseline justify-between gap-x-4 gap-y-0.5 text-sm"
                            >
                              <span className="flex min-w-0 items-baseline gap-1.5">
                                <span className="h-1 w-1 shrink-0 translate-y-[-2px] rounded-full bg-gold" />
                                <span className="break-words text-foreground">
                                  {course.courseUnit}
                                </span>
                              </span>
                              <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                                {course.credits}{' '}
                                {course.credits === 1 ? 'credit' : 'credits'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 border-t border-border/60 pt-3 text-sm text-muted-foreground">
                          No courses listed
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
              {filteredStudents.length > STUDENTS_PER_PAGE && (
                <nav
                  aria-label="Student list pagination"
                  className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
                >
                  <p className="text-sm text-muted-foreground">
                    Showing {firstStudentIndex}–{lastStudentIndex} of{' '}
                    {filteredStudents.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="inline-flex min-h-10 items-center gap-1 border border-border bg-card px-3 text-sm font-semibold text-foreground hover:border-gold disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </button>
                    <span className="px-1 text-sm text-muted-foreground" aria-live="polite">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="inline-flex min-h-10 items-center gap-1 border border-border bg-card px-3 text-sm font-semibold text-foreground hover:border-gold disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
          </section>
        )}
      </div>
    </main>
  );
}
