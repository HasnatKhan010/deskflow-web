import type { NextRequest } from 'next/server';
import { jsonError } from '@/lib/auth-route';
import { serverFetch } from '@/lib/server-api';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // EventSource reconnects automatically when the function ends

/** Pipes the API's Server-Sent Events stream to the browser, adding the token on the server. */
export async function GET(request: NextRequest) {
  const upstream = await serverFetch('/events', { signal: request.signal }).catch(() => null);
  if (!upstream?.ok || !upstream.body) {
    return jsonError(upstream?.status ?? 502, 'EVENTS_UNAVAILABLE', 'Live updates are unavailable');
  }
  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
