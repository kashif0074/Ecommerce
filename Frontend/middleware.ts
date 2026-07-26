import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/jwt';

// Force middleware to use Node.js runtime instead of Edge Runtime
export const runtime = 'nodejs';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  // Always log middleware execution
  console.log('🔒 Middleware executing for:', pathname);
  console.log('🍪 Token from cookie:', token ? 'EXISTS' : 'MISSING');

  // Public routes that don't require authentication
  const publicRoutes = ['/', '/login', '/signup', '/about', '/contact'];
  const isPublicRoute = publicRoutes.includes(pathname);

  // API routes that don't require authentication
  const publicApiRoutes = ['/api/auth/login', '/api/auth/signup', '/api/auth/logout'];
  const isPublicApiRoute = publicApiRoutes.some(route => pathname.startsWith(route));

  // If it's a public route or public API route, allow access
  if (isPublicRoute || isPublicApiRoute) {
    console.log('✅ Public route, allowing access');
    return NextResponse.next();
  }

  // For protected routes, verify token
  if (!token) {
    console.log('❌ No token found, redirecting to login');
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Debug token verification
  console.log('🔍 Verifying token:', token.substring(0, 20) + '...');
  
  // Verify token validity
  const payload = verifyToken(token);
  if (!payload) {
    console.log('❌ Token verification failed');
    console.log('🔑 JWT_SECRET exists:', !!process.env.JWT_SECRET);
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  console.log('✅ Token valid, user:', payload.email);

  // Dashboard: main page and Users require admin; Trends and Settings allow all authenticated users
  if (pathname.startsWith('/dashboard')) {
    const isTrendsOrSettings =
      pathname === '/dashboard/trends' ||
      pathname.startsWith('/dashboard/trends/') ||
      pathname === '/dashboard/settings';

    if (!isTrendsOrSettings && payload.role !== 'admin') {
      console.log('❌ Non-admin trying to access admin-only dashboard route, redirecting');
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Forbidden: Admin access required' },
          { status: 403 }
        );
      }
      // Redirect to Trends (allowed) instead of home
      return NextResponse.redirect(new URL('/dashboard/trends', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
