'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import dynamic from 'next/dynamic';

const MapPanel = dynamic(() => import('@/components/MapPanel'), { ssr: false });

export default function FeedPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [comments, setComments] = useState({});
  const [upvotedMap, setUpvotedMap] = useState({});
  const [showMap, setShowMap] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      const statuses = ['assigned', 'approved', 'in_progress', 'resolved'];
      const all = [];
      for (const s of statuses) {
        const res = await fetch(`/api/complaints?status=${s}&limit=50`);
        const data = await res.json();
        all.push(...(data.complaints || []));
      }
      const unique = Array.from(new Map(all.map(c => [c.id, c])).values());
      unique.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setComplaints(unique);
    } catch (err) {
      console.error('Failed to fetch feed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleUpvote = async (complaintId) => {
    if (!user) return alert('Please login to upvote');
    try {
      const res = await fetch('/api/upvotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaintId }),
      });
      const data = await res.json();
      setUpvotedMap((m) => ({ ...m, [complaintId]: data.upvoted }));
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId
            ? { ...c, upvoteCount: c.upvoteCount + (data.upvoted ? 1 : -1) }
            : c
        )
      );
    } catch {
      console.error('Upvote failed');
    }
  };

  const toggleComments = async (complaintId) => {
    const isExpanded = expandedComments[complaintId];
    setExpandedComments((e) => ({ ...e, [complaintId]: !isExpanded }));
    if (!isExpanded && !comments[complaintId]) {
      try {
        const res = await fetch(`/api/comments?complaintId=${complaintId}`);
        const data = await res.json();
        setComments((c) => ({ ...c, [complaintId]: data.comments || [] }));
      } catch {
        console.error('Failed to load comments');
      }
    }
  };

  const handleComment = async (complaintId) => {
    if (!user) return alert('Please login to comment');
    const text = commentText[complaintId];
    if (!text?.trim()) return;
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaintId, text }),
      });
      const data = await res.json();
      setComments((c) => ({
        ...c,
        [complaintId]: [data.comment, ...(c[complaintId] || [])],
      }));
      setCommentText((t) => ({ ...t, [complaintId]: '' }));
    } catch {
      console.error('Comment failed');
    }
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  };

  if (loading) return <div className="loading"><div className="spinner" /> Loading feed...</div>;

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div className="page-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h1 className="page-title">Community Feed</h1>
            <button
              className={`btn ${showMap ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => setShowMap(!showMap)}
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
          </div>
          <p className="page-subtitle">See what&apos;s happening in your city. Upvote issues to boost priority.</p>

          {complaints.length === 0 ? (
            <div className="empty-state">
              <h3>No complaints yet</h3>
              <p>Be the first to report an issue!</p>
            </div>
          ) : (
            <div className="card-grid">
              {complaints.map((c) => (
                <div key={c.id} className="feed-card">
                  {c.photoUrls && c.photoUrls.length > 0 && (
                    <div className="feed-card-images">
                      <img src={c.photoUrls[0]} alt="complaint" />
                    </div>
                  )}
                  <div className="feed-card-body">
                    <div className="feed-card-meta">
                      <div className="avatar">{c.user?.name?.[0] || '?'}</div>
                      <div>
                        <strong style={{ color: 'var(--text-primary)' }}>{c.user?.name}</strong>
                        <span style={{ marginLeft: 8 }}>{formatDate(c.createdAt)}</span>
                      </div>
                      <span className={`badge badge-${c.status}`} style={{ marginLeft: 'auto' }}>
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="feed-card-description">{c.description}</div>

                    <div className="feed-card-location">
                      {c.category.replace('_', ' ')}
                      {c.wardName && <> · {c.wardName}</>}
                    </div>

                    <div className="feed-card-footer">
                      <button
                        className={`upvote-btn ${upvotedMap[c.id] ? 'upvoted' : ''}`}
                        onClick={() => handleUpvote(c.id)}
                      >
                        ▲ {c.upvoteCount}
                      </button>

                      <button
                        className="btn-icon"
                        onClick={() => toggleComments(c.id)}
                        title="Comments"
                      >
                        Comments ({c._count?.comments || 0})
                      </button>
                    </div>
                  </div>

                  {expandedComments[c.id] && (
                    <div className="comments-section">
                      {user && (
                        <div className="comment-input-row">
                          <input
                            placeholder="Write a comment..."
                            value={commentText[c.id] || ''}
                            onChange={(e) => setCommentText((t) => ({ ...t, [c.id]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && handleComment(c.id)}
                          />
                          <button className="btn btn-primary btn-sm" onClick={() => handleComment(c.id)}>
                            Post
                          </button>
                        </div>
                      )}

                      {(comments[c.id] || []).map((comment) => (
                        <div key={comment.id} className="comment-item">
                          <div className="avatar" style={{ width: 28, height: 28, fontSize: '0.65rem', flexShrink: 0 }}>
                            {comment.user?.name?.[0]}
                          </div>
                          <div>
                            <strong style={{ fontSize: '0.85rem' }}>{comment.user?.name}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                              {formatDate(comment.createdAt)}
                            </span>
                            <p style={{ fontSize: '0.9rem', marginTop: 2 }}>{comment.text}</p>
                          </div>
                        </div>
                      ))}

                      {(!comments[c.id] || comments[c.id].length === 0) && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '12px 0' }}>
                          No comments yet. Be the first!
                        </p>
                      )}
                    </div>
                  )}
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
            Complaint Map
          </div>
          <div style={{ height: 'calc(100% - 44px)' }}>
            <MapPanel complaints={complaints} />
          </div>
        </div>
      )}
    </div>
  );
}
