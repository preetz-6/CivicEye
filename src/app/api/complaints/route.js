import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { getWardForLocation } from '@/lib/wards';

// GET /api/complaints — list complaints with optional filters
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const ward = searchParams.get('ward');
    const category = searchParams.get('category');
    const userId = searchParams.get('userId');
    const officerId = searchParams.get('officerId');
    const limit = parseInt(searchParams.get('limit') || '50');
    const cursor = searchParams.get('cursor');

    const where = {};
    if (status) where.status = status;
    if (ward) where.wardName = ward;
    if (category) where.category = category;
    if (userId) where.userId = userId;
    if (officerId) where.officerId = officerId;

    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });

    // Fetch officer details for complaints that have an officerId
    const officerIds = Array.from(new Set(complaints.map((c) => c.officerId).filter(Boolean)));
    let officerMap = {};
    if (officerIds.length > 0) {
      const officers = await prisma.user.findMany({
        where: { id: { in: officerIds } },
        select: { id: true, name: true, ward: true },
      });
      officerMap = Object.fromEntries(officers.map((o) => [o.id, o]));
    }

    const formatted = complaints.map((c) => ({
      ...c,
      embedding: undefined,
      officer: c.officerId ? officerMap[c.officerId] || null : null,
    }));

    return NextResponse.json({ complaints: formatted });
  } catch (error) {
    console.error('Get complaints error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/complaints — create a new complaint
export async function POST(request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { description, photoUrls, lat, lng, category } = await request.json();

    if (!description || lat == null || lng == null || !category) {
      return NextResponse.json({ error: 'Description, location, and category are required' }, { status: 400 });
    }

    const wardName = getWardForLocation(parseFloat(lat), parseFloat(lng));

    const complaint = await prisma.complaint.create({
      data: {
        userId: user.id,
        description,
        photoUrls: photoUrls || [],
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        category,
        wardName,
        embedding: [],
        status: 'submitted',
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (error) {
    console.error('Create complaint error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
