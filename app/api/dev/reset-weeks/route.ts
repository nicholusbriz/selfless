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
    // MongoDB doesn't enforce cascades — delete children first
    const attendance = await prisma.attendanceRecord.deleteMany({});
    const registrations = await prisma.cleaningRegistration.deleteMany({});
    const days = await prisma.cleaningDay.deleteMany({});
    const weeks = await prisma.week.deleteMany({});

    return NextResponse.json({
      success: true,
      deletedWeeks: weeks.count,
      deletedDays: days.count,
      deletedRegistrations: registrations.count,
      deletedAttendance: attendance.count,
    });
  } catch (error) {
    console.error('Reset weeks failed:', error);
    return NextResponse.json(
      { error: 'Could not reset weeks' },
      { status: 500 },
    );
  }
}
