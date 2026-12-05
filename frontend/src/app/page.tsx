import Link from 'next/link';
import { PublicHeader } from '@/components/PublicHeader';

export const dynamic = 'force-static'; // SSG: the HTML is generated once at build time

const FEATURES = [
  ['Multi-tenant', 'Every company sees only its own users and tickets.'],
  ['Role based', 'Admins, agents and customers get the tools they need.'],
  ['Live updates', 'Ticket changes appear instantly, without refreshing.'],
];

export default function LandingPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-4 py-16">
        <section className="text-center">
          <h1 className="text-4xl font-bold sm:text-5xl">Support tickets that keep everyone in sync</h1>
          <p className="muted mx-auto mt-4 max-w-xl text-base">DeskFlow is a support desk for teams: raise a ticket, follow its progress and resolve it together.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/register" className="btn">Get started</Link>
            <Link href="/pricing" className="btn-secondary">View pricing</Link>
          </div>
        </section>
        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {FEATURES.map(([title, text]) => (
            <article key={title} className="card">
              <h2 className="font-semibold">{title}</h2>
              <p className="muted mt-2">{text}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
