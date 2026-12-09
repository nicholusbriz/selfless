import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/server';
import { prisma } from '@/lib/prisma/client';

export const runtime = 'nodejs';

export async function POST() {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (user.role?.name !== 'dev') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    // Grades must go first — StudentCourse relation is onDelete: NoAction
    const grades = await prisma.grade.deleteMany({});
    const courses = await prisma.studentCourse.deleteMany({});

    return NextResponse.json({
      success: true,
      deletedGrades: grades.count,
      deletedCourses: courses.count,
    });
  } catch (error) {
    console.error('Term reset failed:', error);
    return NextResponse.json(
      { error: 'Could not reset term data' },
      { status: 500 },
    );
  }
}
