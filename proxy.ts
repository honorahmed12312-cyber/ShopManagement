import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';

const PUBLIC_PATHS = ['/login', '/register'];

function withNoStore(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!session) {
    if (isPublicPath) {
      return withNoStore(NextResponse.next());
    }
    return withNoStore(NextResponse.redirect(new URL('/login', request.url)));
  }

  if (pathname === '/' || isPublicPath) {
    const dest = session.role === 'SUPER_ADMIN' ? '/admin' : '/shop';
    return withNoStore(NextResponse.redirect(new URL(dest, request.url)));
  }

  if (pathname.startsWith('/admin') && session.role !== 'SUPER_ADMIN') {
    return withNoStore(NextResponse.redirect(new URL('/shop', request.url)));
  }

  if (pathname.startsWith('/shop') && session.role === 'SUPER_ADMIN') {
    const tenantId =
      request.nextUrl.searchParams.get('tenantId') ||
      request.nextUrl.searchParams.get('supportShopId');
    if (!tenantId) {
      return withNoStore(NextResponse.redirect(new URL('/admin', request.url)));
    }
  }

  return withNoStore(NextResponse.next());
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
