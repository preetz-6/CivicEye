'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const MapContainer = dynamic(() => import('react-leaflet').then(m => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(m => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(m => m.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(m => m.Popup), { ssr: false });

export default function MapPanel({ complaints = [] }) {
  const [L, setL] = useState(null);

  useEffect(() => {
    import('leaflet').then(l => setL(l.default));
  }, []);

  const getStatusColor = (status) => {
    const colors = {
      approved: '#6366f1', assigned: '#6366f1',
      in_progress: '#f59e0b', resolved: '#22c55e',
    };
    return colors[status] || '#ef4444';
  };

  const createIcon = (status, upvoteCount) => {
    if (!L) return undefined;
    const color = getStatusColor(status);
    const size = Math.min(14 + upvoteCount * 2, 30);
    return L.divIcon({
      className: 'custom-marker',
      html: `<div style="width:${size}px;height:${size}px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  };

  if (!L) return <div className="loading" style={{ height: '100%' }}><div className="spinner" /> Loading map...</div>;

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <MapContainer center={[12.9716, 77.5946]} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {complaints.filter(c => c.lat && c.lng).map(c => (
          <Marker key={c.id} position={[c.lat, c.lng]} icon={createIcon(c.status, c.upvoteCount)}>
            <Popup>
              <div style={{ minWidth: 180, fontFamily: 'Inter, sans-serif' }}>
                <strong>{c.category.replace('_', ' ')}</strong>
                <p style={{ fontSize: '0.8rem', margin: '6px 0' }}>{c.description?.substring(0, 100)}</p>
                <span style={{ fontSize: '0.75rem', color: '#666' }}>
                  ▲ {c.upvoteCount} · {c.status.replace('_', ' ')}
                </span>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
