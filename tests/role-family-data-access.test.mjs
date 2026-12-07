import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const UUID = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";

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

const family = (overrides = {}) => ({
  id: UUID,
  slug: "software-testing",
  name: "Software Testing",
  description: null,
  industry: null,
  is_active: true,
  display_order: 0,
  created_at: "2026-11-27T00:00:00.000Z",
  updated_at: "2026-11-27T00:00:00.000Z",
  ...overrides,
});

function createClient(options = {}) {
  const calls = [];
  const client = {
    auth: { getUser: async () => options.userResult ?? { data: { user: { id: "admin-1" } }, error: null } },
    from(table) {
      const query = { table, action: "select", selection: "", payload: undefined, filters: [] };
      query.select = (selection) => { query.selection = selection; return query; };
      query.eq = (column, value) => { query.filters.push([column, value]); return query; };
      query.order = (column, value) => { query.filters.push(["order", column, value]); return query; };
      query.insert = (payload) => { query.action = "insert"; query.payload = payload; return query; };
      query.update = (payload) => { query.action = "update"; query.payload = payload; return query; };
      query.maybeSingle = async () => {
        calls.push({ ...query, filters: [...query.filters] });
        if (table === "admin_users") return options.membershipResult ?? { data: { id: "admin-1" }, error: null };
        return options.singleResult ?? { data: family(), error: null };
      };
      query.single = async () => {
        calls.push({ ...query, filters: [...query.filters] });
        return options.writeResult ?? { data: family(query.payload && query.action !== "select" ? query.payload : {}), error: null };
      };
      query.then = (resolvePromise, rejectPromise) => {
        calls.push({ ...query, filters: [...query.filters] });
        const result = options.listResults?.[table] ?? {
          data: table === "role_family_usage_counts"
            ? [{ role_family_id: UUID, job_count: 0, career_guide_count: 0 }]
            : [family()],
          error: null,
        };
        return Promise.resolve(result).then(resolvePromise, rejectPromise);
      };
      return query;
    },
  };
  const loadedService = loadTypeScriptModule("lib/supabase/role-families.ts", {
    "server-only": {},
    "@/lib/supabase/server": { createAppServerClient: async () => client },
    "@/lib/role-families": loadTypeScriptModule("lib/role-families.ts"),
  });
  return { service: loadedService, calls };
}

const input = (overrides = {}) => ({
  name: "Software Testing",
  slug: "software-testing",
  description: null,
  industry: null,
  is_active: true,
  display_order: 0,
  ...overrides,
});

test("admin data access fails closed when getUser returns an error", async () => {
  const { service, calls } = createClient({ userResult: { data: { user: null }, error: { message: "auth failed" } } });
  await assert.rejects(service.createRoleFamilyForAdmin(input()), /admin session/i);
  assert.equal(calls.some((call) => call.table === "role_families" && call.action === "insert"), false);
});

test("admin data access fails closed when there is no user", async () => {
  const { service, calls } = createClient({ userResult: { data: { user: null }, error: null } });
  await assert.rejects(service.createRoleFamilyForAdmin(input()), /sign in/i);
  assert.equal(calls.some((call) => call.table === "role_families" && call.action === "insert"), false);
});

test("admin data access fails closed when membership query errors or returns no member", async () => {
  for (const membershipResult of [
    { data: null, error: { message: "membership query failed" } },
    { data: null, error: null },
  ]) {
    const { service, calls } = createClient({ membershipResult });
    await assert.rejects(service.updateRoleFamilyForAdmin(UUID, input()), /admin|administrator|authorized/i);
    assert.equal(calls.some((call) => call.table === "role_families"), false);
  }
});

test("usage count errors remain unavailable rather than becoming zero", async () => {
  const { service } = createClient({ listResults: {
    role_family_usage_counts: { data: null, error: { message: "view denied" } },
  } });
  const result = await service.fetchRoleFamilyManagementDataForAdmin();
  assert.match(result.usageError, /usage counts/i);
  assert.equal(result.families[0].job_count, null);
  assert.equal(result.families[0].career_guide_count, null);
});

test("genuine zero counts from the usage view are retained", async () => {
  const { service } = createClient();
  const result = await service.fetchRoleFamilyManagementDataForAdmin();
  assert.equal(result.usageError, null);
  assert.equal(result.families[0].job_count, 0);
  assert.equal(result.families[0].career_guide_count, 0);
});

test("create and update use authenticated role-family table writes", async () => {
  const createdClient = createClient();
  await createdClient.service.createRoleFamilyForAdmin(input({ slug: "qa-engineer" }));
  const createCall = createdClient.calls.find((call) => call.table === "role_families" && call.action === "insert");
  assert.equal(createCall.payload.slug, "qa-engineer");

  const updateClient = createClient();
  await updateClient.service.updateRoleFamilyForAdmin(UUID, input({ name: "QA Engineering" }));
  const updateCall = updateClient.calls.find((call) => call.table === "role_families" && call.action === "update");
  assert.deepEqual(updateCall.payload, input({ name: "QA Engineering" }));
  assert.ok(updateCall.filters.some(([column, value]) => column === "id" && value === UUID));
});

test("unique slug conflict becomes a clear field validation error", async () => {
  const { service } = createClient({ writeResult: { data: null, error: { code: "23505", constraint: "role_families_slug_key" } } });
  await assert.rejects(service.createRoleFamilyForAdmin(input()), (error) => {
    assert.equal(error.name, "RoleFamilyInputError");
    assert.match(error.fieldErrors.slug, /already exists/i);
    return true;
  });
});

test("activation and deactivation update only the active flag; no delete API exists", async () => {
  const { service, calls } = createClient();
  await service.setRoleFamilyActiveForAdmin(UUID, false);
  await service.setRoleFamilyActiveForAdmin(UUID, true);
  const updateCalls = calls.filter((call) => call.table === "role_families" && call.action === "update");
  assert.deepEqual(updateCalls.map((call) => call.payload), [{ is_active: false }, { is_active: true }]);
  assert.equal(typeof service.deleteRoleFamilyForAdmin, "undefined");
  assert.equal(calls.some((call) => call.action === "delete"), false);
});
