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

    // Get users who posted recently (last 48 hours) for stories
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

    const recentPosters = await prisma.user.findMany({
      where: {
        media: {
          some: {
            approvalStatus: 'APPROVED',
            category: 'gallery',
            createdAt: {
              gte: twoDaysAgo,
            },
          },
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profileImageUrl: true,
        media: {
          where: {
            approvalStatus: 'APPROVED',
            category: 'gallery',
            createdAt: {
              gte: twoDaysAgo,
            },
          },
          select: {
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        media: {
          _count: 'desc',
        },
      },
      take: 20,
    });

    const formattedUsers = recentPosters.map((user) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImageUrl: user.profileImageUrl,
      hasNewStory: user.media.length > 0,
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error('Error fetching stories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stories' },
      { status: 500 }
    );
  }
}
