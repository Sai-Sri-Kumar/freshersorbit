import type { MetadataRoute } from "next";
import { fetchPublicJobSitemapEntries } from "@/lib/supabase/client";
import { fetchPublishedCareerGuideSitemapEntries } from "@/lib/supabase/career-guides";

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
    { url: `${SITE_ORIGIN}/career-guides` },
  ];

  let jobs: Awaited<ReturnType<typeof fetchPublicJobSitemapEntries>> | null = null;
  let guides: Awaited<ReturnType<typeof fetchPublishedCareerGuideSitemapEntries>> | null = null;

  try {
    jobs = await fetchPublicJobSitemapEntries();
  } catch (error) {
    console.error("Unable to load public job sitemap entries:", error);
  }

  try {
    guides = await fetchPublishedCareerGuideSitemapEntries();
  } catch (error) {
    console.error("Unable to load published Career Guide sitemap entries:", error);
  }

  const seenUrls = new Set(staticRoutes.map((route) => route.url));
  const dynamicRoutes: MetadataRoute.Sitemap = [];

  if (jobs) {
    for (const job of jobs) {
      const url = `${SITE_ORIGIN}/jobs/${encodeURIComponent(job.slug)}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      dynamicRoutes.push({
        url,
        lastModified: parseLastModified(job.updated_at) ?? parseLastModified(job.created_at),
      });
    }
  }

  if (guides) {
    for (const guide of guides) {
      const url = `${SITE_ORIGIN}/career-guides/${encodeURIComponent(guide.slug)}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      dynamicRoutes.push({ url, lastModified: parseLastModified(guide.updated_at) });
    }
  }

  return [...staticRoutes, ...dynamicRoutes];
}
