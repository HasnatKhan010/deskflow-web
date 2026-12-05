'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ticketKeys } from '@/lib/queries';
import { useToast } from './Toast';

const MESSAGES: Record<string, string> = {
  'ticket.created': 'New ticket', 'ticket.updated': 'Ticket updated', 'ticket.commented': 'New comment on ticket',
};

/** Listens to Server-Sent Events and refreshes the affected data without reloading the page. */
export function LiveUpdates({ userId }: { userId: number }) {
  const client = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  const [connected, setConnected] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => { path.current = pathname; }, [pathname]);

  useEffect(() => {
    const source = new EventSource('/api/events');
    source.addEventListener('ready', () => {
      setConnected(true);
      // Catch up on anything that happened while we were disconnected.
      void client.invalidateQueries();
    });
    source.addEventListener('ticket', (message) => {
      const event = JSON.parse((message as MessageEvent<string>).data);
      void client.invalidateQueries({ queryKey: ticketKeys.all });
      void client.invalidateQueries({ queryKey: ticketKeys.detail(event.ticketId) });
      if (path.current === '/dashboard') router.refresh(); // re-run the server component
      if (event.actorId !== userId) toast(`${MESSAGES[event.type]} #${event.ticketId}`, 'info');
    });
    source.onerror = () => {
      setConnected(false);
      // A closed stream (e.g. expired token) is not retried by the browser: ask again through middleware.
      if (source.readyState === EventSource.CLOSED) setTimeout(() => setRetry((n) => n + 1), 3000);
    };
    return () => source.close();
  }, [client, toast, router, userId, retry]);

  return (
    <p data-testid="live-status" className="muted fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs shadow dark:bg-slate-900">
      <span aria-hidden className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
      {connected ? 'Live' : 'Connecting…'}
    </p>
  );
}
