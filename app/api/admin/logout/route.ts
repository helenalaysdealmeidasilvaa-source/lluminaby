import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/adminSession';

export async function POST(request: Request) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? '';
  const isLocalhost =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local');
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://');

  const response = NextResponse.json(
    { ok: true },
    {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    }
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps || (process.env.NODE_ENV === 'production' && !isLocalhost),
    path: '/',
    maxAge: 0,
  });

  return response;
}
