import type { Role } from './types';

/** UI permissions. The API enforces the same rules; hiding a button is never the only check. */
export const canChangeStatus = (role: Role) => role === 'admin' || role === 'agent';
export const canManageUsers = (role: Role) => role === 'admin';

export function navLinks(role: Role) {
  return [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/tickets', label: role === 'customer' ? 'My tickets' : 'Tickets' },
    ...(canManageUsers(role) ? [{ href: '/admin/users', label: 'Users' }] : []),
  ];
}
