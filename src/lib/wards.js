import prisma from './prisma';

// Ward boundaries covering Bangalore (simplified grid)
const WARD_CONFIG = [
  { name: 'North Bangalore', minLat: 13.02, maxLat: 13.08, minLng: 77.55, maxLng: 77.62 },
  { name: 'South Bangalore', minLat: 12.90, maxLat: 12.96, minLng: 77.55, maxLng: 77.62 },
  { name: 'East Bangalore',  minLat: 12.96, maxLat: 13.02, minLng: 77.62, maxLng: 77.70 },
  { name: 'West Bangalore',  minLat: 12.96, maxLat: 13.02, minLng: 77.50, maxLng: 77.57 },
  { name: 'Central Bangalore', minLat: 12.96, maxLat: 13.02, minLng: 77.57, maxLng: 77.62 },
];

// Determine which ward a lat/lng falls into
export function getWardForLocation(lat, lng) {
  for (const ward of WARD_CONFIG) {
    if (lat >= ward.minLat && lat <= ward.maxLat && lng >= ward.minLng && lng <= ward.maxLng) {
      return ward.name;
    }
  }
  return 'Central Bangalore'; // fallback
}

// Get the officer assigned to a ward
export async function getOfficerForWard(wardName) {
  const ward = await prisma.ward.findUnique({ where: { name: wardName } });
  return ward?.officerId || null;
}
