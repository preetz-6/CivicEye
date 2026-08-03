'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import dynamic from 'next/dynamic';

const MapPanel = dynamic(() => import('@/components/MapPanel'), { ssr: false });

export default function OfficerPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [allComplaints, setAllComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('assigned');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'officer')) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const fetchComplaints = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/complaints?officerId=${user.id}&status=${tab}&limit=50`);
      const data = await res.json();
      const sorted = (data.complaints || []).sort((a, b) => b.upvoteCount - a.upvoteCount);
      setComplaints(sorted);
    } catch (err) {
      console.error('Failed to fetch:', err);
    } finally {
      setLoading(false);
    }
  }, [user, tab]);

  const fetchAllComplaints = useCallback(async () => {
    if (!user) return;
    try {
      const statuses = ['assigned', 'in_progress', 'resolved'];
      const all = [];
      for (const s of statuses) {
        const res = await fetch(`/api/complaints?officerId=${user.id}&status=${s}&limit=100`);
        const data = await res.json();
        all.push(...(data.complaints || []));
      }
      setAllComplaints(Array.from(new Map(all.map(c => [c.id, c])).values()));
    } catch { /* ignore */ }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'officer') {
      fetchComplaints();
      fetchAllComplaints();
    }
  }, [user, fetchComplaints, fetchAllComplaints]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      fetchComplaints();
      fetchAllComplaints();
    } catch {
      console.error('Update failed');
    }
  };

  if (authLoading || !user) return <div className="loading"><div className="spinner" /> Loading...</div>;

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div className="page-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h1 className="page-title">Ward Officer Dashboard</h1>
            <button
              className={`btn ${showMap ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setShowMap(!showMap)}
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
          </div>
          <p className="page-subtitle">
            Your ward: <strong>{user.ward}</strong> — Sorted by community priority (upvotes)
          </p>

          <div className="tabs">
            {['assigned', 'in_progress', 'resolved'].map((t) => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="loading"><div className="spinner" /> Loading...</div>
          ) : complaints.length === 0 ? (
            <div className="empty-state">
              <h3>No complaints {tab === 'assigned' ? 'to work on' : `marked as ${tab.replace('_', ' ')}`}</h3>
              <p>{tab === 'assigned' ? 'Great job! All caught up.' : ''}</p>
            </div>
          ) : (
            <div className="card-grid">
              {complaints.map((c) => (
                <div key={c.id} className="card">
                  <div className="card-header">
                    <strong>{c.category.replace('_', ' ')}</strong>
                    <span className={`badge badge-${c.status}`}>{c.status.replace('_', ' ')}</span>
                  </div>

                  <p style={{ fontSize: '0.9rem', marginBottom: 16, lineHeight: 1.6 }}>{c.description}</p>

                  {c.photoUrls && c.photoUrls.length > 0 && (
                    <div style={{ marginBottom: 16, display: 'flex', gap: 4, overflow: 'auto' }}>
                      {c.photoUrls.map((url, i) => (
                        <img key={i} src={url} alt="complaint" style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 8 }} />
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ display: 'flex', gap: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      <span>{c.wardName}</span>
                      <span>By {c.user?.name}</span>
                    </div>
                    <div className="upvote-btn upvoted" style={{ cursor: 'default' }}>▲ {c.upvoteCount} priority</div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {c.status === 'assigned' && (
                      <button className="btn btn-primary btn-sm" onClick={() => handleStatusUpdate(c.id, 'in_progress')}>
                        Start Working
                      </button>
                    )}
                    {c.status === 'in_progress' && (
                      <button className="btn btn-success btn-sm" onClick={() => handleStatusUpdate(c.id, 'resolved')}>
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showMap && (
        <div style={{
          width: 420,
          borderLeft: '1px solid var(--border)',
          background: 'var(--bg-secondary)',
          flexShrink: 0,
        }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', fontWeight: 600 }}>
            Your Ward Map
          </div>
          <div style={{ height: 'calc(100% - 44px)' }}>
            <MapPanel complaints={allComplaints} />
          </div>
        </div>
      )}
    </div>
  );
}
