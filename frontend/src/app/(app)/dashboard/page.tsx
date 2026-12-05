import type { Metadata } from 'next';
import Link from 'next/link';
import { TicketList } from '@/components/TicketList';
import { requireSession, serverGet } from '@/lib/server-api';
import { label, STATUSES, type Page, type Stats, type Ticket } from '@/lib/types';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic'; // SSR: rendered for every request with the user's cookie

export default async function DashboardPage() {
  const user = await requireSession();
  const [stats, recent] = await Promise.all([
    serverGet<{ data: Stats }>('/stats'),
    serverGet<Page<Ticket>>('/tickets?limit=5'),
  ]);
  return (
    <>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="muted mt-1">{user.role === 'customer' ? 'Your tickets' : `All tickets of ${user.company}`} · {stats.data.total} in total</p>
      <section aria-label="Ticket statistics" className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATUSES.map((status) => (
          <article key={status} className="card">
            <h2 className="muted">{label(status)}</h2>
            <p data-testid={`stat-${status}`} className="mt-1 text-3xl font-bold">{stats.data[status]}</p>
          </article>
        ))}
      </section>
      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Five most recent tickets</h2>
        <Link href="/tickets" className="text-sm underline">View all</Link>
      </div>
      <TicketList tickets={recent.data} />
    </>
  );
}
