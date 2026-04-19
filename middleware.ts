import { NextRequest, NextResponse } from 'next/server';

// In-memory rate limit store (resets on cold start — acceptable for MVP anonymous limiting)
// Key: IP, Value: { count, windowStart }
const store = new Map<string, { count: number; windowStart: number }>();
const WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_REQUESTS = 5;

export function middleware(req: NextRequest) {
  if (!req.nextUrl.pathname.startsWith('/api/analyze')) {
    return NextResponse.next();
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown';

  const now = Date.now();
  const existing = store.get(ip);

  if (!existing || now - existing.windowStart > WINDOW_MS) {
    store.set(ip, { count: 1, windowStart: now });
    return NextResponse.next();
  }

  if (existing.count >= MAX_REQUESTS) {
    return Response.json(
      { error: `Rate limit reached. You can run ${MAX_REQUESTS} analyses per day. Try again tomorrow.` },
      { status: 429 }
    );
  }

  existing.count++;
  return NextResponse.next();
}

export const config = {
  matcher: '/api/analyze',
};
