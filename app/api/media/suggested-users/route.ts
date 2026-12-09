import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/nextauth';
import { prisma } from '@/lib/prisma/client';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { techCenterId: true },
    });

    // Find users from same tech center with recent posts
    const suggestedUsers = await prisma.user.findMany({
      where: {
        id: { not: session.user.id },
        techCenterId: currentUser?.techCenterId || undefined,
        media: {
          some: {
            approvalStatus: 'APPROVED',
            category: 'gallery',
          },
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profileImageUrl: true,
        techCenter: {
          select: {
            name: true,
          },
        },
        _count: {
          select: {
            media: {
              where: {
                approvalStatus: 'APPROVED',
                category: 'gallery',
              },
            },
          },
        },
      },
      orderBy: {
        media: {
          _count: 'desc',
        },
      },
      take: 10,
    });

    const formattedUsers = suggestedUsers.map((user) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
      techCenter: user.techCenter?.name,
      postCount: user._count.media,
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error('Error fetching suggested users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch suggested users' },
      { status: 500 }
    );
  }
}
