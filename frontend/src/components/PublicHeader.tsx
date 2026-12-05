import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

export function PublicHeader() {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-indigo-600 dark:text-indigo-400">DeskFlow</Link>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
          <Link href="/pricing">Pricing</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/register" className="btn">Register company</Link>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
