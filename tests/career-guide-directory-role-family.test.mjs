import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const FAMILY_ID = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
const INACTIVE_ID = "11111111-2222-4333-8444-555555555555";
const OTHER_ID = "33333333-4444-4555-8666-777777777777";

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

function loadTsxComponent(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

const directory = loadTypeScriptModule("lib/career-guide-directory.ts");

function makeGuide(overrides = {}) {
  return {
    id: "f4a51c38-2de3-42c9-9c84-4f6dff017017",
    title: "Frontend Developer Career Guide",
    slug: "frontend-developer",
    role_family: "legacy-slug",
    short_description: "A guide.",
    published_at: "2026-11-25T10:30:00Z",
    role_family_id: FAMILY_ID,
    role_family_name: "Frontend Development",
    ...overrides,
  };
}

test("directory parameters initialize title and active Role Family filters", () => {
  const params = new URLSearchParams(`q=%20Frontend%20&role_family=${FAMILY_ID}&utm_source=newsletter`);
  assert.deepEqual(directory.parseCareerGuideDirectoryFilters(params, new Set([FAMILY_ID])), {
    query: "Frontend",
    roleFamilyId: FAMILY_ID,
  });
});

test("invalid, unknown, and inactive Role Family IDs safely resolve to All", () => {
  for (const value of ["bad-id", OTHER_ID, INACTIVE_ID]) {
    const params = new URLSearchParams(`role_family=${value}&q=QA`);
    assert.deepEqual(directory.parseCareerGuideDirectoryFilters(params, new Set([FAMILY_ID])), {
      query: "QA",
      roleFamilyId: null,
    });
  }
});

test("search matches guide titles or Role Family names and combines with family filtering", () => {
  const guides = [
    makeGuide(),
    makeGuide({ id: "guide-2", title: "QA Engineer Career Guide", role_family_id: OTHER_ID, role_family_name: "Software Testing" }),
    makeGuide({ id: "guide-3", title: "Backend Guide", role_family_id: FAMILY_ID }),
  ];

  assert.deepEqual(directory.filterCareerGuideDirectoryEntries(guides, { query: "  fRoNtEnD ", roleFamilyId: null }).map(({ id }) => id), [guides[0].id, "guide-3"]);
  assert.deepEqual(directory.filterCareerGuideDirectoryEntries(guides, { query: "guide", roleFamilyId: FAMILY_ID }).map(({ id }) => id), [guides[0].id, "guide-3"]);
  assert.deepEqual(directory.filterCareerGuideDirectoryEntries(guides, { query: "software testing", roleFamilyId: null }).map(({ id }) => id), ["guide-2"]);
  assert.deepEqual(directory.filterCareerGuideDirectoryEntries(guides, { query: "frontend development", roleFamilyId: FAMILY_ID }).map(({ id }) => id), [guides[0].id, "guide-3"]);
});

test("clearing either URL filter preserves the other filter and unrelated parameters", () => {
  const initial = new URLSearchParams(`q=QA&role_family=${FAMILY_ID}&utm_campaign=launch`);
  const clearedSearch = directory.updateCareerGuideDirectoryParams(initial, { query: "", roleFamilyId: FAMILY_ID }, new Set([FAMILY_ID]));
  assert.equal(clearedSearch.has("q"), false);
  assert.equal(clearedSearch.get("role_family"), FAMILY_ID);
  assert.equal(clearedSearch.get("utm_campaign"), "launch");

  const clearedFamily = directory.updateCareerGuideDirectoryParams(initial, { query: "QA", roleFamilyId: null }, new Set([FAMILY_ID]));
  assert.equal(clearedFamily.get("q"), "QA");
  assert.equal(clearedFamily.has("role_family"), false);
  assert.equal(clearedFamily.get("utm_campaign"), "launch");
});

function createDirectoryClient({ guides, families, relations, errors = {} }) {
  const calls = [];
  const responses = { career_guides_public: guides, role_families: families, career_guides: relations };
  const client = {
    from(table) {
      const query = { table, selection: "", filters: [], orders: [] };
      query.select = (selection) => { query.selection = selection; return query; };
      query.eq = (column, value) => { query.filters.push(["eq", column, value]); return query; };
      query.not = (column, operator, value) => { query.filters.push(["not", column, operator, value]); return query; };
      query.in = (column, values) => { query.filters.push(["in", column, values]); return query; };
      query.order = (column, options) => { query.orders.push([column, options]); return query; };
      query.then = (resolvePromise, rejectPromise) => {
        calls.push({ ...query, filters: [...query.filters], orders: [...query.orders] });
        return Promise.resolve({ data: responses[table] ?? [], error: errors[table] ?? null }).then(resolvePromise, rejectPromise);
      };
      return query;
    },
  };
  return { client, calls };
}

function loadCareerGuideService(client) {
  return loadTypeScriptModule("lib/supabase/career-guides.ts", {
    "server-only": {},
    "@/lib/supabase/client": { supabase: client },
    "@/lib/supabase/server": { createAppServerClient: async () => client },
    "@/lib/career-guides": loadTypeScriptModule("lib/career-guides.ts"),
    "@/lib/role-families": loadTypeScriptModule("lib/role-families.ts"),
  });
}

const publishedViewGuide = (overrides = {}) => ({
  id: "f4a51c38-2de3-42c9-9c84-4f6dff017017",
  title: "QA Engineer Career Guide",
  slug: "qa-engineer",
  role_family: "software-testing",
  short_description: "A guide for QA roles.",
  published_at: "2026-11-25T10:30:00Z",
  publication_status: "published",
  ...overrides,
});

test("directory data resolves registry names by UUID and provides only active filter families", async () => {
  const guide = publishedViewGuide();
  const inactiveFamilyGuide = publishedViewGuide({
    id: "c4a51c38-2de3-42c9-9c84-4f6dff017018",
    slug: "legacy-qa-guide",
    title: "Legacy QA Guide",
  });
  const { client, calls } = createDirectoryClient({
    guides: [guide, inactiveFamilyGuide],
    families: [
      { id: FAMILY_ID, name: "Software Testing", is_active: true, display_order: 1 },
      { id: INACTIVE_ID, name: "Inactive Name", is_active: false, display_order: 2 },
    ],
    relations: [
      { id: guide.id, role_family_id: FAMILY_ID },
      { id: inactiveFamilyGuide.id, role_family_id: INACTIVE_ID },
    ],
  });
  const result = await loadCareerGuideService(client).fetchCareerGuideDirectoryDataForPublic();

  assert.equal(result.guides[0].role_family_id, FAMILY_ID);
  assert.equal(result.guides[0].role_family_name, "Software Testing");
  assert.equal(result.guides[1].role_family_name, "Inactive Name");
  assert.deepEqual(result.roleFamilies.map(({ id, name }) => ({ id, name })), [{ id: FAMILY_ID, name: "Software Testing" }]);
  const publicGuideQuery = calls.find(({ table }) => table === "career_guides_public");
  assert.ok(publicGuideQuery);
  assert.doesNotMatch(publicGuideQuery.selection, /content/i);
  assert.ok(publicGuideQuery.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
  assert.ok(publicGuideQuery.filters.some(([method, column, operator]) => method === "not" && column === "published_at" && operator === "is"));
  const relationQuery = calls.find(({ table }) => table === "career_guides");
  assert.equal(relationQuery.selection, "id, role_family_id");
  assert.ok(relationQuery.filters.some(([method, column, values]) => method === "in" && column === "id" && values.includes(guide.id)));
  assert.ok(relationQuery.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
});

test("null family assignments remain unlabelled and no published guides produce empty data", async () => {
  const guide = publishedViewGuide();
  const { client } = createDirectoryClient({
    guides: [guide],
    families: [],
    relations: [{ id: guide.id, role_family_id: null }],
  });
  const result = await loadCareerGuideService(client).fetchCareerGuideDirectoryDataForPublic();
  assert.equal(result.guides[0].role_family_id, null);
  assert.equal(result.guides[0].role_family_name, null);
  assert.deepEqual(result.roleFamilies, []);

  const empty = createDirectoryClient({ guides: [], families: [], relations: [] });
  assert.deepEqual(await loadCareerGuideService(empty.client).fetchCareerGuideDirectoryDataForPublic(), { guides: [], roleFamilies: [] });
  assert.equal(empty.calls.some(({ table }) => table === "career_guides"), false);
});

test("directory and relationship query errors are surfaced", async () => {
  const guide = publishedViewGuide();
  const cases = [
    {
      errors: { career_guides_public: { message: "guide view unavailable" } },
      families: [], relations: [],
      expected: /guide view unavailable/,
    },
    {
      errors: { role_families: { message: "registry unavailable" } },
      guides: [guide], relations: [{ id: guide.id, role_family_id: FAMILY_ID }],
      expected: /registry unavailable/,
    },
    {
      errors: { career_guides: { message: "assignment query unavailable" } },
      guides: [guide], families: [], relations: [],
      expected: /assignment query unavailable/,
    },
  ];
  for (const options of cases) {
    const { client } = createDirectoryClient({ guides: [], families: [], relations: [], ...options });
    await assert.rejects(loadCareerGuideService(client).fetchCareerGuideDirectoryDataForPublic(), options.expected);
  }
});

test("directory UI syncs URL parameters, preserves history navigation, and shows registry names", () => {
  const component = readFileSync(resolve(process.cwd(), "components/career-guides-directory.tsx"), "utf8");
  const page = readFileSync(resolve(process.cwd(), "app/career-guides/page.tsx"), "utf8");
  assert.match(component, /useSearchParams\(\)/);
  assert.match(component, /directoryState\.urlStateKey !== urlStateKey/);
  assert.match(component, /parseCareerGuideDirectoryFilters\(new URLSearchParams\(queryString\), activeRoleFamilyIds\)/);
  assert.match(component, /window\.history\[method\]/);
  assert.match(component, /350/);
  assert.match(component, /guide\.role_family_name/);
  assert.match(component, /All Role Families/);
  assert.match(component, /splitCareerGuideRoleFamilies\(filterFamilies\)/);
  assert.match(component, /flex flex-wrap items-center gap-1\.5/);
  assert.match(component, /More role families \(\{moreFilterFamilies\.length\}\)/);
  assert.match(component, /aria-expanded=\{showMoreFamilies\}/);
  assert.match(page, /fetchCareerGuideDirectoryDataForPublic/);
  assert.match(page, /<Suspense/);
  assert.match(page, /<CareerGuidesDirectory guides=\{guides\} roleFamilies=\{roleFamilies\}/);
});

test("role family filter shows the first six families and counts the remainder", () => {
  const families = Array.from({ length: 8 }, (_, index) => ({ id: `family-${index + 1}` }));
  const { visible, more } = directory.splitCareerGuideRoleFamilies(families);

  assert.deepEqual(visible.map((family) => family.id), [
    "family-1", "family-2", "family-3", "family-4", "family-5", "family-6",
  ]);
  assert.deepEqual(more.map((family) => family.id), ["family-7", "family-8"]);
  assert.equal(directory.splitCareerGuideRoleFamilies(families, -1).visible.length, 6);
});

test("directory renders published guides grouped by Role Family with real counts and a three-guide preview", () => {
  const familyTwoId = "55555555-6666-4777-8888-999999999999";
  const guides = [
    publishedViewGuide({ id: "guide-1", title: "Frontend Guide One", slug: "frontend-guide-one", role_family_id: FAMILY_ID, role_family_name: "Frontend Development" }),
    publishedViewGuide({ id: "guide-2", title: "Frontend Guide Two", slug: "frontend-guide-two", role_family_id: FAMILY_ID, role_family_name: "Frontend Development" }),
    publishedViewGuide({ id: "guide-3", title: "Frontend Guide Three", slug: "frontend-guide-three", role_family_id: FAMILY_ID, role_family_name: "Frontend Development" }),
    publishedViewGuide({ id: "guide-4", title: "Frontend Guide Four", slug: "frontend-guide-four", role_family_id: FAMILY_ID, role_family_name: "Frontend Development" }),
    publishedViewGuide({ id: "guide-5", title: "QA Guide", slug: "qa-guide", role_family_id: familyTwoId, role_family_name: "Software Testing", short_description: "" }),
  ];
  const roleFamilies = [
    { id: FAMILY_ID, name: "Frontend Development", is_active: true, display_order: 1 },
    { id: familyTwoId, name: "Software Testing", is_active: true, display_order: 2 },
  ];
  const { CareerGuidesDirectory } = loadTsxComponent("components/career-guides-directory.tsx", {
    "next/link": {
      __esModule: true,
      default: ({ href, children, ...props }) => React.createElement("a", { href, ...props }, children),
    },
    "next/navigation": {
      usePathname: () => "/career-guides",
      useSearchParams: () => new URLSearchParams(),
    },
    "@/lib/career-guide-directory": directory,
  });

  const markup = renderToStaticMarkup(React.createElement(CareerGuidesDirectory, { guides, roleFamilies }));

  assert.match(markup, /5 guides in 2 role families/);
  assert.match(markup, /Frontend Development/);
  assert.match(markup, /Software Testing/);
  assert.match(markup, /4 guides/);
  assert.match(markup, /View all 4 Frontend Development guides/);
  const guideCardLink = markup.match(/<a\b[^>]*href="\/career-guides\/frontend-guide-one"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert.ok(guideCardLink, "guide card should be wrapped in its details link");
  assert.match(guideCardLink, /aria-label="Read Frontend Guide One"/);
  assert.match(guideCardLink, /<article/);
  assert.match(guideCardLink, /Read guide/);
  assert.doesNotMatch(guideCardLink, /<a\b.*<a\b/);
  assert.equal((markup.match(/href="\/career-guides\/frontend-guide-one"/g) ?? []).length, 1);
  assert.match(markup, /Frontend Guide Three/);
  assert.doesNotMatch(markup, /Frontend Guide Four/);
  assert.match(markup, /All Role Families/);
  assert.match(markup, /Search guide titles or Role Families/);
  assert.doesNotMatch(markup, /\[Guide title\]|\[Short description\]/);
});
