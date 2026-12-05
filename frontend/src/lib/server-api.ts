import 'server-only';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { apiUrl } from './config';
import { ACCESS_COOKIE } from './cookies';
import type { SessionUser } from './types';

/** Calls the API from the server with the token taken from the httpOnly cookie. */
export async function serverFetch(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return fetch(apiUrl(path), {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init.headers,
    },
  });
}

export async function serverGet<T>(path: string): Promise<T> {
  const response = await serverFetch(path);
  if (response.status === 401) redirect('/login');
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`API request failed with status ${response.status}`);
  return response.json() as Promise<T>;
}

/** Server-side session check: the API verifies the signature and returns the current role. */
export const requireSession = cache(async () => (await serverGet<{ data: SessionUser }>('/auth/me')).data);
