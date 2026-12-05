import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { PublicHeader } from '@/components/PublicHeader';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <h1 className="mb-6 text-2xl font-bold">Sign in</h1>
        <AuthForm mode="login" />
        <p className="muted mt-4">New here? <Link href="/register" className="underline">Register your company</Link></p>
        <p className="muted mt-2">Demo: customer@acme.test, agent@acme.test, admin@acme.test — password <code>Password123!</code></p>
      </main>
    </>
  );
}
