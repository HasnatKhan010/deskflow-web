import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { AppNav } from '@/components/AppNav';
import { StatusControl } from '@/components/StatusControl';
import type { Role } from '@/lib/types';

jest.mock('next/navigation', () => ({ usePathname: () => '/dashboard' }));

const user = (role: Role) => ({ id: 1, name: 'Test User', email: 't@acme.test', role, tenantId: 1, company: 'Acme' });

describe('role-based rendering', () => {
  it('shows the Users menu to admins only', () => {
    const { unmount } = render(<AppNav user={user('admin')} />);
    expect(screen.getByRole('link', { name: 'Users' })).toBeInTheDocument();
    unmount();
    render(<AppNav user={user('customer')} />);
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My tickets' })).toBeInTheDocument();
  });

  it.each([['agent', true], ['admin', true], ['customer', false]] as const)('status control for %s: %s', (role, visible) => {
    render(<QueryClientProvider client={new QueryClient()}><StatusControl ticketId={1} status="open" role={role} /></QueryClientProvider>);
    expect(screen.queryByLabelText('Change status') !== null).toBe(visible);
  });
});
