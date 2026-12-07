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

function createAdminClient({ insertError } = {}) {
  const calls = [];
  const familyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
  const family = {
    id: familyId,
    slug: "software-testing",
    name: "Software Testing",
    description: null,
    industry: "Technology",
    is_active: true,
    display_order: 0,
    created_at: "2026-11-21T00:00:00.000Z",
    updated_at: "2026-11-21T00:00:00.000Z",
  };
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: "admin-user" } }, error: null }) },
    from(table) {
      const query = {
        action: "select",
        payload: undefined,
        select() { return this; },
        eq() { return this; },
        insert(payload) { this.action = "insert"; this.payload = payload; return this; },
        async maybeSingle() {
          calls.push({ table, action: "maybeSingle" });
          return { data: table === "admin_users" ? { id: "admin-user" } : family, error: null };
        },
        async single() {
          calls.push({ table, action: this.action, payload: this.payload });
          if (this.action === "insert" && insertError) return { data: null, error: insertError };
          return { data: this.action === "insert" ? { ...this.payload, role_family: family.slug } : this.payload, error: null };
        },
      };
      return query;
    },
  };
  return { client, calls, familyId };
}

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

function loadAction(client) {
  const careerGuideTypes = loadTypeScriptModule("lib/career-guides.ts");
  const roleFamilyTypes = loadTypeScriptModule("lib/role-families.ts");
  const service = loadTypeScriptModule("lib/supabase/career-guides.ts", {
    "server-only": {},
    "@/lib/supabase/client": { supabase: null },
    "@/lib/supabase/server": { createAppServerClient: async () => client },
    "@/lib/career-guides": careerGuideTypes,
    "@/lib/role-families": roleFamilyTypes,
  });
  const revalidated = [];
  const actions = loadTypeScriptModule("app/admin/career-guides/actions.ts", {
    "next/cache": { revalidatePath: (path) => revalidated.push(path) },
    "@/lib/career-guides": careerGuideTypes,
    "@/lib/supabase/career-guides": service,
  });
  return { actions, revalidated };
}

function formData({ content, publicationStatus = "draft", extraField } = {}) {
  const data = new FormData();
  data.set("title", "QA Engineer Guide");
  data.set("slug", "qa-engineer-guide");
  data.set("role_family_id", "9ddd2874-6414-4def-9c6b-e51f9e73cc05");
  // Stale legacy form values are accepted for compatibility but ignored by the write layer.
  data.set("role_family", "client-supplied-untrusted-slug");
  data.set("short_description", "A guide for QA roles.");
  data.set("meta_title", "");
  data.set("meta_description", "");
  data.set("publication_status", publicationStatus);
  data.set("content", typeof content === "string" ? content : JSON.stringify(content ?? minimumContent()));
  if (extraField) data.set(extraField, "unexpected");
  return data;
}

test("direct Server Action submission with malformed JSON returns an error before database access", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const submission = formData({ content: "{bad json" });

  const result = await actions.saveCareerGuide(submission);
  assert.equal(result.ok, false);
  assert.match(result.error, /malformed/);
  assert.equal(calls.length, 0);
});

test("direct Server Action submission with unsupported status fails validation before insert", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const result = await actions.saveCareerGuide(formData({ publicationStatus: "archived" }));

  assert.equal(result.ok, false);
  assert.ok(result.fieldErrors.publication_status);
  assert.equal(calls.some(({ action }) => action === "insert"), false);
});

test("crafted Server Action publish with incomplete content returns all section errors before insert", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const result = await actions.saveCareerGuide(formData({
    publicationStatus: "published",
    content: {
      role_overview: { subsections: [{ title: "QA overview", description: "QA overview" }] },
      skills_required: [{ category: "Testing", skills: ["One", "Two", "Three"] }],
    },
  }));

  assert.equal(result.ok, false);
  assert.match(result.error, /correct the Career Guide fields/i);
  for (const key of ["content.programming_languages_and_tools", "content.core_concepts", "content.practical_projects", "content.interview_preparation", "content.interview_questions", "content.resume_preparation", "content.learning_roadmap"]) {
    assert.ok(result.fieldErrors[key], `missing feedback for ${key}`);
  }
  assert.equal(calls.some(({ action }) => action === "insert"), false);
});

test("direct Server Action submission rejects unexpected form fields", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const result = await actions.saveCareerGuide(formData({ extraField: "is_admin" }));

  assert.equal(result.ok, false);
  assert.match(result.error, /Unsupported form field/);
  assert.equal(calls.length, 0);
});

test("unexpected database errors are not exposed in Server Action feedback", async () => {
  const { client } = createAdminClient({ insertError: { code: "XX000", message: "sensitive database detail" } });
  const { actions } = loadAction(client);
  const result = await actions.saveCareerGuide(formData({ content: minimumContent() }));

  assert.equal(result.ok, false);
  assert.equal(result.error, "Unable to save Career Guide. Please try again.");
  assert.doesNotMatch(result.error, /sensitive database detail/);
});

test("Career Guide Server Action writes the UUID relationship and ignores the legacy slug value", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const result = await actions.saveCareerGuide(formData({ content: minimumContent() }));
  assert.equal(result.ok, true);
  const insert = calls.find(({ action }) => action === "insert");
  assert.equal(insert.payload.role_family_id, "9ddd2874-6414-4def-9c6b-e51f9e73cc05");
  assert.equal(Object.hasOwn(insert.payload, "role_family"), false);
});

test("Career Guide Server Action saves optional draft practical_work without changing its content", async () => {
  const { client, calls } = createAdminClient();
  const { actions } = loadAction(client);
  const practicalWork = {
    title: "Business Simulations",
    description: "",
    items: [{ title: "", description: "", skills: ["", "Market analysis"] }],
  };
  const content = { ...minimumContent(), practical_work: practicalWork };

  const result = await actions.saveCareerGuide(formData({ content }));
  assert.equal(result.ok, true);
  const insert = calls.find(({ action }) => action === "insert");
  assert.deepEqual(insert.payload.content.practical_work, practicalWork);
});

test("cleared optional values are normalized on a direct publish submission", async () => {
  const { client, calls } = createAdminClient();
  const { actions, revalidated } = loadAction(client);
  const content = minimumContent();
  content.programming_languages_and_tools = { languages: ["JavaScript", "  "], tools: [""] };
  content.practical_projects[0].skills = ["Playwright", " "];
  content.interview_questions[0].answer_outline = "  ";
  content.learning_roadmap[0].outcome = "";

  const result = await actions.saveCareerGuide(formData({ content, publicationStatus: "published" }));
  assert.equal(result.ok, true);
  const insertCall = calls.find(({ action }) => action === "insert");
  assert.ok(insertCall);
  assert.equal(insertCall.payload.publication_status, "published");
  assert.deepEqual(insertCall.payload.content.programming_languages_and_tools, { languages: ["JavaScript"], tools: [] });
  assert.deepEqual(insertCall.payload.content.practical_projects[0].skills, ["Playwright"]);
  assert.equal(Object.hasOwn(insertCall.payload.content.interview_questions[0], "answer_outline"), false);
  assert.equal(Object.hasOwn(insertCall.payload.content.learning_roadmap[0], "outcome"), false);
  assert.equal(revalidated.includes("/admin/career-guides"), true);
});
