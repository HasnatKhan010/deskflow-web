import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/AuthForm';
import { PublicHeader } from '@/components/PublicHeader';

export const metadata: Metadata = { title: 'Register company' };

export default function RegisterPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <h1 className="mb-6 text-2xl font-bold">Register your company</h1>
        <AuthForm mode="register" />
        <p className="muted mt-4">Already registered? <Link href="/login" className="underline">Sign in</Link></p>
      </main>
    </>
  );
}
