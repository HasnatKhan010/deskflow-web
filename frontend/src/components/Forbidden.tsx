import Link from 'next/link';

export function Forbidden() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-6xl font-bold text-red-600 dark:text-red-400">403</p>
      <h1 className="mt-4 text-2xl font-semibold">Access denied</h1>
      <p className="muted mt-2">Only administrators can open this page.</p>
      <Link href="/dashboard" className="btn mt-6">Back to dashboard</Link>
    </main>
  );
}
