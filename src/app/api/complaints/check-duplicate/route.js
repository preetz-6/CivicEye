import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getEmbedding } from '@/lib/embeddings';
import { getBoundingBox, findDuplicates } from '@/lib/duplicate';

// POST /api/complaints/check-duplicate
// Pre-submission check: finds potential duplicate complaints
export async function POST(request) {
  try {
    const { description, lat, lng, category } = await request.json();

    if (!description || lat == null || lng == null) {
      return NextResponse.json({ error: 'Description and location are required' }, { status: 400 });
    }

    // Step 1: Generate embedding for the new complaint
    let newEmbedding = [];
    try {
      newEmbedding = await getEmbedding(description);
    } catch (err) {
      console.error('Embedding failed:', err);
      return NextResponse.json({ duplicates: [] }); // can't check, proceed
    }

    // Step 2: Get candidates within geographic bounding box (~200m radius)
    const bbox = getBoundingBox(parseFloat(lat), parseFloat(lng), 200);
    
    const candidates = await prisma.complaint.findMany({
      where: {
        lat: { gte: bbox.minLat, lte: bbox.maxLat },
        lng: { gte: bbox.minLng, lte: bbox.maxLng },
        status: { not: 'rejected' },
        ...(category ? { category } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
    });

    if (candidates.length === 0) {
      return NextResponse.json({ duplicates: [] });
    }

    // Step 3: AI semantic similarity check
    const duplicates = findDuplicates(
      newEmbedding,
      parseFloat(lat),
      parseFloat(lng),
      candidates,
      { maxDistance: 200, minSimilarity: 0.75 }
    );

    // Strip embeddings from response (no need to send 384 floats to client)
    const cleanDuplicates = duplicates.map(d => ({
      ...d,
      complaint: { ...d.complaint, embedding: undefined },
    }));

    return NextResponse.json({ duplicates: cleanDuplicates });
  } catch (error) {
    console.error('Duplicate check error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
