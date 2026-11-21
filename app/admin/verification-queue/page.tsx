// Server Component – fetches jobs and renders client UI
import VerificationQueueClient from "./components/VerificationQueueClient";
import { getVerificationQueueData, VERIFICATION_QUEUE_PAGE_SIZE } from "./queries";
import { createAppServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  isVerificationQueueCategory,
  type VerificationQueueCategory,
} from "@/lib/verification-queue";

interface PageProps {
  searchParams: Promise<{
    q?: string | string[];
    category?: string | string[];
    page?: string | string[];
  }>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function queueUrl(search: string, category: VerificationQueueCategory, page: number): string {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (category !== "all") params.set("category", category);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/admin/verification-queue${query ? `?${query}` : ""}`;
}

export default async function VerificationQueuePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = firstParam(params.q)?.trim() ?? "";
  const rawCategory = firstParam(params.category);
  const category = isVerificationQueueCategory(rawCategory) ? rawCategory : "all";
  const parsedPage = Number.parseInt(firstParam(params.page) ?? "1", 10);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  // Ensure user is authenticated and is an admin
  const supabase = await createAppServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/admin/login");
  }
  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("id")
    .eq("id", user.id)
    .single();
  if (error || !admin) {
    redirect("/admin/login");
  }

  const queue = await getVerificationQueueData(supabase, { page, search, category });
  const totalPages = Math.max(1, Math.ceil(queue.totalCount / VERIFICATION_QUEUE_PAGE_SIZE));
  if (page > totalPages) {
    redirect(queueUrl(search, category, totalPages));
  }

  return (
    <VerificationQueueClient
      initialJobs={queue.jobs}
      metrics={queue.metrics}
      totalCount={queue.totalCount}
      currentPage={page}
      pageSize={VERIFICATION_QUEUE_PAGE_SIZE}
    />
  );
}
