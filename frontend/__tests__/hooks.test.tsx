import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ticketKeys, useChangeStatus, useTickets } from '@/lib/queries';

const fetchMock = jest.fn();
beforeEach(() => { fetchMock.mockReset(); global.fetch = fetchMock; });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}

describe('data hooks with a mocked API', () => {
  it('useTickets sends the filters and returns the page', async () => {
    const page = { data: [{ id: 1, title: 'A' }], meta: { page: 1, limit: 5, total: 1, totalPages: 1 } };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => page });
    const { wrapper } = setup();
    const { result } = renderHook(() => useTickets({ status: 'open', priority: '', search: 'print', page: 1 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(page);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/bff/tickets?page=1&limit=5&status=open&search=print');
  });

  it('useChangeStatus updates optimistically and rolls back on 409', async () => {
    let reject!: () => void;
    fetchMock.mockReturnValue(new Promise((resolve) => {
      reject = () => resolve({ ok: false, status: 409, json: async () => ({ error: { code: 'INVALID_TRANSITION', message: 'Cannot change status' } }) });
    }));
    const { client, wrapper } = setup();
    client.setQueryData(ticketKeys.detail(1), { id: 1, status: 'open' });
    const { result } = renderHook(() => useChangeStatus(1), { wrapper });

    act(() => result.current.mutate('closed'));
    await waitFor(() => expect(client.getQueryData(ticketKeys.detail(1))).toMatchObject({ status: 'closed' }));
    act(() => reject());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData(ticketKeys.detail(1))).toMatchObject({ status: 'open' });
  });
});
