import { useAuth } from '@/contexts/AuthContext';
import type { AppRole } from '@/lib/types';

export function useRoles() {
  const { roles } = useAuth();
  return {
    isAdmin: roles.includes('admin') || roles.includes('super_admin'),
    isSuperAdmin: roles.includes('super_admin'),
    isAcudiente: roles.includes('acudiente'),
    hasRole: (role: AppRole) => roles.includes(role),
    roles,
  };
}
