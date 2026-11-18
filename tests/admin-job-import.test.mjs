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
      target: ts.ScriptTarget.ES2020,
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

const dates = loadTypeScriptModule("lib/helpers/date.ts");
const jobSchema = loadTypeScriptModule("lib/job-schema.ts", { "@/lib/helpers/date": dates });
const importer = loadTypeScriptModule("lib/admin-job-import.ts", { "@/lib/job-schema": jobSchema });
const publication = loadTypeScriptModule("lib/job-publication.ts");

const validJob = (overrides = {}) => ({
  title: "Junior Analyst",
  company_name: "Example Systems",
  employment_type: "full_time",
  application_url: "https://example.com/apply",
  ...overrides,
});

test("single object import remains supported and uses the existing schema", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify(validJob()));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.mode, "single");
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].validation.isValid, true);
  assert.equal(parsed.entries[0].validation.data.publication_status, "draft");
  assert.equal(parsed.entries[0].validation.data.verification_status, "unverified");
});

test("additional qualifications are preserved for create validation and optional for edit/import", () => {
  const qualifications = "Build a portfolio project\nContribute to open source";
  const academicEligibility = "B.E./B.Tech with 60%; Python project experience required";
  const created = jobSchema.validateJobData(validJob({
    additional_qualifications: qualifications,
    eligibility: academicEligibility,
  }));
  assert.equal(created.isValid, true);
  assert.equal(created.data.additional_qualifications, qualifications);
  assert.equal(created.data.eligibility, academicEligibility);

  const edited = jobSchema.validateJobData(validJob({ additional_qualifications: qualifications }));
  assert.equal(edited.isValid, true);
  assert.equal(edited.data.additional_qualifications, qualifications);

  const parsed = importer.parseJobImportJson(JSON.stringify(validJob()));
  assert.equal(parsed.entries[0].validation.isValid, true);
  assert.equal(parsed.entries[0].validation.data.additional_qualifications, "");
});

test("bulk import remains valid when additional qualifications are omitted", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([validJob(), validJob({ title: "Another Role" })]));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.mode, "bulk");
  assert.ok(parsed.entries.every((entry) => entry.validation.isValid));
  assert.ok(parsed.entries.every((entry) => entry.validation.data.additional_qualifications === ""));
});

test("bulk import callback preserves supplied expiry data and applies the lifecycle default when needed", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob({ publication_status: "published", verification_status: "verified" }),
    validJob({
      title: "Deadline Role",
      publication_status: "published",
      verification_status: "verified",
      deadline: "2026-02-01",
    }),
    validJob({
      title: "Admin Expiry Role",
      publication_status: "published",
      verification_status: "verified",
      expires_at: "2026-02-15T12:00:00.000Z",
    }),
  ]));
  assert.equal(parsed.ok, true);

  const updates = [];
  const result = await importer.runBulkJobImport(parsed.entries, async (job) => {
    updates.push(publication.getPublicationLifecycleUpdate(
      { publication_status: "draft", verification_status: "unverified", published_at: null },
      {
        publication_status: job.publication_status,
        verification_status: job.verification_status,
        deadline: job.deadline || null,
        expires_at: job.expires_at || null,
      },
      new Date("2026-01-01T12:00:00.000Z"),
    ));
    return { status: "created" };
  });

  assert.equal(result.created, 3);
  assert.equal(updates[0].expires_at, "2026-01-31T12:00:00.000Z");
  assert.equal(updates[1].expires_at, undefined);
  assert.equal(updates[2].expires_at, undefined);
});

test("nullable additional qualifications normalize to an empty optional form value", () => {
  const parsed = jobSchema.validateJobData(validJob({ additional_qualifications: null }));
  assert.equal(parsed.isValid, true);
  assert.equal(parsed.data.additional_qualifications, "");
});

test("application URL accepts absolute HTTP and HTTPS URLs", () => {
  for (const application_url of ["http://example.com/apply", "https://example.com/apply"]) {
    const parsed = importer.parseJobImportJson(JSON.stringify(validJob({ application_url })));
    assert.equal(parsed.entries[0].validation.isValid, true, application_url);
  }
});

test("application URL rejects unsupported protocols, relative and malformed URLs", () => {
  for (const application_url of [
    "javascript:alert(1)",
    "data:text/html,hello",
    "ftp://example.com/apply",
    "/apply",
    "https://%",
    "https:example.com/apply",
    "https:///example.com/apply",
  ]) {
    const parsed = importer.parseJobImportJson(JSON.stringify(validJob({ application_url })));
    assert.equal(parsed.entries[0].validation.isValid, false, application_url);
    assert.match(parsed.entries[0].validation.errors.application_url, /valid URL/);
  }
});

test("empty application URL remains optional", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify(validJob({ application_url: "" })));
  assert.equal(parsed.entries[0].validation.isValid, true);
  assert.equal(parsed.entries[0].validation.data.application_url, "");
});

test("valid arrays validate all jobs before any write orchestration", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    validJob({ title: "Data Intern", company_name: "Another Company" }),
  ]));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.mode, "bulk");
  assert.equal(parsed.entries.length, 2);
  assert.ok(parsed.entries.every((entry) => entry.validation.isValid));
});

test("an invalid job among valid jobs is reported by index and field", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    { company_name: "Missing Title Co" },
  ]));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.entries[1].index, 2);
  assert.equal(parsed.entries[1].validation.isValid, false);
  assert.ok(parsed.entries[1].validation.errors.title);
});

test("an invalid array member prevents every database write", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    { company_name: "Missing Title Co" },
  ]));
  let createCalls = 0;
  const summary = await importer.runBulkJobImport(parsed.entries, async () => {
    createCalls += 1;
    return { status: "created" };
  });
  assert.equal(createCalls, 0);
  assert.equal(summary.created, 0);
  assert.equal(summary.failed, 2);
  assert.match(summary.outcomes[1].error, /title/);
});

test("malformed JSON, empty arrays and non-object entries are not silently accepted", () => {
  assert.equal(importer.parseJobImportJson("{" ).ok, false);
  assert.match(importer.parseJobImportJson("[]").error, /at least one job/);

  const parsed = importer.parseJobImportJson(JSON.stringify([null, "job", 42]));
  assert.equal(parsed.ok, true);
  assert.ok(parsed.entries.every((entry) => !entry.validation.isValid));
  assert.ok(parsed.entries.every((entry) => entry.validation.errors._general));
});

test("duplicate slugs in a batch are skipped and reported separately", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    validJob({ title: "Junior Analyst" }),
  ]));
  let createCalls = 0;
  const summary = await importer.runBulkJobImport(parsed.entries, async () => {
    createCalls += 1;
    return { status: "created" };
  });
  assert.equal(createCalls, 1);
  assert.equal(summary.created, 1);
  assert.equal(summary.skipped, 1);
  assert.equal(summary.outcomes[1].status, "duplicate");
});

test("existing database duplicates are counted as skipped", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([validJob()]));
  const summary = await importer.runBulkJobImport(parsed.entries, async () => ({
    status: "duplicate",
    error: 'A job with slug "example-systems-junior-analyst" already exists.',
  }));
  assert.equal(summary.created, 0);
  assert.equal(summary.skipped, 1);
  assert.match(summary.outcomes[0].error, /already exists/);
});

test("database insertion failures are isolated and counted per record", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    validJob({ title: "Data Intern", company_name: "Another Company" }),
  ]));
  let insertCalls = 0;
  const summary = await importer.runBulkJobImport(parsed.entries, async () => {
    insertCalls += 1;
    if (insertCalls === 1) throw new Error("Simulated insert failure");
    return { status: "created" };
  });
  assert.equal(summary.created, 1);
  assert.equal(summary.failed, 1);
});

test("submission lock prevents concurrent repeated execution and releases afterward", async () => {
  const lock = { current: false };
  let calls = 0;
  let finishTask;
  const first = importer.runWithImportLock(lock, () => new Promise((resolvePromise) => {
    calls += 1;
    finishTask = resolvePromise;
  }));
  const second = await importer.runWithImportLock(lock, async () => {
    calls += 1;
  });

  assert.equal(second, undefined);
  assert.equal(calls, 1);
  finishTask("done");
  assert.equal(await first, "done");
  assert.equal(lock.current, false);
});

