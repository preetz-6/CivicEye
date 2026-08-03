'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const CATEGORIES = [
  { value: 'pothole', label: 'Pothole' },
  { value: 'garbage', label: 'Garbage / Waste' },
  { value: 'streetlight', label: 'Street Light' },
  { value: 'water', label: 'Water Supply' },
  { value: 'drainage', label: 'Drainage / Sewage' },
  { value: 'road_damage', label: 'Road Damage' },
  { value: 'fallen_tree', label: 'Fallen Tree' },
  { value: 'other', label: 'Other' },
];

export default function ReportPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    description: '',
    category: '',
    lat: '',
    lng: '',
  });
  const [photos, setPhotos] = useState([]);
  const [photoPreview, setPhotoPreview] = useState([]);
  const [locationStatus, setLocationStatus] = useState('idle');
  const [duplicates, setDuplicates] = useState([]);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState('form');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const getLocation = () => {
    setLocationStatus('loading');
    if (!navigator.geolocation) {
      setLocationStatus('error');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        setLocationStatus('success');
      },
      () => {
        setLocationStatus('error');
      },
      { enableHighAccuracy: true }
    );
  };

  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files);
    setPhotos(files);
    const previews = files.map((f) => URL.createObjectURL(f));
    setPhotoPreview(previews);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const checkDuplicates = async () => {
    setChecking(true);
    setError('');

    try {
      const res = await fetch('/api/complaints/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: form.description,
          lat: form.lat,
          lng: form.lng,
          category: form.category,
        }),
      });

      const data = await res.json();

      if (data.duplicates && data.duplicates.length > 0) {
        setDuplicates(data.duplicates);
        setStep('duplicates');
      } else {
        await submitComplaint();
      }
    } catch {
      setError('Failed to check for duplicates');
    } finally {
      setChecking(false);
    }
  };

  const submitComplaint = async () => {
    setSubmitting(true);
    setError('');

    try {
      let photoUrls = [];
      if (photos.length > 0) {
        const formData = new FormData();
        photos.forEach((p) => formData.append('files', p));

        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
        const uploadData = await uploadRes.json();
        photoUrls = uploadData.urls || [];
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          photoUrls,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }

      setSuccess('Complaint submitted successfully!');
      setStep('done');
    } catch {
      setError('Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvoteExisting = async (complaintId) => {
    try {
      await fetch('/api/upvotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaintId }),
      });
      setSuccess('Upvoted the existing complaint! Your voice has been added.');
      setStep('done');
    } catch {
      setError('Failed to upvote');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.lat || !form.lng) {
      setError('Please capture your location first');
      return;
    }
    await checkDuplicates();
  };

  if (authLoading) return <div className="loading"><div className="spinner" /> Loading...</div>;
  if (!user) return null;

  return (
    <div className="page-container" style={{ maxWidth: 680 }}>
      <h1 className="page-title">Report an Issue</h1>
      <p className="page-subtitle">Help improve your community by reporting civic problems</p>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {step === 'form' && (
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Category</label>
              <select name="category" value={form.category} onChange={handleChange} required>
                <option value="">Select issue type</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the issue in detail. What's wrong? Where exactly is it? How bad is it?"
                required
              />
            </div>

            <div className="form-group">
              <label>Photos</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                style={{ padding: 10 }}
              />
              {photoPreview.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {photoPreview.map((src, i) => (
                    <img key={i} src={src} alt="preview" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Location</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button type="button" className="btn btn-secondary" onClick={getLocation}>
                  {locationStatus === 'loading' ? 'Detecting...' :
                   locationStatus === 'success' ? 'Location captured' :
                   locationStatus === 'error' ? 'Retry location' :
                   'Capture Location'}
                </button>
                {form.lat && form.lng && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {form.lat}, {form.lng}
                  </span>
                )}
              </div>
              <div className="two-col" style={{ marginTop: 8 }}>
                <input
                  name="lat"
                  value={form.lat}
                  onChange={handleChange}
                  placeholder="Latitude (e.g. 12.9716)"
                  type="number"
                  step="any"
                />
                <input
                  name="lng"
                  value={form.lng}
                  onChange={handleChange}
                  placeholder="Longitude (e.g. 77.5946)"
                  type="number"
                  step="any"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={checking || submitting}
            >
              {checking ? 'AI is checking for duplicates...' :
               submitting ? 'Submitting...' :
               'Submit Report'}
            </button>
          </form>
        </div>
      )}

      {step === 'duplicates' && (
        <div className="duplicate-alert">
          <h3>AI Detected Potential Duplicates</h3>
          <p>
            Our AI found similar complaints nearby. You can upvote an existing report
            (this boosts its priority) or submit yours as a new complaint.
          </p>

          {duplicates.map((dup, i) => (
            <div key={i} className="duplicate-match">
              <div className="duplicate-match-header">
                <span className={`badge badge-${dup.complaint.status}`}>
                  {dup.complaint.status.replace('_', ' ')}
                </span>
                <span className="similarity-score">
                  {Math.round(dup.similarity * 100)}% match · {dup.distance}m away
                </span>
              </div>
              <p style={{ fontSize: '0.9rem', margin: '8px 0', color: 'var(--text-primary)' }}>
                {dup.complaint.description}
              </p>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                By {dup.complaint.user?.name} · {dup.complaint.upvoteCount} upvotes ·{' '}
                {dup.complaint.category}
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleUpvoteExisting(dup.complaint.id)}
              >
                Upvote This Instead
              </button>
            </div>
          ))}

          <div className="duplicate-actions">
            <button
              className="btn btn-secondary"
              onClick={() => { setStep('form'); setDuplicates([]); }}
            >
              Back to Edit
            </button>
            <button
              className="btn btn-primary"
              onClick={submitComplaint}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Anyway (New Issue)'}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2 style={{ marginBottom: 8 }}>{success}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
            Your complaint is now being reviewed by the admin team.
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => router.push('/history')}>
              View My History
            </button>
            <button className="btn btn-secondary" onClick={() => {
              setStep('form');
              setForm({ description: '', category: '', lat: '', lng: '' });
              setPhotos([]);
              setPhotoPreview([]);
              setDuplicates([]);
              setSuccess('');
              setLocationStatus('idle');
            }}>
              Report Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
