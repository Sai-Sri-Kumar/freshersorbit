"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { roleFamilySlugAfterNameChange, type RoleFamily } from "@/lib/role-families";
import { saveRoleFamily } from "@/app/admin/role-families/actions";

type Props = { mode: "create" | "edit"; initialFamily?: RoleFamily };

export function AdminRoleFamilyForm({ mode, initialFamily }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initialFamily?.name ?? "");
  const [slug, setSlug] = useState(initialFamily?.slug ?? "");
  const [manualSlug, setManualSlug] = useState(mode === "edit");
  const [description, setDescription] = useState(initialFamily?.description ?? "");
  const [industry, setIndustry] = useState(initialFamily?.industry ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(initialFamily?.display_order ?? 0));
  const [isActive, setIsActive] = useState(initialFamily?.is_active ?? true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    setSlug((current) => roleFamilySlugAfterNameChange(value, current, manualSlug));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFieldErrors({});
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      if (mode === "edit" && initialFamily) formData.set("id", initialFamily.id);
      const result = await saveRoleFamily(formData);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push("/admin/role-families?saved=1");
      router.refresh();
    } catch {
      setError("Unable to save the role family. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "mt-1.5 w-full rounded-md border border-sand bg-white px-3 py-2.5 text-sm text-charcoal outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/10";
  const labelClass = "block text-xs font-semibold text-charcoal";

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl space-y-6">
      <header className="border-b border-sand pb-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Registry management</p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-forest">
          {mode === "create" ? "Create Role Family" : "Edit Role Family"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-charcoal-muted">
          Maintain a stable role classification shared by jobs and Career Guides.
        </p>
      </header>

      {error && <div role="alert" className="rounded-md border border-terracotta/30 bg-terracotta-soft p-3 text-sm text-terracotta-dark">{error}</div>}

      <div className="grid gap-5 rounded-xl border border-sand bg-white p-4 shadow-subtle sm:grid-cols-2 sm:p-6">
        <div>
          <label htmlFor="role-family-name" className={labelClass}>Name <span className="text-terracotta">*</span></label>
          <input id="role-family-name" name="name" value={name} onChange={(event) => handleNameChange(event.target.value)} className={fieldClass} autoComplete="off" />
          {fieldErrors.name && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.name}</p>}
        </div>
        <div>
          <label htmlFor="role-family-slug" className={labelClass}>Slug <span className="text-terracotta">*</span></label>
          <input id="role-family-slug" name="slug" value={slug} onChange={(event) => { setManualSlug(true); setSlug(event.target.value); }} className={fieldClass} autoComplete="off" />
          <p className="mt-1 text-[11px] text-charcoal-muted">Lowercase letters, numbers and hyphens. The slug is a stable identifier.</p>
          {fieldErrors.slug && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.slug}</p>}
        </div>
        <div>
          <label htmlFor="role-family-industry" className={labelClass}>Industry <span className="font-normal text-charcoal-muted">(optional)</span></label>
          <input id="role-family-industry" name="industry" value={industry} onChange={(event) => setIndustry(event.target.value)} className={fieldClass} placeholder="Any industry or sector" />
          {fieldErrors.industry && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.industry}</p>}
        </div>
        <div>
          <label htmlFor="role-family-display-order" className={labelClass}>Display order</label>
          <input id="role-family-display-order" name="display_order" type="number" step="1" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} className={fieldClass} />
          {fieldErrors.display_order && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.display_order}</p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="role-family-description" className={labelClass}>Description <span className="font-normal text-charcoal-muted">(optional)</span></label>
          <textarea id="role-family-description" name="description" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={fieldClass} />
          {fieldErrors.description && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.description}</p>}
        </div>
        {mode === "edit" && (
          <div className="sm:col-span-2 rounded-lg border border-sand bg-ivory/60 p-4">
            <input type="hidden" name="is_active" value={String(isActive)} />
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="h-4 w-4 accent-forest" />
              <span>
                <span className="block text-sm font-semibold text-charcoal">Active family</span>
                <span className="block text-xs text-charcoal-muted">Inactive families remain attached to existing records, but are not available for new assignments.</span>
              </span>
            </label>
            {fieldErrors.is_active && <p className="mt-1 text-xs text-terracotta-dark">{fieldErrors.is_active}</p>}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/admin/role-families" className="inline-flex items-center justify-center rounded-md border border-sand bg-white px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-sand-light">Cancel</Link>
        <button type="submit" disabled={saving} className="inline-flex items-center justify-center rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white shadow-paper transition hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? "Saving…" : mode === "create" ? "Create Role Family" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
