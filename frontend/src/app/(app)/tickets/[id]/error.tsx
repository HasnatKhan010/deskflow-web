'use client'; // error boundaries must be client components

export default function TicketError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="card text-center">
      <h1 className="text-xl font-semibold">Could not load this ticket</h1>
      <p className="muted mt-2">The server did not answer correctly.</p>
      <button type="button" className="btn mt-4" onClick={reset}>Try again</button>
    </div>
  );
}
