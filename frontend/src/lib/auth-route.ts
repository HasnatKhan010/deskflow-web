import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { apiUrl } from './config';
import { authCookies } from './cookies';

/** CSRF defence in addition to SameSite=Lax cookies. */
export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || new URL(origin).host === request.headers.get('host');
}

export const jsonError = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status });

/** Login and register: the tokens go into httpOnly cookies and never reach client JavaScript. */
export async function startSession(request: NextRequest, path: '/auth/login' | '/auth/register') {
  if (!isSameOrigin(request)) return jsonError(403, 'BAD_ORIGIN', 'Cross-site request blocked');
  const upstream = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
    cache: 'no-store',
  }).catch(() => null);
  if (!upstream) return jsonError(502, 'API_UNAVAILABLE', 'The API is not reachable. Please try again.');
  const body = await upstream.json();
  if (!upstream.ok) return NextResponse.json(body, { status: upstream.status });
  const { user, ...tokens } = body.data;
  const response = NextResponse.json({ data: { user } }, { status: upstream.status });
  for (const cookie of authCookies(tokens)) response.cookies.set(cookie);
  return response;
}
