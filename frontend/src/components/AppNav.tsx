'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navLinks } from '@/lib/permissions';
import type { SessionUser } from '@/lib/types';
import { ThemeToggle } from './ThemeToggle';

export function AppNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 text-sm">
        <Link href="/dashboard" className="text-lg font-bold text-indigo-600 dark:text-indigo-400">DeskFlow</Link>
        {navLinks(user.role).map((link) => (
          <Link key={link.href} href={link.href} aria-current={pathname.startsWith(link.href) ? 'page' : undefined}
            className="rounded-md px-2 py-1 hover:bg-slate-100 aria-[current=page]:bg-indigo-100 aria-[current=page]:font-semibold dark:hover:bg-slate-800 dark:aria-[current=page]:bg-indigo-950">
            {link.label}
          </Link>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <span className="muted"><strong>{user.name}</strong> · {user.company} · {user.role}</span>
          <ThemeToggle />
          <button type="button" onClick={logout} className="btn-secondary">Log out</button>
        </div>
      </nav>
    </header>
  );
}
