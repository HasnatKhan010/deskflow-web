import type { Metadata } from 'next';
import { TicketsBoard } from '@/components/TicketsBoard';

export const metadata: Metadata = { title: 'Tickets' };

/** Server component shell; the list itself is fetched in the browser with TanStack Query. */
export default function TicketsPage() {
  return <TicketsBoard />;
}
