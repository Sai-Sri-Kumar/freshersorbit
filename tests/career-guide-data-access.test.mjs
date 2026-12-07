import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const roleFamilyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
const unregisteredRoleFamilyId = "33333333-4444-4555-8666-777777777777";
const roleFamily = {
  id: roleFamilyId,
  slug: "software-testing",
  name: "Software Testing",
  description: null,
  industry: "Technology",
  is_active: true,
  display_order: 0,
  created_at: "2026-11-21T00:00:00.000Z",
  updated_at: "2026-11-21T00:00:00.000Z",
};
const secondRoleFamilyId = "11111111-2222-4333-8444-555555555555";
const secondRoleFamily = { ...roleFamily, id: secondRoleFamilyId, slug: "quality-engineering", name: "Quality Engineering" };

const minimumContent = () => ({
  role_overview: {
    introduction: "QA engineers evaluate software quality.",
    subsections: [{ title: "Role overview", description: "QA engineers evaluate software quality." }],
  },
  skills_required: [{ category: "Testing", skills: ["Test design", "Bug reports", "Automation basics"] }],
  programming_languages_and_tools: { languages: ["JavaScript"], tools: [] },
  core_concepts: ["Test cases", "Regression", "Bug lifecycle"],
  practical_projects: [
    { title: "Test a demo app", description: "Write test cases." },
    { title: "Automate a form", description: "Automate form checks." },
  ],
  interview_preparation: ["Review basics.", "Practice scenarios.", "Explain projects."],
  interview_questions: [
    { question: "How test login?" },
    { question: "What is regression testing?" },
    { question: "How report a bug?" },
    { question: "How prioritize tests?" },
    { question: "What is smoke testing?" },
  ],
  resume_preparation: ["Describe projects.", "List skills.", "Check accuracy."],
  learning_roadmap: [
    { stage: "Foundations", steps: ["Learn test cases"] },
    { stage: "Practice", steps: ["Test an app"] },
    { stage: "Automation", steps: ["Automate a workflow"] },
  ],
  interview_checklist: ["Review testing foundations."],
  recommended_resources: [{ name: "Testing Guide", description: "A practical reference.", url: "https://example.com/testing" }],
  career_growth: { introduction: "QA careers can grow into quality leadership.", paths: ["QA Lead"], quick_advice: "Keep learning." },
  final_advice: "Practice with real examples.",
});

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

const publishedGuide = (overrides = {}) => ({
  id: "f4a51c38-2de3-42c9-9c84-4f6dff017017",
  title: "QA Engineer / Software Tester",
  slug: "qa-engineer-software-tester",
  role_family_id: roleFamilyId,
  role_family: "software-testing",
  short_description: "A guide for preparing for QA roles.",
  content: minimumContent(),
  content_version: 1,
  publication_status: "published",
  meta_title: null,
  meta_description: null,
  created_at: "2026-11-21T00:00:00.000Z",
  updated_at: "2026-11-21T00:00:00.000Z",
  published_at: "2026-11-21T00:00:00.000Z",
  ...overrides,
});

function createQueryClient(responses = {}) {
  const calls = [];
  const client = {
    auth: { getUser: async () => responses.userResult ?? { data: { user: { id: "admin-user" } }, error: null } },
    from(table) {
      const query = {
        table,
        filters: [],
        selection: "",
        action: "select",
        payload: undefined,
        select(selection) { this.selection = selection; this.filters.push(["select", selection]); return this; },
        eq(column, value) { this.filters.push(["eq", column, value]); return this; },
        not(column, operator, value) { this.filters.push(["not", column, operator, value]); return this; },
        order(column, options) { this.filters.push(["order", column, options]); return this; },
        insert(payload) { this.action = "insert"; this.payload = payload; return this; },
        update(payload) { this.action = "update"; this.payload = payload; return this; },
        async single() {
          calls.push({ table, selection: this.selection, filters: [...this.filters], action: this.action, payload: this.payload });
          const assignedFamily = this.payload?.role_family_id === secondRoleFamilyId ? secondRoleFamily : roleFamily;
          if (this.action === "insert") return responses.insertResult ?? { data: { ...this.payload, role_family: assignedFamily.slug }, error: null };
          if (this.action === "update") return responses.updateResult ?? { data: { ...publishedGuide(), ...this.payload, role_family: assignedFamily.slug }, error: null };
          return responses.singleResult ?? { data: publishedGuide(), error: null };
        },
        async maybeSingle() {
          calls.push({ table, selection: this.selection, filters: [...this.filters], action: "maybeSingle", payload: this.payload });
          if (table === "admin_users") return responses.membershipResult ?? { data: { id: "admin-user" }, error: null };
          if (table === "role_families") {
            const selectedId = this.filters.find(([method, column]) => method === "eq" && column === "id")?.[2];
            const familyData = responses.roleFamilyResults?.[selectedId] ?? (
              selectedId === roleFamilyId ? roleFamily : selectedId === secondRoleFamilyId ? secondRoleFamily : null
            );
            return { data: familyData, error: responses.roleFamilyError ?? null };
          }
          return responses.singleResult ?? { data: publishedGuide(), error: null };
        },
        then(resolve, reject) {
          calls.push({ table, selection: this.selection, filters: [...this.filters], action: "then" });
          const result = responses.listResult ?? { data: [publishedGuide()], error: null };
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return { client, calls };
}

function loadCareerGuideService(publicClient, adminClient) {
  return loadTypeScriptModule("lib/supabase/career-guides.ts", {
    "server-only": {},
    "@/lib/supabase/client": { supabase: publicClient },
    "@/lib/supabase/server": { createAppServerClient: async () => adminClient },
    "@/lib/career-guides": loadTypeScriptModule("lib/career-guides.ts"),
    "@/lib/role-families": loadTypeScriptModule("lib/role-families.ts"),
  });
}

const writeInput = (overrides = {}) => ({
  title: "QA Engineer Guide",
  slug: "qa-engineer-guide",
  role_family_id: roleFamilyId,
  short_description: "A guide for QA roles.",
  content: minimumContent(),
  publication_status: "draft",
  meta_title: null,
  meta_description: null,
  ...overrides,
});

test("public list and slug queries request published, timestamped guides only", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);
  const guides = await service.fetchPublishedCareerGuides();
  const bySlug = await service.fetchPublishedCareerGuideBySlug("qa-engineer-software-tester");

  assert.equal(guides.length, 1);
  assert.equal(bySlug.slug, "qa-engineer-software-tester");
  const publicCalls = calls.filter(({ table }) => table === "career_guides");
  assert.equal(publicCalls.length, 2);
  for (const call of publicCalls) {
    assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
    assert.ok(call.filters.some(([method, column, operator]) => method === "not" && column === "published_at" && operator === "is"));
    assert.doesNotMatch(call.selection.toLowerCase(), /select\s+\*/);
  }
});

test("public directory query selects card metadata only and excludes returned drafts", async () => {
  const draft = publishedGuide({ publication_status: "draft", published_at: null });
  const { client, calls } = createQueryClient({
    listResult: { data: [publishedGuide(), draft], error: null },
  });
  const service = loadCareerGuideService(client, client);
  const guides = await service.fetchPublishedCareerGuideDirectoryEntries();

  assert.equal(guides.length, 1);
  assert.equal(guides[0].slug, publishedGuide().slug);
  const call = calls.find(({ table, selection }) => table === "career_guides_public" && selection.includes("short_description"));
  assert.ok(call);
  assert.doesNotMatch(call.selection, /\bcontent\b/i);
  assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
  assert.ok(call.filters.some(([method, column, operator]) => method === "not" && column === "published_at" && operator === "is"));
});

test("guide sitemap query returns only valid published guide slugs without selecting JSONB content", async () => {
  const draft = publishedGuide({ publication_status: "draft", published_at: null });
  const { client, calls } = createQueryClient({ listResult: { data: [publishedGuide(), draft], error: null } });
  const service = loadCareerGuideService(client, client);

  assert.deepEqual(await service.fetchPublishedCareerGuideSitemapEntries(), [
    { slug: publishedGuide().slug, updated_at: publishedGuide().updated_at },
  ]);
  const call = calls.find(({ table }) => table === "career_guides_public");
  assert.doesNotMatch(call.selection, /\bcontent\b/i);
  assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
});

test("public directory preserves empty results and reports null responses or Supabase errors", async () => {
  const empty = createQueryClient({ listResult: { data: [], error: null } });
  const emptyService = loadCareerGuideService(empty.client, empty.client);
  assert.deepEqual(await emptyService.fetchPublishedCareerGuideDirectoryEntries(), []);

  const nullResult = createQueryClient({ listResult: { data: null, error: null } });
  const nullService = loadCareerGuideService(nullResult.client, nullResult.client);
  await assert.rejects(nullService.fetchPublishedCareerGuideDirectoryEntries(), /returned no list data/);

  const queryFailure = createQueryClient({ listResult: { data: null, error: { message: "database unavailable" } } });
  const queryFailureService = loadCareerGuideService(queryFailure.client, queryFailure.client);
  await assert.rejects(queryFailureService.fetchPublishedCareerGuideDirectoryEntries(), /database unavailable/);
});

test("public access fails closed if a draft is returned despite query filters", async () => {
  const draft = publishedGuide({ publication_status: "draft", published_at: null, content: {} });
  const { client } = createQueryClient({ listResult: { data: [draft], error: null }, singleResult: { data: draft, error: null } });
  const service = loadCareerGuideService(client, client);
  assert.deepEqual(await service.fetchPublishedCareerGuides(), []);
  assert.equal(await service.fetchPublishedCareerGuideBySlug("qa-engineer-software-tester"), null);
});

test("admin reads verify session and admin_users membership before guide access", async () => {
  const publicClient = createQueryClient().client;
  const { client: adminClient, calls } = createQueryClient();
  const service = loadCareerGuideService(publicClient, adminClient);

  assert.equal((await service.fetchCareerGuideByIdForAdmin(publishedGuide().id)).id, publishedGuide().id);
  const guides = await service.fetchAllCareerGuidesForAdmin();
  assert.equal(guides.length, 1);
  assert.ok(calls.some(({ table }) => table === "admin_users"));
  assert.ok(calls.filter(({ table }) => table === "career_guides").length >= 2);
});

test("unauthenticated and non-admin users cannot reach admin guide queries", async () => {
  for (const authResponse of [
    { userResult: { data: { user: null }, error: null } },
    { membershipResult: { data: null, error: null } },
  ]) {
    const publicClient = createQueryClient().client;
    const { client, calls } = createQueryClient(authResponse);
    const service = loadCareerGuideService(publicClient, client);
    await assert.rejects(service.fetchAllCareerGuidesForAdmin(), /Authentication|Admin authorization/);
    assert.equal(calls.some(({ table }) => table === "career_guides"), false);
  }
});

test("admin reads fail closed on auth and membership errors before guide queries", async () => {
  const failureCases = [
    {
      response: { userResult: { data: { user: { id: "admin-user" } }, error: { message: "auth backend unavailable" } } },
      message: /Unable to verify admin session/,
    },
    {
      response: { membershipResult: { data: null, error: { message: "membership query failed" } } },
      message: /Unable to verify admin membership/,
    },
  ];

  for (const { response, message } of failureCases) {
    const publicClient = createQueryClient().client;
    const { client, calls } = createQueryClient(response);
    const service = loadCareerGuideService(publicClient, client);

    await assert.rejects(service.fetchCareerGuideByIdForAdmin(publishedGuide().id), message);
    assert.equal(calls.some(({ table }) => table === "career_guides"), false);
  }
});

test("admin reads reject a missing user and absent membership before guide queries", async () => {
  const failureCases = [
    { response: { userResult: { data: { user: null }, error: null } }, message: /Authentication is required/ },
    { response: { membershipResult: { data: null, error: null } }, message: /Admin authorization is required/ },
  ];

  for (const { response, message } of failureCases) {
    const publicClient = createQueryClient().client;
    const { client, calls } = createQueryClient(response);
    const service = loadCareerGuideService(publicClient, client);

    await assert.rejects(service.fetchAllCareerGuidesForAdmin(), message);
    assert.equal(calls.some(({ table }) => table === "career_guides"), false);
  }
});

test("public and admin list queries reject null data without an error", async () => {
  const publicClient = createQueryClient({ listResult: { data: null, error: null } }).client;
  const adminClient = createQueryClient({ listResult: { data: null, error: null } }).client;
  const service = loadCareerGuideService(publicClient, adminClient);

  await assert.rejects(service.fetchPublishedCareerGuides(), /returned no list data/);
  await assert.rejects(service.fetchAllCareerGuidesForAdmin(), /returned no list data/);
});

test("public and admin list queries preserve legitimate empty results", async () => {
  const emptyResult = { data: [], error: null };
  const publicClient = createQueryClient({ listResult: emptyResult }).client;
  const adminClient = createQueryClient({ listResult: emptyResult }).client;
  const service = loadCareerGuideService(publicClient, adminClient);

  assert.deepEqual(await service.fetchPublishedCareerGuides(), []);
  assert.deepEqual(await service.fetchAllCareerGuidesForAdmin(), []);
});

test("invalid guide UUIDs and slugs return null without issuing data queries", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);
  assert.equal(await service.fetchPublishedCareerGuideBySlug("../draft"), null);
  assert.equal(await service.fetchCareerGuideByIdForAdmin("not-a-uuid"), null);
  assert.equal(calls.length, 0);
});

test("data access surfaces query errors and malformed records", async () => {
  const queryErrorClient = createQueryClient({ listResult: { data: null, error: { message: "permission denied" } } });
  const queryErrorService = loadCareerGuideService(queryErrorClient.client, queryErrorClient.client);
  await assert.rejects(queryErrorService.fetchPublishedCareerGuides(), /permission denied/);

  const malformedClient = createQueryClient({ listResult: { data: [publishedGuide({ content: [] })], error: null } });
  const malformedService = loadCareerGuideService(malformedClient.client, malformedClient.client);
  await assert.rejects(malformedService.fetchPublishedCareerGuides(), /Invalid Career Guide record/);
});

test("admin creates a validated draft and publishes only with publication readiness", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);

  const draft = await service.createCareerGuideForAdmin(writeInput());
  assert.equal(draft.publication_status, "draft");
  assert.equal(draft.published_at, null);
  const insertCall = calls.find(({ action }) => action === "insert");
  assert.ok(insertCall);
  assert.equal(insertCall.payload.publication_status, "draft");
  assert.equal(insertCall.payload.content_version, 1);
  assert.ok(insertCall.payload.created_at);

  const published = await service.createCareerGuideForAdmin(writeInput({ publication_status: "published" }));
  assert.equal(published.publication_status, "published");
  assert.ok(published.published_at);
  assert.equal(calls.filter(({ action }) => action === "insert").length, 2);
});

test("invalid content and incomplete publication are rejected before inserting", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);

  await assert.rejects(
    service.createCareerGuideForAdmin(writeInput({ content: { skills_required: "not-an-array" } })),
    (error) => error.name === "CareerGuideInputError" && Boolean(error.fieldErrors["content.skills_required"]),
  );
  await assert.rejects(
    service.createCareerGuideForAdmin(writeInput({
      publication_status: "published",
      short_description: " ",
      content: { role_overview: { introduction: "", subsections: [] } },
    })),
    (error) => error.name === "CareerGuideInputError"
      && Boolean(error.fieldErrors.short_description)
      && Boolean(error.fieldErrors["content.role_overview.subsections"]),
  );
  assert.equal(calls.some(({ action }) => action === "insert"), false);
});

test("Career Guide creation requires a valid, existing active family UUID", async () => {
  const invalidId = createQueryClient();
  const invalidService = loadCareerGuideService(invalidId.client, invalidId.client);
  await assert.rejects(
    invalidService.createCareerGuideForAdmin(writeInput({ role_family_id: "software-testing" })),
    (error) => error.name === "CareerGuideInputError" && Boolean(error.fieldErrors.role_family_id),
  );
  assert.equal(invalidId.calls.some(({ action }) => action === "insert"), false);

  const missingFamily = createQueryClient();
  const missingService = loadCareerGuideService(missingFamily.client, missingFamily.client);
  await assert.rejects(
    missingService.createCareerGuideForAdmin(writeInput({ role_family_id: unregisteredRoleFamilyId })),
    (error) => error.name === "CareerGuideInputError" && /does not exist/.test(error.fieldErrors.role_family_id),
  );
  assert.equal(missingFamily.calls.some(({ action }) => action === "insert"), false);

  const inactiveFamily = createQueryClient({ roleFamilyResults: { [roleFamilyId]: { ...roleFamily, is_active: false } } });
  const inactiveService = loadCareerGuideService(inactiveFamily.client, inactiveFamily.client);
  await assert.rejects(
    inactiveService.createCareerGuideForAdmin(writeInput()),
    (error) => error.name === "CareerGuideInputError" && /inactive/i.test(error.fieldErrors.role_family_id),
  );
  assert.equal(inactiveFamily.calls.some(({ action }) => action === "insert"), false);
});

test("create writes role_family_id and never trusts or sends the legacy role_family slug", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);
  const created = await service.createCareerGuideForAdmin(writeInput({ role_family: "forged-client-value" }));
  const insert = calls.find(({ action }) => action === "insert");

  assert.equal(insert.payload.role_family_id, roleFamilyId);
  assert.equal(Object.hasOwn(insert.payload, "role_family"), false);
  assert.equal(created.role_family, roleFamily.slug, "database trigger supplies the legacy slug in the returned row");
});

test("multiple guides may share a Role Family while unique slugs remain enforced", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);
  const first = await service.createCareerGuideForAdmin(writeInput({ slug: "qa-guide-one" }));
  const second = await service.createCareerGuideForAdmin(writeInput({ slug: "qa-guide-two" }));

  assert.notEqual(first.id, second.id);
  assert.equal(calls.filter(({ action }) => action === "insert").length, 2);
  assert.ok(calls.filter(({ action }) => action === "insert").every(({ payload }) => payload.role_family_id === roleFamilyId));

  const duplicateSlug = createQueryClient({ insertResult: { data: null, error: { code: "23505", message: "duplicate key violates career_guides_slug_key" } } });
  const duplicateService = loadCareerGuideService(duplicateSlug.client, duplicateSlug.client);
  await assert.rejects(duplicateService.createCareerGuideForAdmin(writeInput()), /slug already exists/);
});

test("publication minima reject create before insert while incomplete drafts remain saveable", async () => {
  const { client, calls } = createQueryClient();
  const service = loadCareerGuideService(client, client);

  await assert.rejects(
    service.createCareerGuideForAdmin(writeInput({ publication_status: "published", content: {
      role_overview: { subsections: [{ title: "QA overview", description: "QA overview" }] },
    } })),
    (error) => error.name === "CareerGuideInputError"
      && Boolean(error.fieldErrors["content.skills_required"])
      && Boolean(error.fieldErrors["content.learning_roadmap"]),
  );
  assert.equal(calls.some(({ action }) => action === "insert"), false);

  const draft = await service.createCareerGuideForAdmin(writeInput({ content: {} }));
  assert.equal(draft.publication_status, "draft");
  assert.equal(draft.published_at, null);
  assert.equal(calls.filter(({ action }) => action === "insert").length, 1);
});

test("updates explicitly set updated_at and preserve an existing publication timestamp", async () => {
  const existing = publishedGuide({ published_at: "2026-11-20T12:00:00.000Z" });
  const { client, calls } = createQueryClient({ singleResult: { data: existing, error: null } });
  const service = loadCareerGuideService(client, client);
  const updated = await service.updateCareerGuideForAdmin(existing.id, writeInput({
    title: "Updated QA Guide",
    publication_status: "published",
  }));

  const updateCall = calls.find(({ action }) => action === "update");
  assert.ok(updateCall);
  assert.equal(updateCall.payload.updated_at, updated.updated_at);
  assert.ok(Number.isFinite(Date.parse(updateCall.payload.updated_at)));
  assert.equal(updateCall.payload.published_at, existing.published_at);
  assert.equal(updated.title, "Updated QA Guide");
});

test("edit preserves an omitted existing UUID and ignores stale legacy slug payloads", async () => {
  const existing = publishedGuide({ role_family_id: roleFamilyId, role_family: "software-testing" });
  const { client, calls } = createQueryClient({ singleResult: { data: existing, error: null } });
  const service = loadCareerGuideService(client, client);
  const updated = await service.updateCareerGuideForAdmin(existing.id, writeInput({ role_family_id: undefined, role_family: "forged-client-value" }));
  const update = calls.find(({ action }) => action === "update");

  assert.equal(update.payload.role_family_id, roleFamilyId);
  assert.equal(Object.hasOwn(update.payload, "role_family"), false);
  assert.equal(updated.role_family, roleFamily.slug);
});

test("edit permits an unchanged inactive family and switching to an active family, but rejects clearing", async () => {
  const inactive = { ...roleFamily, is_active: false };
  const existing = publishedGuide({ role_family_id: roleFamilyId });
  const unchangedClient = createQueryClient({
    singleResult: { data: existing, error: null },
    roleFamilyResults: { [roleFamilyId]: inactive },
  });
  const unchangedService = loadCareerGuideService(unchangedClient.client, unchangedClient.client);
  const unchanged = await unchangedService.updateCareerGuideForAdmin(existing.id, writeInput({ role_family_id: undefined }));
  assert.equal(unchanged.role_family_id, roleFamilyId);
  assert.equal(unchangedClient.calls.find(({ action }) => action === "update").payload.role_family_id, roleFamilyId);

  const switchedClient = createQueryClient({ singleResult: { data: existing, error: null } });
  const switchedService = loadCareerGuideService(switchedClient.client, switchedClient.client);
  const switched = await switchedService.updateCareerGuideForAdmin(existing.id, writeInput({ role_family_id: secondRoleFamilyId }));
  assert.equal(switched.role_family_id, secondRoleFamilyId);
  assert.equal(switchedClient.calls.find(({ action }) => action === "update").payload.role_family_id, secondRoleFamilyId);

  const clearClient = createQueryClient({ singleResult: { data: existing, error: null } });
  const clearService = loadCareerGuideService(clearClient.client, clearClient.client);
  await assert.rejects(
    clearService.updateCareerGuideForAdmin(existing.id, writeInput({ role_family_id: null })),
    (error) => error.name === "CareerGuideInputError" && Boolean(error.fieldErrors.role_family_id),
  );
  assert.equal(clearClient.calls.some(({ action }) => action === "update"), false);
});

test("publishing an existing draft assigns a new published_at timestamp", async () => {
  const draft = publishedGuide({
    publication_status: "draft",
    published_at: null,
    short_description: "",
    content: {},
  });
  const { client, calls } = createQueryClient({ singleResult: { data: draft, error: null } });
  const service = loadCareerGuideService(client, client);

  const updated = await service.updateCareerGuideForAdmin(draft.id, writeInput({ publication_status: "published" }));
  const updateCall = calls.find(({ action }) => action === "update");
  assert.ok(updateCall);
  assert.equal(updateCall.payload.publication_status, "published");
  assert.ok(Number.isFinite(Date.parse(updateCall.payload.published_at)));
  assert.equal(updated.published_at, updateCall.payload.published_at);
});

test("invalid published-guide update is rejected before an update query executes", async () => {
  const existing = publishedGuide();
  const { client, calls } = createQueryClient({ singleResult: { data: existing, error: null } });
  const service = loadCareerGuideService(client, client);

  await assert.rejects(
    service.updateCareerGuideForAdmin(existing.id, writeInput({ publication_status: "published", content: {
      role_overview: { subsections: [{ title: "QA overview", description: "QA overview" }] },
    } })),
    (error) => error.name === "CareerGuideInputError"
      && Boolean(error.fieldErrors["content.skills_required"])
      && Boolean(error.fieldErrors["content.role_overview"]) === false,
  );
  assert.equal(calls.some(({ action }) => action === "update"), false);
});

test("unpublishing clears published_at", async () => {
  const existing = publishedGuide();
  const { client, calls } = createQueryClient({ singleResult: { data: existing, error: null } });
  const service = loadCareerGuideService(client, client);
  const updated = await service.updateCareerGuideForAdmin(existing.id, writeInput({ publication_status: "draft" }));

  const updateCall = calls.find(({ action }) => action === "update");
  assert.equal(updateCall.payload.publication_status, "draft");
  assert.equal(updateCall.payload.published_at, null);
  assert.equal(updated.published_at, null);
});

test("duplicate slug errors are reported without inventing a family uniqueness rule", async () => {
  const { client } = createQueryClient({ insertResult: { data: null, error: { code: "23505", message: "duplicate key violates career_guides_slug_key" } } });
  const service = loadCareerGuideService(client, client);
  await assert.rejects(service.createCareerGuideForAdmin(writeInput()), /slug already exists/);
});

test("duplicate slug errors during update are reported clearly", async () => {
  const existing = publishedGuide();
  const { client } = createQueryClient({
    singleResult: { data: existing, error: null },
    updateResult: { data: null, error: { code: "23505", message: "duplicate key violates career_guides_slug_key" } },
  });
  const service = loadCareerGuideService(client, client);
  await assert.rejects(
    service.updateCareerGuideForAdmin(existing.id, writeInput({ publication_status: "published" })),
    /slug already exists/,
  );
});

test("admin writes fail closed for unauthenticated and non-admin users", async () => {
  for (const response of [
    { userResult: { data: { user: null }, error: null } },
    { membershipResult: { data: null, error: null } },
  ]) {
    const { client, calls } = createQueryClient(response);
    const service = loadCareerGuideService(client, client);
    await assert.rejects(service.createCareerGuideForAdmin(writeInput()));
    assert.equal(calls.some(({ table }) => table === "career_guides"), false);
  }
});

test("Supabase create and update failures are surfaced without a success result", async () => {
  const createFailure = createQueryClient({ insertResult: { data: null, error: { code: "42501", message: "row-level security denied" } } });
  const createService = loadCareerGuideService(createFailure.client, createFailure.client);
  await assert.rejects(createService.createCareerGuideForAdmin(writeInput()), /Unable to create Career Guide: row-level security denied/);

  const updateFailure = createQueryClient({
    singleResult: { data: publishedGuide(), error: null },
    updateResult: { data: null, error: { code: "42501", message: "row-level security denied" } },
  });
  const updateService = loadCareerGuideService(updateFailure.client, updateFailure.client);
  await assert.rejects(updateService.updateCareerGuideForAdmin(publishedGuide().id, writeInput({ publication_status: "published" })), /Unable to update Career Guide: row-level security denied/);
});
