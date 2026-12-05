'use client';

import { canChangeStatus } from '@/lib/permissions';
import { useChangeStatus } from '@/lib/queries';
import { label, STATUSES, type Role, type Status } from '@/lib/types';
import { Alert, Field } from './Field';
import { useToast } from './Toast';

export function StatusControl({ ticketId, status, role }: { ticketId: number; status: Status; role: Role }) {
  const change = useChangeStatus(ticketId);
  const toast = useToast();
  if (!canChangeStatus(role)) return null;

  return (
    <div className="max-w-xs space-y-2">
      <Field as="select" label="Change status" value={status} disabled={change.isPending}
        onChange={(e) => change.mutate(e.target.value as Status, { onSuccess: () => toast('Status updated') })}>
        {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
      </Field>
      {change.isPending && <p className="muted" role="status">Saving…</p>}
      {change.error && <Alert>{change.error.message}. The previous status was restored.</Alert>}
    </div>
  );
}
