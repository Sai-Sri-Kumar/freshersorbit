'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

interface AdminLogoutButtonProps {
  className?: string;
  variant?: 'default' | 'compact';
}

export function AdminLogoutButton({
  className = '',
  variant = 'default',
}: AdminLogoutButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogout = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        setErrorMsg(error.message || 'Failed to sign out. Please try again.');
        setIsLoading(false);
        return;
      }

      // Successful sign out: redirect to /admin/login and refresh router cache
      router.replace('/admin/login');
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during sign out. Please try again.';
      setErrorMsg(message);
      setIsLoading(false);
    }
  };

  return (
    <div className="relative inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoading}
        aria-disabled={isLoading}
        aria-label="Sign out of admin session"
        className={`inline-flex items-center gap-1.5 rounded-md border border-sand bg-white font-semibold text-charcoal shadow-subtle hover:border-terracotta hover:bg-terracotta-soft hover:text-terracotta-dark focus-visible:outline-2 focus-visible:outline-forest transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
          variant === 'compact'
            ? 'px-2.5 py-1 text-xs'
            : 'px-3.5 py-1.5 text-xs'
        } ${className}`}
      >
        {isLoading ? (
          <>
            <svg
              className="h-3.5 w-3.5 animate-spin text-charcoal-muted"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Signing out…</span>
          </>
        ) : (
          <>
            <svg
              className="h-3.5 w-3.5 text-charcoal-muted group-hover:text-terracotta-dark transition-colors"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span>Sign Out</span>
          </>
        )}
      </button>

      {errorMsg && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-2 max-w-xs rounded border border-terracotta/30 bg-terracotta-soft px-2.5 py-1 text-[11px] font-medium text-terracotta-dark shadow-subtle"
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
}

