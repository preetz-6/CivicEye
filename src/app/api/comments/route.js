import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUser } from '@/lib/auth';

// GET /api/comments?complaintId=xxx — list comments for a complaint
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const complaintId = searchParams.get('complaintId');

    if (!complaintId) {
      return NextResponse.json({ error: 'complaintId is required' }, { status: 400 });
    }

    const comments = await prisma.comment.findMany({
      where: { complaintId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error('Get comments error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/comments — add a comment
export async function POST(request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { complaintId, text } = await request.json();
    if (!complaintId || !text) {
      return NextResponse.json({ error: 'complaintId and text are required' }, { status: 400 });
    }

    const comment = await prisma.comment.create({
      data: {
        complaintId,
        userId: user.id,
        text,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Create comment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
