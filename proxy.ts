import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/auth';

const PUBLIC_PATHS = ['/login', '/register'];

const CRAWLER_AND_ASSET_PATHS = new Set([
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.webmanifest',
  '/sw.js',
  '/opengraph-image',
  '/twitter-image',
  '/llms.txt',
  '/llms-full.txt',
]);

const STATIC_EXT_RE = /\.(?:jpg|jpeg|png|gif|webp|avif|svg|ico|woff2?|ttf|css|js|txt|xml|webmanifest)$/i;

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  return response;
}

function withNoStore(response: NextResponse): NextResponse {
  withSecurityHeaders(response);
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
    CRAWLER_AND_ASSET_PATHS.has(pathname) ||
    STATIC_EXT_RE.test(pathname)
  ) {
    return withSecurityHeaders(NextResponse.next());
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isPublicPath =
    pathname === '/' || PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!session) {
    if (isPublicPath) {
      return withSecurityHeaders(NextResponse.next());
    }
    return withNoStore(NextResponse.redirect(new URL('/login', request.url)));
  }

  if (pathname === '/' || pathname.startsWith('/register')) {
    return withSecurityHeaders(NextResponse.next());
  }

  if (pathname.startsWith('/login')) {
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
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|twitter-image|llms.txt|llms-full.txt).*)',
  ],
};
