'use server';

import { revalidatePath } from 'next/cache';
import { fieldErrors, ticketSchema, type FieldErrors } from '@/lib/schemas';
import { requireSession, serverFetch } from '@/lib/server-api';

export interface CreateTicketState {
  ok: boolean;
  ticketId?: number;
  errors?: FieldErrors;
  message?: string;
  values?: Record<string, string>;
}

/** Server Action: validates again on the server (client checks can be bypassed). */
export async function createTicket(_previous: CreateTicketState, formData: FormData): Promise<CreateTicketState> {
  const values = {
    title: String(formData.get('title') ?? ''),
    description: String(formData.get('description') ?? ''),
    priority: String(formData.get('priority') ?? 'medium'),
  };
  const parsed = ticketSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };

  await requireSession();
  const response = await serverFetch('/tickets', { method: 'POST', body: JSON.stringify(parsed.data) });
  const body = await response.json();
  if (!response.ok) return { ok: false, message: body.error.message, values };

  revalidatePath('/dashboard');
  return { ok: true, ticketId: body.data.id };
}
