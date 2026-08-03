import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { getEmbedding } from '@/lib/embeddings';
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

    return NextResponse.json({ complaints });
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

    // Generate embedding for duplicate detection
    let embedding = [];
    try {
      embedding = await getEmbedding(description);
    } catch (err) {
      console.error('Embedding generation failed, proceeding without:', err);
    }

    // Auto-assign ward based on location
    const wardName = getWardForLocation(lat, lng);

    const complaint = await prisma.complaint.create({
      data: {
        userId: user.id,
        description,
        photoUrls: photoUrls || [],
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        category,
        wardName,
        embedding,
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
