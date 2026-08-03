'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();

  const isActive = (path) => pathname === path ? 'active' : '';

  if (loading) return (
    <nav className="navbar">
      <Link href="/" className="navbar-brand">
        <span>CivicEye</span>
      </Link>
    </nav>
  );

  return (
    <nav className="navbar">
      <Link href="/" className="navbar-brand">
        <span>CivicEye</span>
      </Link>

      <div className="navbar-links">
        {user ? (
          <>
            {user.role === 'citizen' && (
              <>
                <Link href="/feed" className={isActive('/feed')}>Feed</Link>
                <Link href="/report" className={isActive('/report')}>Report</Link>
                <Link href="/history" className={isActive('/history')}>History</Link>
              </>
            )}

            {user.role === 'admin' && (
              <Link href="/admin" className={isActive('/admin')}>Dashboard</Link>
            )}

            {user.role === 'officer' && (
              <Link href="/officer" className={isActive('/officer')}>Dashboard</Link>
            )}

            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link href="/login" className={isActive('/login')}>Login</Link>
            <Link href="/signup" className="btn btn-primary btn-sm">
              Sign Up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
