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
    // Sequential — parallel writes on related collections deadlock on MongoDB
    const users = await prisma.user.updateMany({
      where: { tuitionAmount: { not: 0 } },
      data: { tuitionAmount: 0 },
    });
    const courses = await prisma.studentCourse.updateMany({
      where: { tuition: { not: 0 } },
      data: { tuition: 0 },
    });

    return NextResponse.json({
      success: true,
      updatedUsers: users.count,
      updatedCourses: courses.count,
    });
  } catch (error) {
    console.error('Clear tuition failed:', error);
    return NextResponse.json(
      { error: 'Could not update tuition' },
      { status: 500 },
    );
  }
}
