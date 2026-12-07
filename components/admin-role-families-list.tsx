"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { changeRoleFamilyStatus } from "@/app/admin/role-families/actions";
import type { RoleFamilyListItem } from "@/lib/role-families";

type Props = {
  families: RoleFamilyListItem[];
  savedSuccess: boolean;
  usageError: string | null;
};

type StatusFilter = "all" | "active" | "inactive";
type SortOption = "display_order" | "name" | "created_at";

function countLabel(value: number | null) {
  return value === null ? "Unavailable" : value.toLocaleString();
}

export function AdminRoleFamiliesList({ families, savedSuccess, usageError }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("display_order");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filteredFamilies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("en");
    return families
      .filter((family) => status === "all" || family.is_active === (status === "active"))
      .filter((family) => !query || family.name.toLocaleLowerCase("en").includes(query) || family.slug.toLocaleLowerCase("en").includes(query))
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
        if (sort === "created_at") return b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);
        return a.display_order - b.display_order || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
      });
  }, [families, search, status, sort]);

  async function toggleStatus(family: RoleFamilyListItem) {
    const nextStatus = !family.is_active;
    if (!nextStatus) {
      const jobs = family.job_count === null ? "unavailable" : String(family.job_count);
      const guides = family.career_guide_count === null ? "unavailable" : String(family.career_guide_count);
      const confirmed = window.confirm(
        `Deactivate “${family.name}”? Existing assignments will remain. Current usage: ${jobs} jobs and ${guides} Career Guides.`,
      );
      if (!confirmed) return;
    }

    setPendingId(family.id);
    setError(null);
    setSuccess(null);
    try {
      const formData = new FormData();
      formData.set("id", family.id);
      formData.set("is_active", String(nextStatus));
      const result = await changeRoleFamilyStatus(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess(nextStatus ? `${family.name} is active.` : `${family.name} was deactivated.`);
      router.refresh();
    } catch {
      setError("Unable to update the role family status. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  const selectClass = "rounded-md border border-sand bg-white px-3 py-2 text-sm text-charcoal outline-none focus:border-forest focus:ring-2 focus:ring-forest/10";

  return (
    <section className="space-y-5">
      {savedSuccess && <p role="status" className="rounded-md border border-sage bg-sage/30 px-4 py-3 text-sm font-medium text-forest">Role family saved successfully.</p>}
      {success && <p role="status" className="rounded-md border border-sage bg-sage/30 px-4 py-3 text-sm font-medium text-forest">{success}</p>}
      {error && <p role="alert" className="rounded-md border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm text-terracotta-dark">{error}</p>}
      {usageError && <p role="alert" className="rounded-md border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm text-terracotta-dark">Usage counts are unavailable. {usageError}</p>}

      <div className="flex flex-col gap-3 rounded-xl border border-sand bg-white p-4 shadow-subtle sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-48 flex-1">
          <label htmlFor="role-family-search" className="block text-xs font-semibold text-charcoal">Search name or slug</label>
          <input id="role-family-search" value={search} onChange={(event) => setSearch(event.target.value)} className={`${selectClass} mt-1.5 w-full`} placeholder="Search role families" />
        </div>
        <div>
          <label htmlFor="role-family-status" className="block text-xs font-semibold text-charcoal">Status</label>
          <select id="role-family-status" value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)} className={`${selectClass} mt-1.5 w-full sm:w-auto`}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label htmlFor="role-family-sort" className="block text-xs font-semibold text-charcoal">Sort by</label>
          <select id="role-family-sort" value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className={`${selectClass} mt-1.5 w-full sm:w-auto`}>
            <option value="display_order">Display order</option>
            <option value="name">Name</option>
            <option value="created_at">Creation date</option>
          </select>
        </div>
      </div>

      {families.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sand bg-white px-6 py-14 text-center">
          <h2 className="font-serif text-xl font-medium text-forest">No role families yet</h2>
          <p className="mt-2 text-sm text-charcoal-muted">Create a role family to establish a shared classification in the registry.</p>
          <Link href="/admin/role-families/create" className="mt-5 inline-flex rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-dark">Create Role Family</Link>
        </div>
      ) : filteredFamilies.length === 0 ? (
        <div className="rounded-xl border border-sand bg-white px-6 py-12 text-center text-sm text-charcoal-muted">No role families match these filters.</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-sand bg-white shadow-subtle md:block">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead className="bg-sand-light/70 text-[10px] uppercase tracking-wider text-charcoal-muted">
                <tr>
                  <th className="px-4 py-3 font-bold">Role Family Name</th>
                  <th className="px-4 py-3 font-bold">Slug</th>
                  <th className="px-4 py-3 font-bold">Industry</th>
                  <th className="px-4 py-3 text-right font-bold">Jobs</th>
                  <th className="px-4 py-3 text-right font-bold">Career Guides</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {filteredFamilies.map((family) => (
                  <tr key={family.id} className="hover:bg-ivory/60">
                    <td className="px-4 py-4"><span className="block font-semibold text-charcoal">{family.name}</span>{family.description && <span className="mt-1 block max-w-xs truncate text-xs text-charcoal-muted">{family.description}</span>}</td>
                    <td className="px-4 py-4 font-mono text-xs text-charcoal-muted">{family.slug}</td>
                    <td className="px-4 py-4 text-sm text-charcoal-muted">{family.industry || "—"}</td>
                    <td className="px-4 py-4 text-right text-sm tabular-nums text-charcoal">{countLabel(family.job_count)}</td>
                    <td className="px-4 py-4 text-right text-sm tabular-nums text-charcoal">{countLabel(family.career_guide_count)}</td>
                    <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${family.is_active ? "bg-sage/50 text-forest" : "bg-sand text-charcoal-muted"}`}>{family.is_active ? "Active" : "Inactive"}</span></td>
                    <td className="px-4 py-4"><div className="flex justify-end gap-2"><Link href={`/admin/role-families/${family.id}/edit`} className="rounded border border-sand px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest">Edit</Link><button type="button" disabled={pendingId === family.id} onClick={() => void toggleStatus(family)} className="rounded border border-sand px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest disabled:opacity-50">{pendingId === family.id ? "Saving…" : family.is_active ? "Deactivate" : "Activate"}</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:hidden">
            {filteredFamilies.map((family) => (
              <article key={family.id} className="rounded-xl border border-sand bg-white p-4 shadow-subtle">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><h2 className="font-serif text-lg font-medium text-forest">{family.name}</h2><p className="mt-1 break-all font-mono text-xs text-charcoal-muted">{family.slug}</p></div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${family.is_active ? "bg-sage/50 text-forest" : "bg-sand text-charcoal-muted"}`}>{family.is_active ? "Active" : "Inactive"}</span>
                </div>
                {family.description && <p className="mt-3 text-sm leading-5 text-charcoal-muted">{family.description}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-sand pt-3 text-xs">
                  <div><dt className="text-charcoal-muted">Industry</dt><dd className="mt-1 font-medium text-charcoal">{family.industry || "—"}</dd></div>
                  <div><dt className="text-charcoal-muted">Jobs / Guides</dt><dd className="mt-1 font-medium text-charcoal">{countLabel(family.job_count)} / {countLabel(family.career_guide_count)}</dd></div>
                </dl>
                <div className="mt-4 flex gap-2"><Link href={`/admin/role-families/${family.id}/edit`} className="flex-1 rounded border border-sand px-3 py-2 text-center text-xs font-semibold text-charcoal">Edit</Link><button type="button" disabled={pendingId === family.id} onClick={() => void toggleStatus(family)} className="flex-1 rounded border border-sand px-3 py-2 text-xs font-semibold text-charcoal disabled:opacity-50">{pendingId === family.id ? "Saving…" : family.is_active ? "Deactivate" : "Activate"}</button></div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
