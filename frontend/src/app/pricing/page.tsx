import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicHeader } from '@/components/PublicHeader';
import { apiUrl } from '@/lib/config';
import { formatDate, type Plan } from '@/lib/types';

export const metadata: Metadata = { title: 'Pricing' };
export const revalidate = 120; // ISR: rebuilt in the background at most every 120 seconds

async function getPlans(): Promise<Plan[] | null> {
  try {
    const response = await fetch(apiUrl('/plans'), { next: { revalidate: 120 } });
    if (!response.ok) throw new Error(`Plans request failed: ${response.status}`);
    return (await response.json()).data;
  } catch (error) {
    // At build time (e.g. in CI) the API may be offline. Afterwards, throwing keeps the last good page.
    if (process.env.NEXT_PHASE === 'phase-production-build') return null;
    throw error;
  }
}

export default async function PricingPage() {
  const plans = await getPlans();
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-center text-3xl font-bold">Pricing</h1>
        {!plans && <p role="status" className="muted mt-6 text-center">Plans are loading. Please check back in two minutes.</p>}
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {plans?.map((plan) => (
            <article key={plan.id} className="card flex flex-col">
              <h2 className="text-xl font-semibold">{plan.name}</h2>
              <p className="muted mt-1">{plan.description}</p>
              <p className="mt-4 text-4xl font-bold">${plan.priceMonthly}<span className="muted"> / month</span></p>
              <ul className="my-5 space-y-2 text-sm">
                {plan.features.map((feature) => <li key={feature}>✓ {feature}</li>)}
              </ul>
              <Link href="/register" className="btn mt-auto">Choose {plan.name}</Link>
            </article>
          ))}
        </div>
        <p className="muted mt-8 text-center">Page generated {formatDate(new Date().toISOString())} · revalidates every 120 s</p>
      </main>
    </>
  );
}
