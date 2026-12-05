import { NextResponse, type NextRequest } from 'next/server';
import { apiUrl } from '@/lib/config';
import { ACCESS_COOKIE, authCookies, REFRESH_COOKIE, type Tokens } from '@/lib/cookies';
import { isFresh, readToken } from '@/lib/jwt';

/** 1) refreshes an expiring access token, 2) protects private routes, 3) answers 403 for non-admins. */
export async function middleware(request: NextRequest) {
  const isApi = request.nextUrl.pathname.startsWith('/api/');
  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let renewed: Tokens | null = null;

  if (!isFresh(access) && refresh) {
    const response = await fetch(apiUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
      cache: 'no-store',
    }).catch(() => null);
    if (response?.ok) {
      renewed = (await response.json()).data as Tokens;
      access = renewed.accessToken;
    }
  }

  if (!isFresh(access, 0)) {
    const response = isApi
      ? NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in again' } }, { status: 401 })
      : NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(request.nextUrl.pathname)}`, request.url));
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  // Pass the new tokens to the page being rendered now, and store them in the browser.
  if (renewed) for (const { name, value } of authCookies(renewed)) request.cookies.set(name, value);
  const init = { request: { headers: new Headers(request.headers) } };

  const forbidden = request.nextUrl.pathname.startsWith('/admin') && readToken(access)?.role !== 'admin';
  const response = forbidden
    ? NextResponse.rewrite(new URL('/forbidden', request.url), { ...init, status: 403 })
    : NextResponse.next(init);

  if (renewed) for (const cookie of authCookies(renewed)) response.cookies.set(cookie);
  return response;
}

export const config = {
  matcher: ['/dashboard/:path*', '/tickets/:path*', '/admin/:path*', '/api/bff/:path*', '/api/events'],
};
