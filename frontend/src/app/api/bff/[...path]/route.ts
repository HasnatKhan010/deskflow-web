import { NextResponse, type NextRequest } from 'next/server';
import { isSameOrigin, jsonError } from '@/lib/auth-route';
import { serverFetch } from '@/lib/server-api';

/** Backend-for-frontend: only these API paths can be reached from the browser. */
const ALLOWED = /^(stats|tickets(\/\d+(\/comments)?)?|users(\/\d+\/role)?)$/;

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const path = (await context.params).path.join('/');
  if (!ALLOWED.test(path)) return jsonError(404, 'NOT_FOUND', 'Route not found');
  const reading = request.method === 'GET';
  if (!reading && !isSameOrigin(request)) return jsonError(403, 'BAD_ORIGIN', 'Cross-site request blocked');
  const upstream = await serverFetch(`/${path}${request.nextUrl.search}`, {
    method: request.method,
    body: reading ? undefined : await request.text(),
  }).catch(() => null);
  if (!upstream) return jsonError(502, 'API_UNAVAILABLE', 'The API is not reachable');
  return new NextResponse(upstream.status === 204 ? null : await upstream.text(), {
    status: upstream.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export { proxy as GET, proxy as POST, proxy as PATCH };
