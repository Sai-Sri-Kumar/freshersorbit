/**
 * lib/supabase/server.ts
 *
 * Provides factory functions for creating the Supabase server-side client
 * using @supabase/ssr@0.5.2 with the correct cookies adapter
 * (getAll / setAll) for each Next.js 16 context:
 *
 *  - createMiddlewareClient  → for proxy.ts
 *  - createAppServerClient   → for Server Components, Route Handlers, Server Actions
 *
 * @see https://github.com/supabase/ssr
 */

import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import type { CookieOptions } from '@supabase/ssr';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// ---------------------------------------------------------------------------
// 1️⃣  Middleware client
//     Reads cookies from the incoming NextRequest.
//     Propagates refreshed cookies to the outgoing NextResponse.
// ---------------------------------------------------------------------------
export function createMiddlewareClient(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        // Read all cookies from the incoming request
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        // Make refreshed cookies available to downstream server components,
        // then attach them to the browser response with their cookie options.
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        const previousCookies = response.cookies.getAll();
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        previousCookies.forEach((cookie) => response.cookies.set(cookie));
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  return { supabase, getResponse: () => response };
}

// ---------------------------------------------------------------------------
// 2️⃣  App Router server client
//     For use in: Server Components, Route Handlers, Server Actions.
//
//     In Next.js 16 (App Router), `cookies()` is an async API.
//     - Reading cookies (getAll) is available in all server contexts.
//     - Writing cookies (setAll) is available ONLY in Server Functions
//       (Server Actions) and Route Handlers; it will throw in Server
//       Components. That is the expected behaviour – Server Components
//       are read-only.
// ---------------------------------------------------------------------------
export async function createAppServerClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        // This is a no-op in Server Components (they are read-only).
        // In Route Handlers and Server Actions the Next.js runtime allows it.
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // setAll was called from a Server Component context – safe to ignore.
          // Session refreshes will be handled by the middleware on the next request.
        }
      },
    },
  });
}

