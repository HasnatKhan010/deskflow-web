'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { LiveUpdates } from './LiveUpdates';
import { ToastProvider } from './Toast';

export function Providers({ userId, children }: { userId: number; children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: 1 } } }));
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <LiveUpdates userId={userId} />
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
