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
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    return require(id);
  };
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const listings = loadTypeScriptModule("lib/public-listings.ts");
const roleMatching = loadTypeScriptModule("lib/role-matching.ts", {
  "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) },
});
const employmentTypes = [
  ["full_time", "Full-Time"],
  ["part_time", "Part-Time"],
  ["internship", "Internship"],
  ["contract", "Contract"],
  ["graduate_trainee", "Graduate Trainee"],
];

for (const [urlValue, label] of employmentTypes) {
  test(`${urlValue} initializes from the URL and synchronizes back to it`, () => {
    assert.equal(listings.parseEmploymentTypeUrl(urlValue), label);

    const params = new URLSearchParams("q=engineer&location=hyderabad&remote=true&category=it-software&role=frontend");
    listings.syncEmploymentTypeSearchParam(params, label);
    assert.equal(params.get("employment_type"), urlValue);

    // A page refresh parses the same selected value from the current URL.
    assert.equal(listings.parseEmploymentTypeUrl(params.get("employment_type")), label);
    assert.equal(params.get("q"), "engineer");
    assert.equal(params.get("location"), "hyderabad");
    assert.equal(params.get("remote"), "true");
    assert.equal(params.get("category"), "it-software");
    assert.equal(params.get("role"), "frontend");
  });
}

test("role-family URL filters accept canonical UUIDs and existing title-family slugs", () => {
  const familyId = "4a2fbbef-6f79-4d70-a60f-956e6ac4d3db";
  assert.equal(roleMatching.parseRoleFamilyFilter(familyId), familyId);
  assert.equal(roleMatching.parseRoleFamilyFilter("frontend"), "frontend");
  assert.equal(roleMatching.parseRoleFamilyFilter("unknown"), null);
  assert.equal(roleMatching.parseRoleFamilyFilter("not-a-uuid"), null);
});

test("All Employment Types removes only the employment_type parameter", () => {
  const params = new URLSearchParams("q=engineer&employment_type=contract&location=pune&role=java-backend");
  listings.syncEmploymentTypeSearchParam(params, "all");

  assert.equal(params.has("employment_type"), false);
  assert.equal(params.get("q"), "engineer");
  assert.equal(params.get("location"), "pune");
  assert.equal(params.get("role"), "java-backend");
});

test("invalid and unsupported values safely select All Employment Types", () => {
  for (const value of ["", "unknown", "off_campus_drive", "FULL_TIME"]) {
    assert.equal(listings.parseEmploymentTypeUrl(value), "all");
  }
  assert.equal(listings.parseEmploymentTypeUrl(null), "all");
});

test("search, location, and employment filters are applied before pagination", async () => {
  const calls = [];
  const query = {
    select(selection, options) { calls.push(["select", selection, options]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    or(value) { calls.push(["or", value]); return this; },
    ilike(column, value) { calls.push(["ilike", column, value]); return this; },
    order(column, options) { calls.push(["order", column, options]); return this; },
    range(from, to) {
      calls.push(["range", from, to]);
      return Promise.resolve({ data: [], count: 0, error: null });
    },
  };
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  try {
    const client = loadTypeScriptModule("lib/supabase/client.ts", {
      "@supabase/supabase-js": { createClient: () => ({ from: () => query }) },
      "@supabase/ssr": { createBrowserClient: () => ({}) },
      "@/lib/public-listings": listings,
      "@/lib/helpers/date": { todayKolkata: () => "2026-11-16" },
      "@/lib/role-matching": {
        getRoleFamily: () => null,
        ROLE_FAMILIES: [],
        roleFamilyTitleRegex: () => "",
      },
      "@/lib/role-families": { isUuid: () => false },
    });

    await client.fetchPublicJobsPage({
      searchQuery: "engineer",
      locationFilter: "hyderabad",
      employmentTypeFilter: listings.parseEmploymentTypeUrl("full_time"),
      activeFilter: "All Roles",
      sortBy: "newest",
    }, 0);
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
  }

  assert.ok(calls.some(([method, column, value]) => method === "eq" && column === "employment_type" && value === "full_time"));
  assert.ok(calls.some(([method, column, value]) => method === "ilike" && column === "location" && value.includes("hyderabad")));
  assert.ok(calls.some(([method, value]) => method === "or" && value.includes("title.ilike") && value.includes("company_name.ilike")));
  assert.deepEqual(calls.find(([method]) => method === "range"), ["range", 0, 11]);
  assert.deepEqual(calls.find(([method]) => method === "select")[2], { count: "exact" });
});

test("Non IT quick browse filters by the five exact Role Family names", async () => {
  const calls = [];
  const query = {
    select(selection, options) { calls.push(["select", selection, options]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    neq(column, value) { calls.push(["neq", column, value]); return this; },
    in(column, values) { calls.push(["in", column, values]); return this; },
    or(value) { calls.push(["or", value]); return this; },
    ilike(column, value) { calls.push(["ilike", column, value]); return this; },
    order(column, options) { calls.push(["order", column, options]); return this; },
    range(from, to) { calls.push(["range", from, to]); return Promise.resolve({ data: [], count: 0, error: null }); },
  };
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  try {
    const client = loadTypeScriptModule("lib/supabase/client.ts", {
      "@supabase/supabase-js": { createClient: () => ({ from: () => query }) },
      "@supabase/ssr": { createBrowserClient: () => ({}) },
      "@/lib/public-listings": listings,
      "@/lib/helpers/date": { todayKolkata: () => "2026-11-16" },
      "@/lib/role-matching": { ROLE_FAMILIES: [], roleFamilyTitleRegex: () => "" },
      "@/lib/role-families": { isUuid: () => false },
    });

    await client.fetchPublicJobsPage({
      searchQuery: "",
      locationFilter: "all",
      employmentTypeFilter: "all",
      activeFilter: "Non IT",
      sortBy: "newest",
    }, 0);
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
  }

  const selectedColumns = calls.find(([method]) => method === "select")?.[1] ?? "";
  assert.match(selectedColumns, /role_families!inner\(name\)/);
  assert.deepEqual(calls.find(([method]) => method === "in"), ["in", "role_families.name", [
    "Digital Marketing",
    "Human Resources",
    "Finance & Accounting",
    "Sales & Business Development",
    "Operations & Supply Chain",
  ]]);
});

test("Non IT quick browse is enabled on the homepage and restores from its URL category", () => {
  const homePage = readFileSync(resolve(process.cwd(), "app/page.tsx"), "utf8");
  const filterChips = readFileSync(resolve(process.cwd(), "components/filter-chips.tsx"), "utf8");
  const discovery = readFileSync(resolve(process.cwd(), "components/job-discovery.tsx"), "utf8");

  assert.match(homePage, /category === "non-it" \? "Non IT"/);
  assert.match(homePage, /<FilterChips includeNonIt \/>/);
  assert.match(filterChips, /includeNonIt \? \[\.\.\.QUICK_FILTERS\.slice\(0, 2\), "Non IT"/);
  assert.match(discovery, /currentCategory === "non-it" \? "Non IT"/);
  assert.match(discovery, /activeFilter === "Non IT"\) params\.set\("category", "non-it"\)/);
});

test("a canonical Role Family UUID is applied as an exact job association filter", async () => {
  const calls = [];
  const query = {
    select(selection, options) { calls.push(["select", selection, options]); return this; },
    eq(column, value) { calls.push(["eq", column, value]); return this; },
    or(value) { calls.push(["or", value]); return this; },
    ilike(column, value) { calls.push(["ilike", column, value]); return this; },
    order(column, options) { calls.push(["order", column, options]); return this; },
    range(from, to) { calls.push(["range", from, to]); return Promise.resolve({ data: [], count: 0, error: null }); },
  };
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";

  try {
    const client = loadTypeScriptModule("lib/supabase/client.ts", {
      "@supabase/supabase-js": { createClient: () => ({ from: () => query }) },
      "@supabase/ssr": { createBrowserClient: () => ({}) },
      "@/lib/public-listings": listings,
      "@/lib/helpers/date": { todayKolkata: () => "2026-11-16" },
      "@/lib/role-matching": { ROLE_FAMILIES: [], roleFamilyTitleRegex: () => "" },
      "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) },
    });

    await client.fetchPublicJobsPage({
      searchQuery: "",
      locationFilter: "all",
      employmentTypeFilter: "all",
      activeFilter: "All Roles",
      sortBy: "newest",
      roleFamilyId: "4a2fbbef-6f79-4d70-a60f-956e6ac4d3db",
    }, 0);
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
  }

  assert.ok(calls.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === "4a2fbbef-6f79-4d70-a60f-956e6ac4d3db"));
});
