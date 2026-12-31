import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSession,
} from '@/lib/adminSession';

const NOINDEX_HEADER = 'noindex, nofollow, noarchive';

function isStaticOrInternalAsset(pathname: string): boolean {
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/produtos/') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) {
    return true;
  }
  return /\.(png|jpg|jpeg|webp|gif|svg|ico|css|js|woff|woff2|ttf|map)$/i.test(
    pathname
  );
}

function withNoIndex(res: NextResponse): NextResponse {
  res.headers.set('X-Robots-Tag', NOINDEX_HEADER);
  return res;
}

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase() ?? '';
  const storeHost = process.env.NEXT_PUBLIC_STORE_HOST?.trim().toLowerCase() ?? '';
  const adminHost =
    (process.env.ADMIN_HOST || process.env.NEXT_PUBLIC_ADMIN_HOST)
      ?.trim()
      .toLowerCase() ?? '';
  const hasSeparateHosts = Boolean(storeHost && adminHost);

  const { pathname } = request.nextUrl;
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminLogin = pathname === '/admin/login';
  const isAdminApi = pathname.startsWith('/api/admin/');
  const isAdminAuthApi =
    pathname === '/api/admin/login' || pathname === '/api/admin/logout';

  // Modo produção com subdomínios separados
  if (hasSeparateHosts) {
    // 1. Subdomínio da Vitrine Pública: /admin e /api/admin retornam 404 real
    if (host === storeHost) {
      if (isAdminApi) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      if (isAdminPage) {
        const notFoundUrl = new URL('/not-found', request.url);
        return NextResponse.rewrite(notFoundUrl, { status: 404 });
      }
      return NextResponse.next();
    }

    // 2. Subdomínio Privado do Admin
    if (host === adminHost) {
      if (isStaticOrInternalAsset(pathname)) {
        return withNoIndex(NextResponse.next());
      }

      if (pathname === '/' || (!isAdminPage && !isAdminApi)) {
        return withNoIndex(NextResponse.redirect(new URL('/admin', request.url)));
      }

      if (isAdminApi) {
        if (isAdminAuthApi) {
          return withNoIndex(NextResponse.next());
        }
        const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
        const session = await verifyAdminSession(token);
        if (!session) {
          return withNoIndex(
            NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
          );
        }
        return withNoIndex(NextResponse.next());
      }

      if (isAdminPage && !isAdminLogin) {
        const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
        const session = await verifyAdminSession(token);
        if (!session) {
          return withNoIndex(
            NextResponse.redirect(new URL('/admin/login', request.url))
          );
        }
      }

      return withNoIndex(NextResponse.next());
    }
  }

  // Modo local / preview (sem NEXT_PUBLIC_STORE_HOST + ADMIN_HOST)
  if (isAdminApi) {
    if (isAdminAuthApi) {
      return withNoIndex(NextResponse.next());
    }
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const session = await verifyAdminSession(token);
    if (!session) {
      return withNoIndex(
        NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
      );
    }
    return withNoIndex(NextResponse.next());
  }

  if (isAdminPage) {
    if (!isAdminLogin) {
      const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
      const session = await verifyAdminSession(token);
      if (!session) {
        return withNoIndex(
          NextResponse.redirect(new URL('/admin/login', request.url))
        );
      }
    }
    return withNoIndex(NextResponse.next());
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
