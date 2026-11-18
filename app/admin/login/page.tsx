'use client';
/**
 * app/admin/login/page.tsx
 *
 * Admin sign-in page.
 * - Uses createBrowserClient from @supabase/ssr (anon key only – never the service-role key).
 * - Listens for auth state changes; redirects only after SIGNED_IN event.
 * - Validates redirect_to as a safe local path.
 * - Shows errors from the Auth UI and from getSession() failures.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';

/** Accepts only safe local paths; rejects external URLs, protocol-relative, backslash. */
function safeLocalPath(dest: string | null): string {
  if (!dest) return '/admin';
  if (!dest.startsWith('/')) return '/admin';
  if (dest.startsWith('//')) return '/admin';
  if (dest.startsWith('/\\')) return '/admin';
  return '/' + dest.replace(/^\/+/, '');
}

export default function AdminLogin() {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  // -----------------------------------------------------------------------
  // On mount: check if a session already exists (handles page refresh).
  // -----------------------------------------------------------------------
  useEffect(() => {
    let mounted = true;

    const checkExisting = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (!mounted) return;

      if (error) {
        setErrorMsg(error.message);
        setChecking(false);
        return;
      }

      if (session?.user) {
        const dest = new URLSearchParams(window.location.search).get('redirect_to');
        router.replace(safeLocalPath(dest));
        return;
      }

      setChecking(false);
    };

    checkExisting();
    return () => { mounted = false; };
  }, [supabase, router]);

  // -----------------------------------------------------------------------
  // Listen for SIGNED_IN events triggered by the Auth component.
  // -----------------------------------------------------------------------
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === 'SIGNED_IN') {
          const dest = new URLSearchParams(window.location.search).get('redirect_to');
          router.replace(safeLocalPath(dest));
        }
      }
    );
    return () => { subscription.unsubscribe(); };
  }, [supabase, router]);

  if (checking) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-ivory">
        <p className="text-sm text-charcoal-muted">Checking session…</p>
      </section>
    );
  }

  return (
    <section className="flex min-h-screen items-center justify-center bg-ivory">
      <div className="max-w-md w-full rounded-xl border border-sand bg-white p-8 shadow-card">
        <h1 className="mb-6 text-2xl font-semibold text-charcoal">
          Admin Sign‑in
        </h1>

        {errorMsg && (
          <p role="alert" className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errorMsg}
          </p>
        )}

        <Auth
          supabaseClient={supabase}
          appearance={{ theme: ThemeSupa }}
          providers={[]}  // add 'google' | 'github' once OAuth is configured
          redirectTo={undefined}  // we handle redirect manually
          showLinks={false}
        />
      </div>
    </section>
  );
}

