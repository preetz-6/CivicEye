import { cosineSimilarity } from './embeddings';

// Haversine distance in meters between two lat/lng points
export function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth's radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Get a bounding box for a given lat/lng and radius in meters
// Used for fast SQL filtering before doing precise distance calc
export function getBoundingBox(lat, lng, radiusMeters) {
  const latDelta = radiusMeters / 111320; // ~111.32 km per degree of latitude
  const lngDelta = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));
  
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

// Check candidates for duplicates based on distance + AI semantic similarity
export function findDuplicates(newEmbedding, newLat, newLng, candidates, options = {}) {
  const {
    maxDistance = 200,       // meters
    minSimilarity = 0.75,   // cosine similarity threshold
  } = options;

  const results = [];

  for (const candidate of candidates) {
    const distance = haversineDistance(newLat, newLng, candidate.lat, candidate.lng);
    
    if (distance > maxDistance) continue;

    let similarity = 0;
    if (candidate.embedding && candidate.embedding.length > 0) {
      similarity = cosineSimilarity(newEmbedding, candidate.embedding);
    }

    if (similarity >= minSimilarity) {
      results.push({
        complaint: candidate,
        distance: Math.round(distance),
        similarity: Math.round(similarity * 100) / 100,
      });
    }
  }

  // Sort by similarity (highest first)
  results.sort((a, b) => b.similarity - a.similarity);
  return results;
}
