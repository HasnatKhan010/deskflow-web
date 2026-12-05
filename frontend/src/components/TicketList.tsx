import Link from 'next/link';
import { formatDate, type Ticket } from '@/lib/types';
import { Badge } from './Badge';

export function TicketList({ tickets }: { tickets: Ticket[] }) {
  if (tickets.length === 0) return <p className="muted card">No tickets found.</p>;
  return (
    <ul className="card divide-y divide-slate-200 p-0 dark:divide-slate-800">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link href={`/tickets/${ticket.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">#{ticket.id} {ticket.title}</span>
              <span className="muted text-xs">{ticket.createdByName} · {formatDate(ticket.createdAt)}</span>
            </span>
            <Badge value={ticket.priority} />
            <Badge value={ticket.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
