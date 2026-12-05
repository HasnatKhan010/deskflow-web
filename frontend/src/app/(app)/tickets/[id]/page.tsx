import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TicketView } from '@/components/TicketView';
import { requireSession, serverGet } from '@/lib/server-api';
import type { TicketDetail } from '@/lib/types';

export const metadata: Metadata = { title: 'Ticket' };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const user = await requireSession();
  const { data } = await serverGet<{ data: TicketDetail }>(`/tickets/${id}`); // 404 → notFound()
  return (
    <>
      <Link href="/tickets" className="muted mb-4 inline-block underline">← Back to tickets</Link>
      <TicketView key={data.id} initial={data} role={user.role} />
    </>
  );
}
