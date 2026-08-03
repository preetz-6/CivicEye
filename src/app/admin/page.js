'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import dynamic from 'next/dynamic';

const MapPanel = dynamic(() => import('@/components/MapPanel'), { ssr: false });

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [allComplaints, setAllComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ submitted: 0, approved: 0, resolved: 0, total: 0 });
  const [tab, setTab] = useState('submitted');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/complaints?status=${tab}&limit=50`);
      const data = await res.json();
      setComplaints(data.complaints || []);
    } catch (err) {
      console.error('Failed to fetch:', err);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  const fetchAllComplaints = useCallback(async () => {
    try {
      const statuses = ['approved', 'assigned', 'in_progress', 'resolved'];
      const all = [];
      for (const s of statuses) {
        const res = await fetch(`/api/complaints?status=${s}&limit=100`);
        const data = await res.json();
        all.push(...(data.complaints || []));
      }
      setAllComplaints(Array.from(new Map(all.map(c => [c.id, c])).values()));
    } catch { /* ignore */ }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const statuses = ['submitted', 'approved', 'assigned', 'in_progress', 'resolved'];
      const counts = {};
      let total = 0;
      for (const s of statuses) {
        const res = await fetch(`/api/complaints?status=${s}&limit=100`);
        const data = await res.json();
        counts[s] = data.complaints?.length || 0;
        total += counts[s];
      }
      setStats({ ...counts, total });
    } catch {
      console.error('Failed to fetch stats');
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchComplaints();
      fetchStats();
      fetchAllComplaints();
    }
  }, [user, fetchComplaints, fetchStats, fetchAllComplaints]);

  const handleAction = async (id, status) => {
    try {
      await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      fetchComplaints();
      fetchStats();
      fetchAllComplaints();
    } catch {
      console.error('Action failed');
    }
  };

  if (authLoading || !user) return <div className="loading"><div className="spinner" /> Loading...</div>;

  return (
    <div className="admin-page-layout">
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div className="page-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 12 }}>
            <h1 className="page-title">Admin Dashboard</h1>
            <button
              className={`btn ${showMap ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setShowMap(!showMap)}
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
          </div>
          <p className="page-subtitle">Review and manage community complaints</p>

          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-value">{stats.submitted || 0}</div>
              <div className="stat-label">Pending Review</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{(stats.approved || 0) + (stats.assigned || 0)}</div>
              <div className="stat-label">Approved</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.in_progress || 0}</div>
              <div className="stat-label">In Progress</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.resolved || 0}</div>
              <div className="stat-label">Resolved</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.total || 0}</div>
              <div className="stat-label">Total</div>
            </div>
          </div>

          <div className="tabs" style={{ overflowX: 'auto' }}>
            {['submitted', 'approved', 'assigned', 'in_progress', 'resolved'].map((t) => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="loading"><div className="spinner" /> Loading...</div>
          ) : complaints.length === 0 ? (
            <div className="empty-state">
              <h3>No complaints in this category</h3>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Reporter</th>
                    <th>Ward Name</th>
                    <th>Officer Name</th>
                    <th>Upvotes</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className={`badge badge-${c.status}`}>{c.category.replace('_', ' ')}</span>
                      </td>
                      <td style={{ maxWidth: 260 }}>
                        {c.description.length > 100 ? c.description.substring(0, 100) + '...' : c.description}
                      </td>
                      <td>{c.user?.name}</td>
                      <td><strong>{c.wardName || '—'}</strong></td>
                      <td>
                        {c.officer?.name ? (
                          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{c.officer.name}</span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontWeight: 700 }}>▲ {c.upvoteCount}</td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {tab === 'submitted' && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => handleAction(c.id, 'approved')}>
                                Approve
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleAction(c.id, 'rejected')}>
                                Reject
                              </button>
                            </>
                          )}
                          {tab === 'approved' && (
                            <button className="btn btn-primary btn-sm" onClick={() => handleAction(c.id, 'assigned')}>
                              Assign
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showMap && (
        <div className="admin-map-panel">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: '0.85rem', fontWeight: 600 }}>
            Complaint Map
          </div>
          <div style={{ height: 'calc(100% - 44px)' }}>
            <MapPanel complaints={allComplaints} />
          </div>
        </div>
      )}
    </div>
  );
}
