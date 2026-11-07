/**
 * app/admin/expiry-management/page.tsx
 *
 * FreshersOrbit Admin — Expiry Management
 * Stage 1: Page Foundation and Supabase Read Integration
 *
 * Server Component with real-time Supabase querying, admin role authorization,
 * and editorial lifecycle monitoring.
 */

import { redirect } from "next/navigation";
import { createAppServerClient } from "@/lib/supabase/server";
import { getExpiryManagementJobs } from "./queries";
import ExpiryManagementClient from "./components/ExpiryManagementClient";
import { AdminLogoutButton } from "@/components/admin-logout-button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Expiry Management — FreshersOrbit Admin",
  description: "Monitor listing expirations and application deadlines across published job dispatches.",
};

export default async function ExpiryManagementPage() {
  // 1. Authenticate with Supabase server client
  const supabase = await createAppServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  // 2. Authorize admin membership against admin_users table
  const { data: adminRecord, error: adminError } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (adminError || !adminRecord) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-ivory p-4">
        <div className="max-w-md w-full rounded-xl border border-sand bg-white p-8 text-center shadow-card">
          <p className="font-serif text-2xl font-medium text-terracotta mb-2">
            403 – Access Forbidden
          </p>
          <p className="text-xs sm:text-sm text-charcoal-muted mb-6">
            Your account ({user.email}) does not have administrative privileges for Expiry Management.
          </p>
          <AdminLogoutButton />
        </div>
      </section>
    );
  }

  // 3. Count unverified jobs for sidebar badge
  const { count: unverifiedCount } = await supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("verification_status", "unverified");

  // 4. Fetch jobs for expiry management
  let jobs: import("@/lib/types/job").Job[] = [];
  let fetchError: string | null = null;

  try {
    jobs = await getExpiryManagementJobs();
  } catch (error: unknown) {
    console.error("Failed to load expiry management jobs:", error);
    fetchError = error instanceof Error ? error.message : "Unknown database error";
  }

  if (fetchError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory p-4 font-sans">
        <div className="max-w-lg w-full rounded-xl border border-sand bg-white p-8 text-center shadow-card">
          <p className="font-serif text-2xl font-medium text-terracotta mb-2">
            Database Read Error
          </p>
          <p className="text-xs sm:text-sm text-charcoal-muted mb-6">
            Unable to fetch job listings from Supabase: {fetchError}
          </p>
          <a
            href="/admin/expiry-management"
            className="inline-flex items-center px-4 py-2 bg-forest text-white text-xs font-semibold rounded hover:bg-forest-dark transition-colors"
          >
            Retry Connection
          </a>
        </div>
      </div>
    );
  }

  return (
    <ExpiryManagementClient
      initialJobs={jobs}
      userEmail={user.email || "admin@freshersorbit.com"}
      unverifiedCount={unverifiedCount ?? 0}
    />
  );
}
