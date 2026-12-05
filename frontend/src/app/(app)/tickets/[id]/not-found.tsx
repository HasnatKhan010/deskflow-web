import Link from 'next/link';

export default function TicketNotFound() {
  return (
    <div className="card text-center">
      <p className="text-5xl font-bold text-indigo-600 dark:text-indigo-400">404</p>
      <h1 className="mt-3 text-xl font-semibold">Ticket not found</h1>
      <p className="muted mt-2">It does not exist or you are not allowed to see it.</p>
      <Link href="/tickets" className="btn mt-4">Back to tickets</Link>
    </div>
  );
}
