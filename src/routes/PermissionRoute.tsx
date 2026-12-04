import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

export function PermissionRoute({ permission }: { permission: string }) {
  const allowed = useAuthStore((state) => state.hasPermission(permission));
  if (!allowed) {
    return <Navigate to="/access-denied" replace />;
  }
  return <Outlet />;
}
