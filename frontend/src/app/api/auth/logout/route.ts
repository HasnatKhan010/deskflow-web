import { NextResponse, type NextRequest } from 'next/server';
import { isSameOrigin, jsonError } from '@/lib/auth-route';
import { apiUrl } from '@/lib/config';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/cookies';

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError(403, 'BAD_ORIGIN', 'Cross-site request blocked');
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await fetch(apiUrl('/auth/logout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);
  }
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}
