'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/complaints?userId=${user.id}&limit=50`);
      const data = await res.json();
      setComplaints(data.complaints || []);
    } catch (err) {
      console.error('Failed to fetch:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchHistory();
  }, [user, fetchHistory]);

  const getStatusStep = (status) => {
    const steps = ['submitted', 'pending', 'approved', 'assigned', 'in_progress', 'resolved'];
    return steps.indexOf(status);
  };

  const STATUS_FLOW = [
    { key: 'submitted', label: 'Submitted' },
    { key: 'approved', label: 'Approved' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
  ];

  if (authLoading || !user) return <div className="loading"><div className="spinner" /> Loading...</div>;

  return (
    <div className="page-container">
      <h1 className="page-title">My Complaints</h1>
      <p className="page-subtitle">Track the status of your reported issues</p>

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading...</div>
      ) : complaints.length === 0 ? (
        <div className="empty-state">
          <h3>No complaints yet</h3>
          <p>Report your first civic issue to get started!</p>
          <button className="btn btn-primary" onClick={() => router.push('/report')} style={{ marginTop: 16 }}>
            Report an Issue
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {complaints.map((c) => (
            <div key={c.id} className="card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div>
                    <strong>{c.category.replace('_', ' ')}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(c.createdAt).toLocaleDateString()} · {c.wardName || 'Unknown ward'}
                    </div>
                  </div>
                </div>
                <span className={`badge badge-${c.status}`}>
                  {c.status.replace('_', ' ')}
                </span>
              </div>

              <p style={{ fontSize: '0.9rem', marginBottom: 16, color: 'var(--text-secondary)' }}>
                {c.description}
              </p>

              {c.status !== 'rejected' && (
                <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 8 }}>
                  {STATUS_FLOW.map((step) => {
                    const current = getStatusStep(c.status);
                    const stepIdx = getStatusStep(step.key);
                    const isActive = stepIdx <= current;
                    const isCurrent = step.key === c.status;

                    return (
                      <div key={step.key} style={{ flex: 1, textAlign: 'center' }}>
                        <div style={{
                          height: 4,
                          borderRadius: 2,
                          background: isActive ? 'var(--accent)' : 'var(--border)',
                          transition: 'background 0.3s',
                          marginBottom: 4,
                        }} />
                        <span style={{
                          fontSize: '0.65rem',
                          color: isCurrent ? 'var(--accent)' : isActive ? 'var(--text-secondary)' : 'var(--text-muted)',
                          fontWeight: isCurrent ? 700 : 400,
                        }}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {c.status === 'rejected' && (
                <div className="alert alert-error" style={{ marginBottom: 0 }}>
                  This complaint was rejected by the admin.
                </div>
              )}

              <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8 }}>
                <span>▲ {c.upvoteCount} upvotes</span>
                <span>{c._count?.comments || 0} comments</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
