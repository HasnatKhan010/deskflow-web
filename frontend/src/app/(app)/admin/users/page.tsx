import type { Metadata } from 'next';
import { Forbidden } from '@/components/Forbidden';
import { UsersTable } from '@/components/UsersTable';
import { canManageUsers } from '@/lib/permissions';
import { requireSession, serverGet } from '@/lib/server-api';
import type { ManagedUser } from '@/lib/types';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage() {
  const user = await requireSession();
  if (!canManageUsers(user.role)) return <Forbidden />; // server check, independent of middleware
  const { data } = await serverGet<{ data: ManagedUser[] }>('/users');
  return (
    <>
      <h1 className="text-2xl font-bold">Users of {user.company}</h1>
      <p className="muted mt-1 mb-5">Change the role of your team members. You cannot change your own role.</p>
      <UsersTable initial={data} currentUserId={user.id} />
    </>
  );
}
