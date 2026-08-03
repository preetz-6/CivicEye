'use client';

import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';

export default function AppShell({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <main>{children}</main>;
  }

  if (!user) {
    return <main>{children}</main>;
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-content">
        {children}
      </main>
    </div>
  );
}
