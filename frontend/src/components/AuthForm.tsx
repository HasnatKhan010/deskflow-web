'use client';

import { useState, type FormEvent } from 'react';
import { clientFetch } from '@/lib/client-api';
import { fieldErrors, loginSchema, registerSchema, type FieldErrors } from '@/lib/schemas';
import { Alert, Field } from './Field';

const FIELDS = {
  company: { label: 'Company name', type: 'text', autoComplete: 'organization' },
  name: { label: 'Your name', type: 'text', autoComplete: 'name' },
  email: { label: 'E-mail', type: 'email', autoComplete: 'email' },
  password: { label: 'Password', type: 'password', autoComplete: 'current-password' },
} as const;

const redirectTarget = () => {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && /^\/(?![/\\])/.test(next) ? next : '/dashboard'; // only paths on our own site
};

export function AuthForm({ mode, onSuccess }: { mode: 'login' | 'register'; onSuccess?: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [pending, setPending] = useState(false);
  const names = mode === 'login' ? (['email', 'password'] as const) : (['company', 'name', 'email', 'password'] as const);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError('');
    const schema = mode === 'login' ? loginSchema : registerSchema;
    const result = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!result.success) return setErrors(fieldErrors(result.error));
    setErrors({});
    setPending(true);
    try {
      await clientFetch(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(result.data) });
      if (onSuccess) onSuccess();
      else window.location.assign(redirectTarget());
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Request failed');
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card space-y-4">
      {serverError && <Alert>{serverError}</Alert>}
      {names.map((name) => (
        <Field key={name} name={name} error={errors[name]} {...FIELDS[name]}
          {...(name === 'password' && mode === 'register' && { autoComplete: 'new-password' })} />
      ))}
      <button type="submit" className="btn w-full" disabled={pending}>
        {pending ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create company'}
      </button>
    </form>
  );
}
