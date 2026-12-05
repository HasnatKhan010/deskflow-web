'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clientFetch } from '@/lib/client-api';
import { label, ROLES, type ManagedUser, type Role } from '@/lib/types';
import { useToast } from './Toast';

export function UsersTable({ initial, currentUserId }: { initial: ManagedUser[]; currentUserId: number }) {
  const client = useQueryClient();
  const toast = useToast();
  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await clientFetch<{ data: ManagedUser[] }>('/api/bff/users')).data,
    initialData: initial,
  });
  const change = useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) =>
      clientFetch(`/api/bff/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
    onSuccess: () => toast('Role updated'),
    onError: (error) => toast(error.message, 'error'),
    onSettled: () => client.invalidateQueries({ queryKey: ['users'] }),
  });

  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 dark:border-slate-800">
          <tr>{['Name', 'E-mail', 'Role'].map((h) => <th key={h} scope="col" className="px-5 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="px-5 py-3">{user.name}</td>
              <td className="px-5 py-3">{user.email}</td>
              <td className="px-5 py-3">
                <select className="input max-w-40" aria-label={`Role of ${user.name}`} value={user.role}
                  disabled={user.id === currentUserId || change.isPending}
                  onChange={(e) => change.mutate({ id: user.id, role: e.target.value as Role })}>
                  {ROLES.map((r) => <option key={r} value={r}>{label(r)}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
