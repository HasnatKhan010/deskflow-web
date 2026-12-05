import type { NextRequest } from 'next/server';
import { startSession } from '@/lib/auth-route';

export const POST = (request: NextRequest) => startSession(request, '/auth/register');
