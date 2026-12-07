import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const FAMILY_ID = "4a2fbbef-6f79-4d70-a60f-956e6ac4d3db";
const SECOND_FAMILY_ID = "96ffbed3-cc72-4e38-9c34-cb4820df6cbc";
const PUBLISHED_AT = "2026-11-25T10:30:00.000Z";

function family(overrides = {}) {
  return { id: FAMILY_ID, name: "Frontend Development", ...overrides };
}

function guide(overrides = {}) {
  return {
    id: "e6712b61-6c95-4cc0-aef5-a29865a3f1a4",
    slug: "frontend-development",
    title: "Frontend Development Career Guide",
    short_description: "A practical guide for this role family.",
    role_family_id: FAMILY_ID,
    publication_status: "published",
    published_at: PUBLISHED_AT,
    ...overrides,
  };
}

function createClient({ familyResult, guideResult, guideCount, familyError = null, guideError = null } = {}) {
  const calls = [];
  const client = {
    from(table) {
      const query = { table, selection: "", filters: [], orders: [] };
      query.select = (selection, options) => { query.selection = selection; query.selectOptions = options; return query; };
      query.eq = (column, value) => { query.filters.push(["eq", column, value]); return query; };
      query.not = (column, operator, value) => { query.filters.push(["not", column, operator, value]); return query; };
      query.order = (column, options) => { query.orders.push([column, options]); return query; };
      query.maybeSingle = async () => {
        calls.push({ ...query, filters: [...query.filters], orders: [...query.orders] });
        return { data: familyResult === undefined ? family() : familyResult, error: familyError };
      };
      query.limit = async (limit) => {
        calls.push({ ...query, filters: [...query.filters], orders: [...query.orders], limit });
        const rows = guideResult === undefined ? [guide()] : guideResult;
        return { data: rows, error: guideError, count: guideCount ?? rows.length };
      };
      return query;
    },
  };
  return { client, calls };
}

function loadHelper(client) {
  const source = readFileSync(resolve(process.cwd(), "lib/supabase/public-role-family.ts"), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const loadedModule = { exports: {} };
  const dependencies = {
    "server-only": {},
    "@/lib/career-guides": {
      isValidCareerGuideTimestamp: (value) => typeof value === "string" && !Number.isNaN(Date.parse(value)),
    },
    "@/lib/role-families": { isUuid: (value) => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value) },
    "@/lib/supabase/client": { supabase: client },
  };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports.fetchPublicRoleFamilyContext;
}

test("assigned job family loads up to three matching published guides and their exact total", async () => {
  const { client, calls } = createClient();
  const fetchContext = loadHelper(client);
  const result = await fetchContext(FAMILY_ID);

  assert.deepEqual(result, {
    id: FAMILY_ID,
    name: "Frontend Development",
    careerGuides: [{
      slug: "frontend-development",
      title: "Frontend Development Career Guide",
      shortDescription: "A practical guide for this role family.",
    }],
    careerGuideCount: 1,
  });
  assert.equal(calls[0].table, "role_families");
  assert.equal(calls[0].selection, "id, name");
  assert.deepEqual(calls[0].filters, [["eq", "id", FAMILY_ID]]);
  assert.equal(calls[1].table, "career_guides");
  assert.equal(calls[1].selection, "id, slug, title, short_description, role_family_id, publication_status, published_at");
  assert.deepEqual(calls[1].selectOptions, { count: "exact" });
  assert.deepEqual(calls[1].filters, [
    ["eq", "role_family_id", FAMILY_ID],
    ["eq", "publication_status", "published"],
    ["not", "published_at", "is", null],
  ]);
  assert.deepEqual(calls[1].orders, [
    ["published_at", { ascending: false }],
    ["id", { ascending: true }],
  ]);
  assert.equal(calls[1].limit, 3);
});

test("family without published guides has an empty guide list", async () => {
  const fetchContext = loadHelper(createClient({ guideResult: [] }).client);
  assert.deepEqual(await fetchContext(FAMILY_ID), {
    id: FAMILY_ID,
    name: "Frontend Development",
    careerGuides: [],
    careerGuideCount: 0,
  });
});

test("guide cards are limited to three while the exact family total is retained", async () => {
  const guides = [0, 1, 2].map((index) => guide({
    id: `e6712b61-6c95-4cc0-aef5-a29865a3f1a${index}`,
    slug: `frontend-guide-${index}`,
    title: `Frontend Guide ${index}`,
  }));
  const fetchContext = loadHelper(createClient({ guideResult: guides, guideCount: 8 }).client);
  const result = await fetchContext(FAMILY_ID);
  assert.equal(result.careerGuides.length, 3);
  assert.equal(result.careerGuideCount, 8);
});

test("unassigned or invalid family IDs do not trigger public queries", async () => {
  const { client, calls } = createClient();
  const fetchContext = loadHelper(client);
  assert.equal(await fetchContext(null), null);
  assert.equal(await fetchContext("not-a-uuid"), null);
  assert.equal(calls.length, 0);
});

test("published guide selection is newest-first with a stable ID tie-breaker and three-row limit", async () => {
  const newerGuide = guide({ id: "a6712b61-6c95-4cc0-aef5-a29865a3f1a4", slug: "frontend-new", published_at: "2026-11-28T10:30:00.000Z" });
  const olderGuide = guide({ id: "b6712b61-6c95-4cc0-aef5-a29865a3f1a4", slug: "frontend-old", published_at: "2026-11-20T10:30:00.000Z" });
  const { client, calls } = createClient({ guideResult: [newerGuide, olderGuide] });
  const result = await loadHelper(client)(FAMILY_ID);

  assert.equal(result.careerGuides[0].slug, "frontend-new");
  assert.deepEqual(calls[1].orders, [
    ["published_at", { ascending: false }],
    ["id", { ascending: true }],
  ]);
  assert.equal(calls[1].limit, 3);
});

test("unpublished, undated, and unrelated-family guides are rejected", async () => {
  for (const invalidGuide of [
    guide({ publication_status: "draft" }),
    guide({ published_at: null }),
    guide({ role_family_id: SECOND_FAMILY_ID }),
  ]) {
    const fetchContext = loadHelper(createClient({ guideResult: [invalidGuide] }).client);
    await assert.rejects(fetchContext(FAMILY_ID), /invalid record/i);
  }
});

test("family and guide query failures are surfaced", async () => {
  const familyFailure = loadHelper(createClient({ familyError: { message: "permission denied" } }).client);
  await assert.rejects(familyFailure(FAMILY_ID), /Unable to load the job Role Family: permission denied/);

  const guideFailure = loadHelper(createClient({ guideError: { message: "query failed" } }).client);
  await assert.rejects(guideFailure(FAMILY_ID), /Unable to load the Role Family Career Guide: query failed/);
});

test("job detail removes family links from the hero and shows related guides between description and eligibility", () => {
  const page = readFileSync(resolve(process.cwd(), "app/jobs/[slug]/page.tsx"), "utf8");
  assert.match(page, /job\.roleFamilyId\s*\?\s*await fetchPublicRoleFamilyContext/);
  assert.doesNotMatch(page, /roleFamily\.careerGuide\b/);
  assert.doesNotMatch(page, /Role Family <span[^>]*>\{roleFamily\.name\}/);
  const descriptionIndex = page.indexOf('aria-labelledby="description-heading"');
  const relatedGuidesIndex = page.indexOf('aria-labelledby="role-family-guides-heading"');
  const eligibilityIndex = page.indexOf('aria-labelledby="eligibility-heading"');
  assert.ok(descriptionIndex < relatedGuidesIndex && relatedGuidesIndex < eligibilityIndex);
  assert.match(page, /Prepare for this role/);
  assert.match(page, /roleFamily\.careerGuides\.map/);
  assert.match(page, /View all \{roleFamily\.careerGuideCount\}/);
  assert.match(page, /role_family=\$\{encodeURIComponent\(roleFamily\.id\)\}/);
});

test("job-detail query retains public eligibility and expiry filters", () => {
  const client = readFileSync(resolve(process.cwd(), "lib/supabase/client.ts"), "utf8");
  const detailQuery = client.slice(client.indexOf("export async function fetchPublicJobBySlug"));
  assert.match(detailQuery, /role_family_id/);
  assert.match(detailQuery, /\.eq\("publication_status", "published"\)/);
  assert.match(detailQuery, /\.eq\("verification_status", "verified"\)/);
  assert.match(detailQuery, /\.or\(`deadline\.is\.null,deadline\.gte\./);
  assert.match(detailQuery, /\.or\(`expires_at\.is\.null,expires_at\.gt\./);
});
