'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { createTicket } from '@/app/(app)/tickets/actions';
import { ticketKeys, useTickets } from '@/lib/queries';
import { label, PRIORITIES, STATUSES, type TicketFilters } from '@/lib/types';
import { Alert, Field } from './Field';
import { NewTicketForm } from './NewTicketForm';
import { Skeleton } from './Skeleton';
import { TicketList } from './TicketList';
import { useToast } from './Toast';

export function TicketsBoard() {
  const [filters, setFilters] = useState<TicketFilters>({ status: '', priority: '', search: '', page: 1 });
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const client = useQueryClient();
  const toast = useToast();
  const { data, error, isPending } = useTickets(filters);

  useEffect(() => { // debounce typing so that we do not send a request per key
    const timer = setTimeout(() => setFilters((f) => (f.search === search ? f : { ...f, search, page: 1 })), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const update = (patch: Partial<TicketFilters>) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  function created(id: number) {
    setShowForm(false);
    toast(`Ticket #${id} created`);
    void client.invalidateQueries({ queryKey: ticketKeys.all });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tickets</h1>
        <button type="button" className="btn" aria-expanded={showForm} onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Close' : '+ New ticket'}
        </button>
      </div>
      {showForm && <NewTicketForm action={createTicket} onCreated={created} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Search" type="search" value={search} placeholder="Title or description" onChange={(e) => setSearch(e.target.value)} />
        <Field as="select" label="Status filter" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </Field>
        <Field as="select" label="Priority filter" value={filters.priority} onChange={(e) => update({ priority: e.target.value })}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
        </Field>
      </div>
      {error && <Alert>{error.message}</Alert>}
      {isPending ? <Skeleton rows={5} /> : data && (
        <>
          <TicketList tickets={data.data} />
          <nav aria-label="Pagination" className="flex items-center justify-between">
            <button type="button" className="btn-secondary" disabled={filters.page <= 1} onClick={() => update({ page: filters.page - 1 })}>← Previous</button>
            <span className="muted">Page {data.meta.page} of {data.meta.totalPages} · {data.meta.total} tickets</span>
            <button type="button" className="btn-secondary" disabled={filters.page >= data.meta.totalPages} onClick={() => update({ page: filters.page + 1 })}>Next →</button>
          </nav>
        </>
      )}
    </div>
  );
}
