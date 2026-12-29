import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/nextauth';
import { prisma } from '@/lib/prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const offset = Math.max(0, parseInt(searchParams.get('offset') || '0'));
    const limit = Math.min(10, parseInt(searchParams.get('limit') || '10'));

    // Fetch approved media posts
    const posts = await prisma.media.findMany({
      where: {
        approvalStatus: 'APPROVED',
        category: 'gallery',
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImageUrl: true,
            hasVerifiedBadge: true,
            techCenter: {
              select: {
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: offset,
      take: limit + 1, // Fetch one extra to determine hasMore
    });

    const hasMore = posts.length > limit;
    const displayPosts = posts.slice(0, limit);

    // Get user interactions for each post
    const userInteractions = await prisma.mediaLike.findMany({
      where: {
        userId: session.user.id,
        mediaId: { in: displayPosts.map((p) => p.id) },
      },
      select: { mediaId: true },
    });

    const userSaves = await prisma.mediaSave.findMany({
      where: {
        userId: session.user.id,
        mediaId: { in: displayPosts.map((p) => p.id) },
      },
      select: { mediaId: true },
    });

    const likedSet = new Set(userInteractions.map((l) => l.mediaId));
    const savedSet = new Set(userSaves.map((s) => s.mediaId));

    const formattedPosts = displayPosts.map((post) => ({
      id: post.id,
      mediaUrl: post.publicUrl,
      contentType: post.contentType,
      title: post.title,
      description: post.description,
      viewCount: post.viewCount,
      author: {
        id: post.user?.id || '',
        firstName: post.user?.firstName || 'Unknown',
        lastName: post.user?.lastName || 'User',
        profileImageUrl: post.user?.profileImageUrl,
        hasVerifiedBadge: post.user?.hasVerifiedBadge,
      },
      techCenter: post.user?.techCenter,
      createdAt: post.createdAt.toISOString(),
      stats: {
        likes: post._count.likes,
        comments: post._count.comments,
        isLiked: likedSet.has(post.id),
        isSaved: savedSet.has(post.id),
      },
    }));

    return NextResponse.json({
      posts: formattedPosts,
      hasMore,
      nextOffset: offset + limit,
    });
  } catch (error) {
    console.error('Error fetching feed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feed' },
      { status: 500 }
    );
  }
}
