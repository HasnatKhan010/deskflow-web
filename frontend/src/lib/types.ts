export type Role = 'admin' | 'agent' | 'customer';
export const ROLES: Role[] = ['admin', 'agent', 'customer'];

export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface SessionUser { id: number; name: string; email: string; role: Role; tenantId: number; company: string }
export interface Ticket {
  id: number; title: string; description: string; status: Status; priority: Priority;
  createdBy: number; createdByName: string; createdAt: string; updatedAt: string;
}
export interface Comment { id: number; body: string; createdAt: string; authorName: string; authorRole: Role }
export type TicketDetail = Ticket & { comments: Comment[] };
export interface Page<T> { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } }
export type Stats = Record<Status, number> & { total: number };
export interface ManagedUser { id: number; name: string; email: string; role: Role }
export interface Plan { id: string; name: string; priceMonthly: number; description: string; features: string[] }
export interface TicketFilters { status: string; priority: string; search: string; page: number }

export const label = (value: string) =>
  value.replace('_', ' ').replace(/^\w/, (c) => c.toUpperCase());

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' })
    .format(new Date(iso));
