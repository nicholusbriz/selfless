import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/nextauth';
import { prisma } from '@/lib/prisma/client';
import { getApprovedMedia } from '../../_lib/interactions';

interface RouteContext {
  params: Promise<{ mediaId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { mediaId } = await context.params;
  const media = await getApprovedMedia(mediaId);
  if (!media) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }
  if (media.userId !== session.user.id) {
    return NextResponse.json({ error: 'Only the post owner can see viewers' }, { status: 403 });
  }

  try {
    const viewers = await prisma.mediaView.findMany({
      where: { mediaId },
      orderBy: { viewedAt: 'desc' },
      select: {
        viewedAt: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImageUrl: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, viewers });
  } catch (error) {
    console.error('Load media viewers failed:', error);
    return NextResponse.json(
      { success: false, error: 'Could not load video viewers' },
      { status: 500 },
    );
  }
}

export async function POST(_request: Request, context: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { mediaId } = await context.params;
  const media = await getApprovedMedia(mediaId);
  if (!media) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }
  if (!media.contentType.startsWith('video/')) {
    return NextResponse.json({ error: 'Views are only tracked for videos' }, { status: 400 });
  }

  try {
    let viewCount: number;
    try {
      viewCount = await prisma.$transaction(async (transaction) => {
        await transaction.mediaView.create({
          data: { mediaId, userId: session.user.id },
        });
        const updatedMedia = await transaction.media.update({
          where: { id: mediaId },
          data: { viewCount: { increment: 1 } },
          select: { viewCount: true },
        });
        return updatedMedia.viewCount;
      });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2002'
      ) {
        throw error;
      }

      const existingMedia = await prisma.media.findUnique({
        where: { id: mediaId },
        select: { viewCount: true },
      });
      if (!existingMedia) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
      viewCount = existingMedia.viewCount;
    }

    return NextResponse.json({ success: true, viewCount });
  } catch (error) {
    console.error('Record media view failed:', error);
    return NextResponse.json(
      { success: false, error: 'Could not record video view' },
      { status: 500 },
    );
  }
}
