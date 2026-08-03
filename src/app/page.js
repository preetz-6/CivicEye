'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useEffect } from 'react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === 'admin') router.push('/admin');
      else if (user.role === 'officer') router.push('/officer');
      else router.push('/feed');
    }
  }, [user, loading, router]);

  if (loading) return <div className="loading"><div className="spinner" /> Loading...</div>;

  return (
    <div style={{
      minHeight: '100vh',
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
    }}>
      <div style={{ maxWidth: 840, width: '100%', textAlign: 'center' }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 800,
          letterSpacing: '-1px',
          marginBottom: 8,
        }}>
          <span style={{
            background: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            CivicEye
          </span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 36, fontSize: '1rem' }}>
          Civic Issue Reporting Platform
        </p>

        <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {/* Citizen Login */}
          <div
            className="card"
            style={{ cursor: 'pointer', textAlign: 'center', padding: '32px 20px' }}
            onClick={() => router.push('/login?role=citizen')}
          >
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #818cf8)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '1.2rem', fontWeight: 800, color: 'white',
            }}>C</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Citizen</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Report issues, track complaints, and upvote community problems
            </p>
            <span className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              Login as Citizen
            </span>
          </div>

          {/* Admin Login */}
          <div
            className="card"
            style={{ cursor: 'pointer', textAlign: 'center', padding: '32px 20px' }}
            onClick={() => router.push('/login?role=admin')}
          >
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'linear-gradient(135deg, #a855f7, #c084fc)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '1.2rem', fontWeight: 800, color: 'white',
            }}>A</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Admin</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Review, approve, and manage submitted complaints
            </p>
            <span className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              Login as Admin
            </span>
          </div>

          {/* Ward Officer Login */}
          <div
            className="card"
            style={{ cursor: 'pointer', textAlign: 'center', padding: '32px 20px' }}
            onClick={() => router.push('/login?role=officer')}
          >
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'linear-gradient(135deg, #ec4899, #f472b6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '1.2rem', fontWeight: 800, color: 'white',
            }}>W</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 8 }}>Ward Officer</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Resolve assigned complaints and update progress
            </p>
            <span className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              Login as Officer
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
