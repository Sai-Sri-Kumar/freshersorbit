import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadTypeScriptModule(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const roleMatching = loadTypeScriptModule("lib/role-matching.ts", {
  "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) },
});
const similarity = loadTypeScriptModule("lib/job-similarity.ts", {
  "@/lib/role-matching": roleMatching,
});

function job(id, overrides = {}) {
  return {
    id,
    role_family_id: null,
    slug: id,
    title: "Frontend Developer",
    company_name: `Company ${id}`,
    location: "Hyderabad",
    employment_type: "full_time",
    eligibility: null,
    skills: ["React", "JavaScript"],
    deadline: null,
    source_url: null,
    application_url: "https://example.com/apply",
    publication_status: "published",
    verification_status: "verified",
    created_at: "2026-11-01T00:00:00.000Z",
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    salary_disclosed: false,
    date_posted: null,
    ...overrides,
  };
}

function createClient(rows, options = {}) {
  const calls = [];
  const source = options.source === undefined
    ? { id: "source", slug: "source-role", title: "Frontend Developer", skills: ["React", "JavaScript"] }
    : options.source;
  const client = {
    from(table) {
      const query = {
        table,
        selection: "",
        filters: [],
        select(selection, selectOptions) { this.selection = selection; this.filters.push(["select", selection, selectOptions]); return this; },
        eq(column, value) { this.filters.push(["eq", column, value]); return this; },
        neq(column, value) { this.filters.push(["neq", column, value]); return this; },
        not(column, operator, value) { this.filters.push(["not", column, operator, value]); return this; },
        or(value) { this.filters.push(["or", value]); return this; },
        ilike(column, value) { this.filters.push(["ilike", column, value]); return this; },
        order(column, value) { this.filters.push(["order", column, value]); return this; },
        maybeSingle: async () => {
          calls.push({ ...query, filters: [...query.filters], action: "maybeSingle" });
          return { data: source, error: options.sourceError ?? null };
        },
        range: async (from, to) => {
          calls.push({ ...query, filters: [...query.filters], action: "range", from, to });
          if (options.rangeError) return { data: null, count: null, error: options.rangeError };
          const familyFilter = query.filters.find(([method, column]) => method === "eq" && column === "role_family_id");
          const eligibleRows = familyFilter
            ? rows.filter((row) => row.role_family_id === familyFilter[2])
            : rows;
          return { data: eligibleRows.slice(from, to + 1), count: eligibleRows.length, error: null };
        },
      };
      return query;
    },
  };
  return { client, calls };
}

async function loadPublicClient(mockClient) {
  const priorUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const priorKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
  try {
    return loadTypeScriptModule("lib/supabase/client.ts", {
      "@supabase/supabase-js": { createClient: () => mockClient },
      "@supabase/ssr": { createBrowserClient: () => mockClient },
      "@/lib/public-listings": { PUBLIC_JOBS_PAGE_SIZE: 12 },
      "@/lib/helpers/date": {
        formatKolkataDateTime: () => "Listed",
        todayKolkata: () => "2026-11-18",
      },
      "@/lib/role-matching": roleMatching,
      "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) },
    });
  } finally {
    if (priorUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = priorUrl;
    if (priorKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = priorKey;
  }
}

async function loadSimilarityService(mockClient) {
  const publicClient = await loadPublicClient(mockClient);
  return loadTypeScriptModule("lib/supabase/similar-jobs.ts", {
    "server-only": {},
    "@/lib/helpers/date": { todayKolkata: () => "2026-11-18" },
    "@/lib/job-similarity": similarity,
    "@/lib/public-listings": { PUBLIC_JOBS_PAGE_SIZE: 12 },
    "@/lib/supabase/client": publicClient,
  });
}

test("similar recommendations scan complete eligible candidates in bounded pages and exclude long text", async () => {
  const rows = Array.from({ length: 205 }, (_, index) => job(`job-${String(index).padStart(3, "0")}`));
  const { client, calls } = createClient(rows);
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("source-role", {
    searchQuery: "",
    locationFilter: "all",
    employmentTypeFilter: "all",
    activeFilter: "All Roles",
    sortBy: "relevance",
    recommendationSourceSlug: "source-role",
  }, 0, 3);

  assert.equal(page.count, 205);
  assert.deepEqual(page.jobs.map(({ id }) => id), ["job-000", "job-001", "job-002"]);
  const ranges = calls.filter((call) => call.action === "range");
  assert.deepEqual(ranges.map(({ from, to }) => [from, to]), [[0, 199], [200, 399]]);
  assert.equal(calls.filter((call) => call.action === "maybeSingle").length, 1);
  for (const call of calls) {
    assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
    assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "verification_status" && value === "verified"));
    assert.ok(call.filters.some(([method, value]) => method === "or" && value.startsWith("deadline.is.null,")));
    assert.ok(call.filters.some(([method, value]) => method === "or" && value.startsWith("expires_at.is.null,")));
  }
  const candidateSelection = ranges[0].selection.toLowerCase();
  assert.doesNotMatch(candidateSelection, /role_description|key_responsibilities|additional_qualifications/);
  assert.match(candidateSelection, /skills/);
  assert.match(candidateSelection, /role_family_id/);
  assert.match(calls.find((call) => call.action === "maybeSingle").selection, /role_family_id/);
});

test("an assigned source is restricted to exact UUID candidates before counts and batch ranges", async () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const otherFamilyId = "11111111-2222-4333-8444-555555555555";
  const rows = [
    job("same-family", { title: "Software Tester", role_family_id: familyId, skills: ["Playwright"] }),
    job("same-family", { title: "Duplicate family row", role_family_id: familyId, skills: ["Playwright"] }),
    job("source", { title: "QA Engineer", role_family_id: familyId, skills: ["Playwright"] }),
    job("other-family", { title: "QA Engineer", role_family_id: otherFamilyId, skills: ["Playwright"] }),
    job("unassigned", { title: "QA Engineer", role_family_id: null, skills: ["Playwright"] }),
  ];
  const source = {
    id: "source",
    slug: "source-role",
    title: "QA Engineer",
    skills: ["Playwright"],
    role_family_id: familyId,
  };
  const { client, calls } = createClient(rows, { source });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("source-role", {
    searchQuery: "",
    locationFilter: "all",
    employmentTypeFilter: "all",
    activeFilter: "All Roles",
    sortBy: "relevance",
  }, 0, 12);

  assert.deepEqual(page.jobs.map(({ id }) => id), ["same-family"]);
  assert.equal(page.count, 1);
  const query = calls.find((call) => call.action === "range");
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === familyId));
  assert.match(query.selection, /role_family_id/);
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "verification_status" && value === "verified"));
  assert.ok(query.filters.some(([method, value]) => method === "or" && value.startsWith("deadline.is.null,")));
  assert.ok(query.filters.some(([method, value]) => method === "or" && value.startsWith("expires_at.is.null,")));
});

test("an assigned family match supplies the canonical role score even when titles classify differently", async () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const rows = [job("same-family", {
    title: "Manual Tester",
    role_family_id: familyId,
    skills: ["Playwright"],
  })];
  const { client } = createClient(rows, {
    source: {
      id: "source",
      slug: "qa-source",
      title: "QA Engineer",
      skills: ["Playwright"],
      role_family_id: familyId,
    },
  });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("qa-source", {
    searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance",
  }, 0, 12);

  assert.deepEqual(page.jobs.map(({ id }) => id), ["same-family"]);
});

test("a family with no candidates has no title-based fallback, while an unassigned source keeps legacy matching", async () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const otherFamilyId = "11111111-2222-4333-8444-555555555555";
  const rows = [job("other-family", { title: "Frontend Developer", role_family_id: otherFamilyId, skills: ["React"] })];
  const assigned = createClient(rows, {
    source: { id: "assigned", slug: "frontend-source", title: "Frontend Developer", skills: ["React"], role_family_id: familyId },
  });
  const assignedService = await loadSimilarityService(assigned.client);
  const filters = { searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance" };
  assert.deepEqual(await assignedService.fetchSimilarJobsForSourceSlugPage("frontend-source", filters, 0, 12), { jobs: [], count: 0 });

  const legacy = createClient(rows, {
    source: { id: "legacy", slug: "legacy-source", title: "Frontend Developer", skills: ["React"], role_family_id: null },
  });
  const legacyService = await loadSimilarityService(legacy.client);
  const legacyPage = await legacyService.fetchSimilarJobsForSourceSlugPage("legacy-source", filters, 0, 12);
  assert.deepEqual(legacyPage.jobs.map(({ id }) => id), ["other-family"]);
  assert.equal(legacy.calls.some((call) => call.action === "range" && call.filters.some(([, column]) => column === "role_family_id")), false);
});

test("inactive family assignments remain eligible and exact matching composes with discovery filters", async () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const rows = [job("remote-internship", {
    title: "React Frontend Engineer",
    role_family_id: familyId,
    location: "Remote",
    employment_type: "internship",
    skills: ["React"],
  })];
  const source = { id: "source", slug: "qa-source", title: "React Frontend Developer", skills: ["React"], role_family_id: familyId };
  const { client, calls } = createClient(rows, { source });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("qa-source", {
    searchQuery: "React",
    locationFilter: "remote",
    employmentTypeFilter: "Internship",
    activeFilter: "Remote Entry",
    sortBy: "relevance",
    roleFamilyId: "frontend",
  }, 0, 12);

  assert.deepEqual(page.jobs.map(({ id }) => id), ["remote-internship"]);
  const query = calls.find((call) => call.action === "range");
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === familyId));
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "employment_type" && value === "internship"));
  assert.ok(query.filters.some(([method, column, value]) => method === "ilike" && column === "location" && value === "%remote%"));
  assert.ok(query.filters.some(([method, value]) => method === "or" && value.includes("title.ilike") && value.includes("skills.cs")));
  assert.ok(query.filters.some(([method, value]) => method === "or" && value.includes("title.imatch")));
  assert.equal(calls.some((call) => call.table === "role_families"), false);

  const categoryClient = createClient(rows, { source });
  const categoryService = await loadSimilarityService(categoryClient.client);
  const categoryPage = await categoryService.fetchSimilarJobsForSourceSlugPage("qa-source", {
    searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "Graduate Internships", sortBy: "relevance",
  }, 0, 12);
  assert.deepEqual(categoryPage.jobs.map(({ id }) => id), ["remote-internship"]);
  const categoryQuery = categoryClient.calls.find((call) => call.action === "range");
  assert.ok(categoryQuery.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === familyId));
  assert.ok(categoryQuery.filters.some(([method, column, value]) => method === "eq" && column === "employment_type" && value === "internship"));
});

test("each candidate batch uses exact family filtering before range and reports scoped counts", async () => {
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const otherFamilyId = "11111111-2222-4333-8444-555555555555";
  const rows = [
    ...Array.from({ length: 205 }, (_, index) => job(`same-${index}`, {
      role_family_id: familyId,
      title: "Manual Tester",
      skills: ["Playwright"],
    })),
    ...Array.from({ length: 12 }, (_, index) => job(`other-${index}`, {
      role_family_id: otherFamilyId,
      title: "QA Engineer",
      skills: ["Playwright"],
    })),
  ];
  const { client, calls } = createClient(rows, {
    source: { id: "source", slug: "qa-source", title: "QA Engineer", skills: ["Playwright"], role_family_id: familyId },
  });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("qa-source", {
    searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance",
  }, 0, 12);
  const ranges = calls.filter((call) => call.action === "range");

  assert.equal(page.count, 205);
  assert.deepEqual(ranges.map(({ from, to }) => [from, to]), [[0, 199], [200, 399]]);
  assert.ok(ranges.every((query) => query.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === familyId)));
});

test("search, location and employment filters are applied to the candidate set before pagination", async () => {
  const rows = [job("match-1"), job("match-2")];
  const { client, calls } = createClient(rows);
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("source-role", {
    searchQuery: "React",
    locationFilter: "hyderabad",
    employmentTypeFilter: "Internship",
    activeFilter: "All Roles",
    sortBy: "relevance",
    recommendationSourceSlug: "source-role",
  }, 0, 1);

  assert.equal(page.count, 2);
  assert.equal(page.jobs.length, 1);
  const candidateQuery = calls.find((call) => call.action === "range");
  assert.ok(candidateQuery.filters.some(([method, column, value]) => method === "eq" && column === "employment_type" && value === "internship"));
  assert.ok(candidateQuery.filters.some(([method, column, value]) => method === "ilike" && column === "location" && value === "%hyderabad%"));
  assert.ok(candidateQuery.filters.some(([method, value]) => method === "or" && value.includes("title.ilike") && value.includes("skills.cs")));
});

test("duplicate candidate IDs are removed before result counts and pagination", async () => {
  const rows = [job("same"), job("same"), job("other")];
  const { client } = createClient(rows);
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("source-role", {
    searchQuery: "",
    locationFilter: "all",
    employmentTypeFilter: "all",
    activeFilter: "All Roles",
    sortBy: "relevance",
  }, 0, 12);

  assert.equal(page.count, 2);
  assert.equal(new Set(page.jobs.map(({ id }) => id)).size, page.jobs.length);
});

test("unavailable sources return no results without querying candidates", async () => {
  const { client, calls } = createClient([], { source: null });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("private-or-missing", {
    searchQuery: "",
    locationFilter: "all",
    employmentTypeFilter: "all",
    activeFilter: "All Roles",
    sortBy: "relevance",
  }, 0, 12);
  assert.equal(page, null);
  assert.equal(calls.filter((call) => call.action === "range").length, 0);
});

test("source and candidate query errors are surfaced instead of returning partial rankings", async () => {
  const sourceErrorClient = createClient([], { sourceError: { message: "source failed" } });
  const sourceErrorPublicClient = await loadSimilarityService(sourceErrorClient.client);
  await assert.rejects(
    sourceErrorPublicClient.fetchSimilarJobsForSourceSlugPage("source-role", {
      searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance",
    }, 0, 12),
    /Unable to load similar-job source/,
  );

  const candidateErrorClient = createClient([], { rangeError: { message: "candidate failed" } });
  const candidateErrorPublicClient = await loadSimilarityService(candidateErrorClient.client);
  await assert.rejects(
    candidateErrorPublicClient.fetchSimilarJobsForSourceSlugPage("source-role", {
      searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance",
    }, 0, 12),
    /Unable to load similar public jobs/,
  );
});

test("detail preview and Show More use the source slug and shared ranking path", () => {
  const componentSource = readFileSync(resolve(process.cwd(), "components/similar-jobs.tsx"), "utf8");
  const routeSource = readFileSync(resolve(process.cwd(), "app/jobs/similar/page.tsx"), "utf8");
  assert.match(componentSource, /fetchSimilarJobsForSourcePage/);
  assert.match(componentSource, /roleFamilyId: job\.roleFamilyId \?\? null/);
  assert.match(componentSource, /\?job=\$\{encodeURIComponent\(job\.slug\)\}/);
  assert.match(routeSource, /recommendationSourceSlug=\{source\?\.slug\}/);
  assert.match(routeSource, /fetchSimilarJobsForSourcePage\(source, 0, 12/);
  assert.match(routeSource, /fetchPublicJobsPage\(initialFilters, 0\)/);
  assert.match(routeSource, /getRoleFamily\(firstParam\(params\.role\)\)/);
  assert.match(routeSource, /robots: \{ index: false, follow: false \}/);
});

test("empty ranked result sets remain empty after eligibility and similarity filtering", async () => {
  const rows = [job("unrelated", { title: "Cloud Architect", skills: [] })];
  const { client } = createClient(rows, {
    source: { id: "source", slug: "source-role", title: "Frontend Developer", skills: [] },
  });
  const similarService = await loadSimilarityService(client);
  const page = await similarService.fetchSimilarJobsForSourceSlugPage("source-role", {
    searchQuery: "", locationFilter: "all", employmentTypeFilter: "all", activeFilter: "All Roles", sortBy: "relevance",
  }, 0, 12);
  assert.deepEqual(page, { jobs: [], count: 0 });
});

test("public similar-jobs API validates the source slug and forwards filter state", async () => {
  const calls = [];
  const route = loadTypeScriptModule("app/api/public/similar-jobs/route.ts", {
    "@/lib/role-matching": roleMatching,
    "@/lib/supabase/similar-jobs": {
      fetchSimilarJobsForSourceSlugPage: async (...args) => {
        calls.push(args);
        return { jobs: [], count: 0 };
      },
    },
  });
  const request = (query) => ({ nextUrl: new URL(`https://freshersorbit.test/api/public/similar-jobs?${query}`) });

  const invalid = await route.GET(request("job=bad%2Fslug"));
  assert.equal(invalid.status, 400);
  assert.equal(calls.length, 0);

  const valid = await route.GET(request("job=frontend-role&offset=12&q=react&location=hyderabad&employment_type=Internship&category=IT+%26+Software&sort=deadline&role=frontend"));
  assert.equal(valid.status, 200);
  assert.equal(valid.headers.get("cache-control"), "no-store");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "frontend-role");
  assert.equal(calls[0][2], 12);
  assert.deepEqual(calls[0][1], {
    searchQuery: "react",
    locationFilter: "hyderabad",
    employmentTypeFilter: "Internship",
    activeFilter: "IT & Software",
    sortBy: "deadline",
    roleFamilyId: "frontend",
    recommendationSourceSlug: "frontend-role",
  });
});
