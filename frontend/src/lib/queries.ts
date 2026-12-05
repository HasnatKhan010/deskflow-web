'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clientFetch } from './client-api';
import type { Page, Status, Ticket, TicketDetail, TicketFilters } from './types';

export const ticketKeys = {
  all: ['tickets'] as const,
  list: (filters: TicketFilters) => ['tickets', filters] as const,
  detail: (id: number) => ['ticket', id] as const,
};

export function ticketQueryString(filters: TicketFilters) {
  const params = new URLSearchParams({ page: String(filters.page), limit: '5' });
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.search.trim()) params.set('search', filters.search.trim());
  return params.toString();
}

export function useTickets(filters: TicketFilters) {
  return useQuery({
    queryKey: ticketKeys.list(filters),
    queryFn: () => clientFetch<Page<Ticket>>(`/api/bff/tickets?${ticketQueryString(filters)}`),
    placeholderData: keepPreviousData,
  });
}

export function useTicket(initial: TicketDetail) {
  return useQuery({
    queryKey: ticketKeys.detail(initial.id),
    queryFn: async () => (await clientFetch<{ data: TicketDetail }>(`/api/bff/tickets/${initial.id}`)).data,
    initialData: initial,
  });
}

/** Optimistic status change: show the new status at once, roll back if the API rejects it. */
export function useChangeStatus(id: number) {
  const client = useQueryClient();
  const key = ticketKeys.detail(id);
  return useMutation({
    mutationFn: (status: Status) =>
      clientFetch<{ data: Ticket }>(`/api/bff/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onMutate: async (status) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<TicketDetail>(key);
      if (previous) client.setQueryData<TicketDetail>(key, { ...previous, status });
      return { previous };
    },
    onError: (_error, _status, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}

export function useAddComment(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      clientFetch(`/api/bff/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ticketKeys.detail(id) }),
  });
}
