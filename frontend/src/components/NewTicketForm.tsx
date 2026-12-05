'use client';

import { useActionState, useEffect } from 'react';
import type { CreateTicketState } from '@/app/(app)/tickets/actions';
import { label, PRIORITIES } from '@/lib/types';
import { Alert, Field } from './Field';

type Action = (state: CreateTicketState, data: FormData) => Promise<CreateTicketState>;

export function NewTicketForm({ action, onCreated }: { action: Action; onCreated: (id: number) => void }) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  useEffect(() => {
    if (state.ok && state.ticketId) onCreated(state.ticketId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per action result
  }, [state]);

  return (
    <form action={formAction} className="card space-y-4" aria-label="New ticket">
      <h2 className="text-lg font-semibold">New ticket</h2>
      {state.message && <Alert>{state.message}</Alert>}
      <Field label="Title" name="title" defaultValue={state.values?.title} error={state.errors?.title} />
      <Field as="textarea" label="Description" name="description" rows={3} defaultValue={state.values?.description} error={state.errors?.description} />
      <Field as="select" label="Priority" name="priority" key={state.values?.priority} defaultValue={state.values?.priority ?? 'medium'} error={state.errors?.priority}>
        {PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}
      </Field>
      <button type="submit" className="btn" disabled={pending}>{pending ? 'Creating…' : 'Create ticket'}</button>
    </form>
  );
}
