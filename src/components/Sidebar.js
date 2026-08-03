'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const isActive = (path) => pathname === path;

  const citizenLinks = [
    { href: '/feed', label: 'Feed', icon: 'F' },
    { href: '/report', label: 'Report Issue', icon: 'R' },
    { href: '/history', label: 'My History', icon: 'H' },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Dashboard', icon: 'D' },
  ];

  const officerLinks = [
    { href: '/officer', label: 'Dashboard', icon: 'D' },
  ];

  const links =
    user.role === 'admin' ? adminLinks :
    user.role === 'officer' ? officerLinks :
    citizenLinks;

  return (
    <>
      {/* Mobile Top Header */}
      <div className="mobile-header">
        <Link href="/" className="sidebar-brand">
          <span>CivicEye</span>
        </Link>
        <button
          className="mobile-toggle-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Navigation"
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Drawer */}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <Link href="/" className="sidebar-brand" onClick={() => setMobileOpen(false)}>
            <span>CivicEye</span>
          </Link>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user.name}</div>
            <div className="sidebar-user-role">{user.role}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`sidebar-link ${isActive(link.href) ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="sidebar-link-icon">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="sidebar-link"
            onClick={() => {
              setMobileOpen(false);
              logout();
            }}
          >
            <span className="sidebar-link-icon">X</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
