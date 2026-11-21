import type { MetadataRoute } from "next";
import { fetchPublicJobSitemapEntries } from "@/lib/supabase/client";

const SITE_ORIGIN = "https://www.freshersorbit.com";

export const dynamic = "force-dynamic";

function parseLastModified(value: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_ORIGIN}/` },
    { url: `${SITE_ORIGIN}/about` },
    { url: `${SITE_ORIGIN}/contact` },
    { url: `${SITE_ORIGIN}/privacy-policy` },
    { url: `${SITE_ORIGIN}/terms-and-conditions` },
  ];

  try {
    const jobs = await fetchPublicJobSitemapEntries();
    const seenUrls = new Set(staticRoutes.map((route) => route.url));
    const jobRoutes: MetadataRoute.Sitemap = [];

    for (const job of jobs) {
      const url = `${SITE_ORIGIN}/jobs/${encodeURIComponent(job.slug)}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      jobRoutes.push({
        url,
        lastModified: parseLastModified(job.updated_at) ?? parseLastModified(job.created_at),
      });
    }

    return [...staticRoutes, ...jobRoutes];
  } catch (error) {
    console.error("Unable to include eligible jobs in the sitemap:", error);
    return staticRoutes;
  }
}
