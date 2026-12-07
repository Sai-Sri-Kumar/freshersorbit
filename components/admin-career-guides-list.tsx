"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteCareerGuide } from "@/app/admin/career-guides/actions";
import type { CareerGuide } from "@/lib/career-guides";
import type { RoleFamily } from "@/lib/role-families";

function displayDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function AdminCareerGuidesList({
  initialGuides,
  roleFamilies,
  roleFamiliesError,
  savedSuccess,
}: {
  initialGuides: CareerGuide[];
  roleFamilies: RoleFamily[];
  roleFamiliesError?: string | null;
  savedSuccess?: boolean;
}) {
  const router = useRouter();
  const [guides, setGuides] = useState<CareerGuide[]>(initialGuides);
  const [targetGuide, setTargetGuide] = useState<CareerGuide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    savedSuccess ? { type: "success", message: "Career guide saved successfully." } : null,
  );
  const [, startTransition] = useTransition();
  const familyName = (guide: CareerGuide) => {
    if (guide.role_family_id) {
      return roleFamilies.find((family) => family.id === guide.role_family_id)?.name ?? "Role Family unavailable";
    }
    return guide.role_family ? `Unassigned · legacy ${guide.role_family}` : "Unassigned";
  };

  async function handleConfirmDelete() {
    if (!targetGuide || isDeleting) return;

    setIsDeleting(true);
    setFeedback(null);

    const formData = new FormData();
    formData.set("id", targetGuide.id);

    try {
      const result = await deleteCareerGuide(formData);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        setIsDeleting(false);
        setTargetGuide(null);
        return;
      }

      const deletedTitle = targetGuide.title;
      setGuides((prev) => prev.filter((guide) => guide.id !== targetGuide.id));
      setFeedback({
        type: "success",
        message: `Career guide "${deletedTitle}" was deleted successfully. Associated jobs have been updated.`,
      });
      setTargetGuide(null);
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while deleting the career guide. Please try again.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-sage bg-sage-light/60 text-forest"
              : "border-terracotta/30 bg-terracotta-soft text-terracotta-dark"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="ml-3 text-xs underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {roleFamiliesError && (
        <p className="rounded-lg border border-sand bg-white px-4 py-3 text-xs text-charcoal-muted" role="status">
          Role Family names are temporarily unavailable. Existing legacy assignments remain visible where possible.
        </p>
      )}

      {guides.length === 0 ? (
        <section className="rounded-xl border border-sand bg-white p-8 text-center sm:p-12">
          <h2 className="font-serif text-2xl text-forest">No Career Guides yet</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-charcoal-muted">
            Create a draft guide to begin building role-specific preparation content.
          </p>
          <Link
            href="/admin/career-guides/create"
            className="mt-5 inline-flex rounded-md border border-forest px-4 py-2 text-sm font-semibold text-forest hover:bg-sage-light"
          >
            Create the first guide
          </Link>
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border border-sand bg-white shadow-subtle">
          <div className="border-b border-sand px-4 py-3 sm:px-6">
            <h2 className="text-sm font-semibold text-charcoal">
              {guides.length} {guides.length === 1 ? "guide" : "guides"}
            </h2>
          </div>
          <div className="divide-y divide-sand">
            {guides.map((guide) => (
              <article
                key={guide.id}
                className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-xl font-medium text-forest">{guide.title}</h3>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        guide.publication_status === "published"
                          ? "bg-sage-light text-forest"
                          : "bg-sand-light text-charcoal-muted"
                      }`}
                    >
                      {guide.publication_status === "published" ? "Published" : "Draft"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-charcoal-muted">
                    <span>
                      Role family: <strong className="font-medium text-charcoal">{familyName(guide)}</strong>
                    </span>
                    <span>
                      Slug: <code className="break-all">{guide.slug}</code>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-charcoal-muted">
                    <span>Updated {displayDate(guide.updated_at)}</span>
                    {guide.published_at && <span>Published {displayDate(guide.published_at)}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 self-start sm:self-center">
                  <Link
                    href={`/admin/career-guides/${guide.id}/edit`}
                    className="inline-flex justify-center rounded-md border border-sand px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:border-forest hover:text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    Edit guide
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setTargetGuide(guide);
                    }}
                    disabled={isDeleting}
                    className="inline-flex justify-center rounded-md border border-sand px-3.5 py-2 text-sm font-semibold text-terracotta hover:border-terracotta hover:bg-terracotta-soft/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta disabled:opacity-50"
                    aria-label={`Delete ${guide.title}`}
                  >
                    Delete Guide
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {targetGuide && (
        <ConfirmDialog
          isOpen={Boolean(targetGuide)}
          title="Delete Career Guide?"
          description={
            targetGuide.publication_status === "published"
              ? `This will permanently delete this career guide. The public URL (/career-guides/${targetGuide.slug}) will stop working, and all associated jobs will have their career guide link cleared. This action cannot be undone.`
              : "This will permanently delete this draft career guide and remove it from the repository. This action cannot be undone."
          }
          itemName={targetGuide.title}
          itemSubtitle={`${targetGuide.publication_status === "published" ? "Published Guide" : "Draft Guide"} · ${familyName(targetGuide)}`}
          confirmLabel={isDeleting ? "Deleting..." : "Permanently Delete"}
          cancelLabel="Cancel"
          isDestructive={true}
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (!isDeleting) setTargetGuide(null);
          }}
        />
      )}
    </div>
  );
}
