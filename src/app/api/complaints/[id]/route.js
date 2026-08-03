import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { getOfficerForWard } from '@/lib/wards';

// GET /api/complaints/[id] — get single complaint
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true } },
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { upvotes: true, comments: true } },
      },
    });

    if (!complaint) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    // Strip embedding from response
    const { embedding, ...rest } = complaint;
    return NextResponse.json({ complaint: rest });
  } catch (error) {
    console.error('Get complaint error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/complaints/[id] — update complaint status
export async function PATCH(request, { params }) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await params;
    const { status } = await request.json();

    const validStatuses = ['submitted', 'pending', 'approved', 'assigned', 'in_progress', 'resolved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const complaint = await prisma.complaint.findUnique({ where: { id } });
    if (!complaint) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    const updateData = { status };

    // When admin approves, auto-assign officer
    if (status === 'approved' && complaint.wardName) {
      const officerId = await getOfficerForWard(complaint.wardName);
      if (officerId) {
        updateData.officerId = officerId;
        updateData.status = 'assigned';
      }
    }

    const updated = await prisma.complaint.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const { embedding, ...rest } = updated;
    return NextResponse.json({ complaint: rest });
  } catch (error) {
    console.error('Update complaint error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
