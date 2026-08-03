import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUser } from '@/lib/auth';

// POST /api/upvotes — toggle upvote on a complaint
export async function POST(request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { complaintId } = await request.json();
    if (!complaintId) {
      return NextResponse.json({ error: 'complaintId is required' }, { status: 400 });
    }

    // Check if user already upvoted
    const existing = await prisma.upvote.findUnique({
      where: { complaintId_userId: { complaintId, userId: user.id } },
    });

    if (existing) {
      // Remove upvote
      await prisma.upvote.delete({ where: { id: existing.id } });
      await prisma.complaint.update({
        where: { id: complaintId },
        data: { upvoteCount: { decrement: 1 } },
      });
      return NextResponse.json({ upvoted: false });
    } else {
      // Add upvote
      await prisma.upvote.create({
        data: { complaintId, userId: user.id },
      });
      await prisma.complaint.update({
        where: { id: complaintId },
        data: { upvoteCount: { increment: 1 } },
      });
      return NextResponse.json({ upvoted: true });
    }
  } catch (error) {
    console.error('Upvote error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
