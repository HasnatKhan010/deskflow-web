import { render, screen } from '@testing-library/react';
import { Badge } from '@/components/Badge';
import { TicketList } from '@/components/TicketList';
import type { Ticket } from '@/lib/types';

const ticket: Ticket = {
  id: 7, title: 'Printer is broken', description: 'It does not print.', status: 'in_progress', priority: 'high',
  createdBy: 3, createdByName: 'Sara Customer', createdAt: '2026-01-05T10:00:00Z', updatedAt: '2026-01-05T10:00:00Z',
};

describe('components', () => {
  it('Badge shows a human readable status', () => {
    render(<Badge value="in_progress" />);
    expect(screen.getByText('In progress')).toBeInTheDocument();
  });

  it('TicketList links every ticket to its detail page', () => {
    render(<TicketList tickets={[ticket]} />);
    expect(screen.getByRole('link', { name: /#7 Printer is broken/ })).toHaveAttribute('href', '/tickets/7');
  });

  it('TicketList shows an empty state', () => {
    render(<TicketList tickets={[]} />);
    expect(screen.getByText('No tickets found.')).toBeInTheDocument();
  });
});
