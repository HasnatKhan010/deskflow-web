import type { ReactNode } from 'react';
import { AppNav } from '@/components/AppNav';
import { Providers } from '@/components/Providers';
import { requireSession } from '@/lib/server-api';

/** Shared application shell for all signed-in pages. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireSession();
  return (
    <Providers userId={user.id}>
      <AppNav user={user} />
      <main className="mx-auto max-w-5xl px-4 py-8 pb-20">{children}</main>
    </Providers>
  );
}
