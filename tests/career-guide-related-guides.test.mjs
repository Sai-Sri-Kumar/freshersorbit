import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
const otherFamilyId = "11111111-2222-4333-8444-555555555555";
const currentGuideId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function guide(id, overrides = {}) {
  return {
    id,
    title: `Guide ${id.slice(0, 4)}`,
    slug: `guide-${id.slice(0, 4)}`,
    role_family_id: familyId,
    role_family: "software-testing",
    short_description: "A public guide description.",
    published_at: "2026-11-21T00:00:00.000Z",
    publication_status: "published",
    ...overrides,
  };
}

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

function createPublicClient(data = [], error = null) {
  const calls = [];
  return {
    calls,
    from(table) {
      const query = { table, selection: "", filters: [], orderBy: [], requestedLimit: null };
      const record = () => calls.push({
        table: query.table,
        selection: query.selection,
        filters: [...query.filters],
        orderBy: [...query.orderBy],
        requestedLimit: query.requestedLimit,
      });
      query.select = (value) => { query.selection = value; return query; };
      query.eq = (column, value) => { query.filters.push(["eq", column, value]); return query; };
      query.neq = (column, value) => { query.filters.push(["neq", column, value]); return query; };
      query.not = (column, operator, value) => { query.filters.push(["not", column, operator, value]); return query; };
      query.order = (column, options) => { query.orderBy.push([column, options]); return query; };
      query.limit = (value) => { query.requestedLimit = value; return query; };
      query.then = (resolve, reject) => {
        record();
        return Promise.resolve({ data, error }).then(resolve, reject);
      };
      return query;
    },
  };
}

function loadService(client) {
  return loadTypeScriptModule("lib/supabase/career-guides.ts", {
    "server-only": {},
    "@/lib/supabase/client": { supabase: client },
    "@/lib/supabase/server": { createAppServerClient: async () => client },
    "@/lib/career-guides": loadTypeScriptModule("lib/career-guides.ts"),
    "@/lib/role-families": loadTypeScriptModule("lib/role-families.ts"),
  });
}

test("related guides match exact family IDs and exclude self, drafts, and missing publication dates", async () => {
  const matching = guide("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  const candidates = [
    matching,
    guide(currentGuideId),
    guide("cccccccc-cccc-4ccc-8ccc-cccccccccccc", { role_family_id: otherFamilyId }),
    guide("dddddddd-dddd-4ddd-8ddd-dddddddddddd", { publication_status: "draft" }),
    guide("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", { published_at: null }),
  ];
  const client = createPublicClient(candidates);
  const result = await loadService(client).fetchPublishedCareerGuidesForRoleFamily(familyId, currentGuideId);

  assert.deepEqual(result.map(({ id }) => id), [matching.id]);
  const [query] = client.calls;
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === familyId));
  assert.ok(query.filters.some(([method, column, value]) => method === "neq" && column === "id" && value === currentGuideId));
  assert.ok(query.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
  assert.ok(query.filters.some(([method, column, operator]) => method === "not" && column === "published_at" && operator === "is"));
  assert.deepEqual(query.orderBy, [
    ["published_at", { ascending: false }],
    ["id", { ascending: true }],
  ]);
  assert.equal(query.requestedLimit, 4);
});

test("null Role Family and no matches return no related guides, and null family performs no query", async () => {
  const client = createPublicClient([]);
  const service = loadService(client);

  assert.deepEqual(await service.fetchPublishedCareerGuidesForRoleFamily(null, currentGuideId), []);
  assert.equal(client.calls.length, 0);
  assert.deepEqual(await service.fetchPublishedCareerGuidesForRoleFamily(familyId, currentGuideId), []);
  assert.equal(client.calls.length, 1);
});

test("related guide results are capped at four", async () => {
  const candidates = Array.from({ length: 6 }, (_, index) => {
    const number = String(index + 1).padStart(8, "0");
    return guide(`${number}-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);
  });
  const client = createPublicClient(candidates);
  const result = await loadService(client).fetchPublishedCareerGuidesForRoleFamily(familyId, currentGuideId, 20);

  assert.equal(client.calls[0].requestedLimit, 4);
  assert.equal(result.length, 4);
});

test("related guide query errors are surfaced", async () => {
  const client = createPublicClient(null, { message: "role family query failed" });
  await assert.rejects(
    loadService(client).fetchPublishedCareerGuidesForRoleFamily(familyId, currentGuideId),
    /Unable to load related Career Guides: role family query failed/,
  );
});

test("guide detail uses role_family_id and guide ID without arbitrary directory fallback", () => {
  const source = readFileSync(resolve(process.cwd(), "app/career-guides/[slug]/page.tsx"), "utf8");
  assert.match(source, /fetchPublishedCareerGuidesForRoleFamily\(guide\.role_family_id, guide\.id\)/);
  assert.match(source, /guide\.role_family_id\s*\?/);
  assert.doesNotMatch(source, /fetchPublishedCareerGuideDirectoryEntries\(\)/);
  assert.doesNotMatch(source, /allGuideEntries\.filter/);
});
