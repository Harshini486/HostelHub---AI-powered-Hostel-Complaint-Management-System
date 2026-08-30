import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui';

export function ProtectedRoute({
  children,
  role,
}: {
  children: ReactNode;
  role: 'student' | 'admin';
}) {
  const { session, role: currentRole, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!session) return <Navigate to={role === 'admin' ? '/admin/login' : '/student/login'} replace />;
  if (currentRole !== role) {
    return <Navigate to={currentRole === 'admin' ? '/admin/dashboard' : '/student/dashboard'} replace />;
  }
  return <>{children}</>;
}
