'use client';

import { useState, type FormEvent } from 'react';
import { useAddComment, useTicket } from '@/lib/queries';
import { commentSchema } from '@/lib/schemas';
import { formatDate, type Role, type TicketDetail } from '@/lib/types';
import { Badge } from './Badge';
import { Field } from './Field';
import { StatusControl } from './StatusControl';
import { useToast } from './Toast';

export function TicketView({ initial, role }: { initial: TicketDetail; role: Role }) {
  const { data: ticket } = useTicket(initial);
  const addComment = useAddComment(initial.id);
  const toast = useToast();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = commentSchema.safeParse({ body });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError('');
    addComment.mutate(parsed.data.body, {
      onSuccess: () => { setBody(''); toast('Comment added'); },
      onError: (e) => setError(e.message),
    });
  }

  return (
    <div className="space-y-5">
      <article className="card space-y-3">
        <h1 className="text-2xl font-bold">#{ticket.id} {ticket.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span data-testid="ticket-status"><Badge value={ticket.status} /></span>
          <Badge value={ticket.priority} />
          <span className="muted">{ticket.createdByName} · {formatDate(ticket.createdAt)}</span>
        </div>
        <p className="whitespace-pre-wrap">{ticket.description}</p>
        <StatusControl ticketId={ticket.id} status={ticket.status} role={role} />
      </article>
      <section aria-label="Comments" className="space-y-3">
        <h2 className="text-lg font-semibold">Comments ({ticket.comments.length})</h2>
        {ticket.comments.map((c) => (
          <div key={c.id} className="card py-3">
            <p className="muted text-xs">{c.authorName} ({c.authorRole}) · {formatDate(c.createdAt)}</p>
            <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
          </div>
        ))}
        <form onSubmit={submit} noValidate className="card space-y-3">
          <Field as="textarea" label="Add a comment" rows={3} value={body} error={error} onChange={(e) => setBody(e.target.value)} />
          <button type="submit" className="btn" disabled={addComment.isPending}>Post comment</button>
        </form>
      </section>
    </div>
  );
}
