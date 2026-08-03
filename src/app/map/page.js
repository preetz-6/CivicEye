'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';

// Leaflet must be loaded client-side only
const MapContainer = dynamic(
  () => import('react-leaflet').then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import('react-leaflet').then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import('react-leaflet').then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import('react-leaflet').then((mod) => mod.Popup),
  { ssr: false }
);

export default function MapPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [L, setL] = useState(null);

  useEffect(() => {
    // Load Leaflet client-side
    import('leaflet').then((leaflet) => {
      setL(leaflet.default);
    });
  }, []);

  const fetchComplaints = useCallback(async () => {
    try {
      const statuses = ['approved', 'assigned', 'in_progress', 'resolved'];
      const all = [];
      for (const status of statuses) {
        const res = await fetch(`/api/complaints?status=${status}&limit=100`);
        const data = await res.json();
        all.push(...(data.complaints || []));
      }
      const unique = Array.from(new Map(all.map(c => [c.id, c])).values());
      setComplaints(unique);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const getStatusColor = (status) => {
    const colors = {
      approved: '#6366f1',
      assigned: '#6366f1',
      in_progress: '#f59e0b',
      resolved: '#22c55e',
    };
    return colors[status] || '#ef4444';
  };

  const getCategoryEmoji = (cat) => {
    const map = {
      pothole: '🕳️', garbage: '🗑️', streetlight: '💡', water: '💧',
      drainage: '🚰', road_damage: '🛣️', fallen_tree: '🌳', other: '📋',
    };
    return map[cat] || '📋';
  };

  const createIcon = (status, upvoteCount) => {
    if (!L) return undefined;
    const color = getStatusColor(status);
    const size = Math.min(14 + upvoteCount * 2, 30); // bigger pins for more upvotes

    return L.divIcon({
      className: 'custom-marker',
      html: `<div style="
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      "></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  };

  if (loading || !L) {
    return <div className="loading"><div className="spinner" /> Loading map...</div>;
  }

  return (
    <div className="map-container">
      <MapContainer
        center={[12.9716, 77.5946]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {complaints.map((c) => (
          <Marker
            key={c.id}
            position={[c.lat, c.lng]}
            icon={createIcon(c.status, c.upvoteCount)}
          >
            <Popup>
              <div style={{ minWidth: 200, fontFamily: 'Inter, sans-serif' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 700 }}>
                    {getCategoryEmoji(c.category)} {c.category.replace('_', ' ')}
                  </span>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    background: `${getStatusColor(c.status)}22`,
                    color: getStatusColor(c.status),
                  }}>
                    {c.status.replace('_', ' ')}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', marginBottom: 8 }}>{c.description}</p>
                <div style={{ fontSize: '0.75rem', color: '#666' }}>
                  By {c.user?.name} · ▲ {c.upvoteCount} upvotes
                  {c.wardName && ` · 📍 ${c.wardName}`}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
