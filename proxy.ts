/**
 * proxy.ts
 *
 * Protects all routes under /admin/* using Supabase Auth.
 *
 * Public exceptions (no auth required):
 *   - /admin/login           → the login page itself
 *   - /admin/auth/callback   → OAuth callback route (if you add social sign-in)
 *
 * For every other /admin/* route:
 *   1. Verify the Supabase session is valid.
 *   2. Verify the user's UID exists in public.admin_users (self-select policy).
 *   3. Propagate any refreshed auth cookies to the response.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createMiddlewareClient } from '@/lib/supabase/server';

// Paths inside /admin that do NOT require authentication
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/auth/callback'];

/**
 * Validates that a redirect destination is a safe local path.
 * Rejects: empty, external origins, protocol-relative (//), backslash paths.
 */
function safeLocalPath(dest: string | null): string {
  if (!dest) return '/admin';
  // Must start with exactly one /  and not a second / or backslash
  if (!dest.startsWith('/')) return '/admin';
  if (dest.startsWith('//')) return '/admin';
  if (dest.startsWith('/\\')) return '/admin';
  // Reject anything that contains a protocol-like string after normalisation
  const normalized = dest.replace(/\/+/g, '/');
  if (/^\/[a-zA-Z][a-zA-Z\d+\-.]*:/.test(normalized)) return '/admin';
  return normalized;
}

function preserveSupabaseCookies(source: NextResponse, target: NextResponse) {
  for (const cookie of source.cookies.getAll()) {
    target.cookies.set(cookie);
  }

  // Preserve cache directives that may be added by the auth client when it
  // refreshes or clears a session.
  for (const header of ['cache-control', 'expires', 'pragma']) {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  }

  return target;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // -----------------------------------------------------------------------
  // Allow the login page and auth callback without authentication
  // -----------------------------------------------------------------------
  if (PUBLIC_ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.next();
  }

  // -----------------------------------------------------------------------
  // Create the middleware Supabase client (propagates refreshed cookies)
  // -----------------------------------------------------------------------
  const { supabase, getResponse } = createMiddlewareClient(req);

  // -----------------------------------------------------------------------
  // 1️⃣  Verify the session using getUser() – does NOT trust the JWT
  //     payload alone; validates the token with the Supabase Auth server.
  // -----------------------------------------------------------------------
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const supabaseResponse = getResponse();

  if (userError || !user) {
    // No valid session → redirect to login, preserving a safe local path
    const loginUrl = new URL('/admin/login', req.url);
    loginUrl.searchParams.set('redirect_to', safeLocalPath(pathname));
    return preserveSupabaseCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  // -----------------------------------------------------------------------
  // 2️⃣  Verify admin membership (uses the self-select policy on admin_users)
  //     We do NOT trust any user-supplied metadata (e.g. user.user_metadata).
  // -----------------------------------------------------------------------
  const { data: admin, error: adminErr } = await supabase
    .from('admin_users')
    .select('id')
    .eq('id', user.id)
    .single();

  if (adminErr || !admin) {
    // Authenticated but NOT an admin → 403 Forbidden
    return preserveSupabaseCookies(
      supabaseResponse,
      new NextResponse('Forbidden', { status: 403 }),
    );
  }

  // -----------------------------------------------------------------------
  // Authenticated admin – return the response (with any refreshed cookies)
  // -----------------------------------------------------------------------
  return supabaseResponse;
}

// Apply only to /admin/* routes
export const config = {
  matcher: '/admin/:path*',
};
