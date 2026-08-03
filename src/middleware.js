import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'civiceye-secret');

const protectedRoutes = ['/feed', '/report', '/history', '/admin', '/officer'];
const authRoutes = ['/login', '/signup'];

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get('session')?.value;

  let user = null;

  // Verify session token
  if (sessionToken) {
    try {
      const { payload } = await jwtVerify(sessionToken, secret);
      user = payload;
    } catch {
      // Invalid/expired token — clear it
      const response = NextResponse.redirect(new URL('/', request.url));
      response.cookies.delete('session');
      return response;
    }
  }

  // Protected routes — must be logged in
  if (protectedRoutes.some(route => pathname.startsWith(route))) {
    if (!user) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // Auth routes — redirect to dashboard if already logged in
  if (authRoutes.some(route => pathname.startsWith(route))) {
    if (user) {
      return NextResponse.redirect(new URL('/feed', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/feed/:path*',
    '/report/:path*',
    '/history/:path*',
    '/admin/:path*',
    '/officer/:path*',
    '/login',
    '/signup',
  ],
};
