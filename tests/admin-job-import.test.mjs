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

const roleFamilyId = "9ddd2874-6414-4def-9c6b-e51f9e73cc05";
const activeRoleFamilies = [
  { id: roleFamilyId, name: "Software Testing", slug: "software-testing", is_active: true },
];

test("single object import remains supported and uses the existing schema", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify(validJob()));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.mode, "single");
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].validation.isValid, true);
  assert.equal(parsed.entries[0].validation.data.publication_status, "draft");
  assert.equal(parsed.entries[0].validation.data.verification_status, "unverified");
});

test("eligibility columns validate and import with their dedicated database types", () => {
  const parsed = importer.parseJobImportJson(JSON.stringify(validJob({
    experience_required: "0-1 years",
    target_batches: [2024, 2025, 2026],
    active_backlogs_allowed: false,
    academic_cutoff: "Minimum 60% throughout academics",
  })));
  assert.equal(parsed.ok, true);
  const data = parsed.entries[0].validation.data;
  assert.equal(data.experience_required, "0-1 years");
  assert.deepEqual(data.target_batches, [2024, 2025, 2026]);
  assert.equal(data.active_backlogs_allowed, false);
  assert.equal(data.academic_cutoff, "Minimum 60% throughout academics");

  const omitted = jobSchema.validateJobData(validJob());
  const explicitNull = jobSchema.validateJobData(validJob({
    experience_required: null,
    target_batches: null,
    active_backlogs_allowed: null,
    academic_cutoff: null,
  }));
  for (const validation of [omitted, explicitNull]) {
    assert.equal(validation.isValid, true);
    assert.equal(validation.data.experience_required, "");
    assert.deepEqual(validation.data.target_batches, []);
    assert.equal(validation.data.active_backlogs_allowed, null);
    assert.equal(validation.data.academic_cutoff, "");
  }
});

test("eligibility import rejects incorrect text, batch, boolean and cutoff types", () => {
  const invalidValues = [
    { experience_required: 1, field: "experience_required" },
    { target_batches: [2025, "2026"], field: "target_batches" },
    { target_batches: "2025, 2026", field: "target_batches" },
    { active_backlogs_allowed: "no", field: "active_backlogs_allowed" },
    { academic_cutoff: 60, field: "academic_cutoff" },
  ];

  for (const { field, ...override } of invalidValues) {
    const parsed = importer.parseJobImportJson(JSON.stringify(validJob(override)));
    assert.equal(parsed.ok, true);
    assert.equal(parsed.entries[0].validation.isValid, false, field);
    assert.ok(parsed.entries[0].validation.errors[field], field);
  }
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

test("job schema normalizes omitted and null role-family IDs and accepts a UUID", () => {
  const omitted = jobSchema.validateJobData(validJob());
  const explicitNull = jobSchema.validateJobData(validJob({ role_family_id: null }));
  const assigned = jobSchema.validateJobData(validJob({ role_family_id: roleFamilyId }));

  assert.equal(omitted.isValid, true);
  assert.equal(omitted.data.role_family_id, null);
  assert.equal(explicitNull.isValid, true);
  assert.equal(explicitNull.data.role_family_id, null);
  assert.equal(assigned.isValid, true);
  assert.equal(assigned.data.role_family_id, roleFamilyId);
});

test("job schema rejects malformed role-family UUIDs with a field-specific error", () => {
  const validation = jobSchema.validateJobData(validJob({ role_family_id: "software-testing" }));
  assert.equal(validation.isValid, false);
  assert.match(validation.errors.role_family_id, /valid UUID/);
});

test("bulk malformed UUID errors retain their record index and block the import", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    validJob({ title: "Malformed Family", role_family_id: "not-a-uuid" }),
  ]));
  assert.equal(parsed.ok, true);
  const validated = importer.validateRoleFamilyImportEntries(parsed.entries, activeRoleFamilies);
  assert.equal(validated[1].index, 2);
  assert.match(validated[1].validation.errors.role_family_id, /valid UUID/);

  let writes = 0;
  const summary = await importer.runBulkJobImport(validated, async () => {
    writes += 1;
    return { status: "created" };
  });
  assert.equal(writes, 0);
  assert.equal(summary.failed, 2);
  assert.match(summary.outcomes[1].error, /role_family_id: Role Family must be a valid UUID/);
});

test("role-family assignment accepts active, unassigned and unchanged inactive edit values", () => {
  const active = jobSchema.validateJobData(validJob({ role_family_id: roleFamilyId }));
  assert.equal(importer.validateRoleFamilyAssignment(active, activeRoleFamilies).isValid, true);
  assert.equal(importer.validateRoleFamilyAssignment(jobSchema.validateJobData(validJob()), []).isValid, true);

  const inactiveId = "11111111-2222-4333-8444-555555555555";
  const unchangedInactive = jobSchema.validateJobData(validJob({ role_family_id: inactiveId }));
  assert.equal(importer.validateRoleFamilyAssignment(unchangedInactive, [
    { id: inactiveId, name: "Legacy Family", is_active: false },
  ], { allowInactiveId: inactiveId }).isValid, true);

  const cleared = jobSchema.validateJobData(validJob({ role_family_id: null }));
  assert.equal(importer.validateRoleFamilyAssignment(cleared, activeRoleFamilies, { allowInactiveId: inactiveId }).data.role_family_id, null);
});

test("new assignments reject inactive or nonexistent role families", () => {
  const inactiveId = "11111111-2222-4333-8444-555555555555";
  const inactive = importer.validateRoleFamilyAssignment(
    jobSchema.validateJobData(validJob({ role_family_id: inactiveId })),
    [{ id: inactiveId, name: "Legacy Family", is_active: false }],
  );
  const missing = importer.validateRoleFamilyAssignment(
    jobSchema.validateJobData(validJob({ role_family_id: roleFamilyId })),
    [],
  );

  assert.match(inactive.errors.role_family_id, /inactive/i);
  assert.match(missing.errors.role_family_id, /does not exist/i);
});

test("role-family registry errors block unverifiable assignments but allow unassigned jobs", () => {
  const unavailable = { familiesError: "registry unavailable" };
  const assigned = importer.validateRoleFamilyAssignment(
    jobSchema.validateJobData(validJob({ role_family_id: roleFamilyId })),
    [],
    unavailable,
  );
  const unassigned = importer.validateRoleFamilyAssignment(
    jobSchema.validateJobData(validJob()),
    [],
    unavailable,
  );

  assert.match(assigned.errors.role_family_id, /registry is unavailable/i);
  assert.equal(unassigned.isValid, true);
});

test("bulk import preserves valid role-family UUIDs and reports indexed inactive and missing IDs", async () => {
  const missingId = "11111111-2222-4333-8444-555555555555";
  const unknownId = "22222222-3333-4444-8555-666666666666";
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob({ role_family_id: roleFamilyId }),
    validJob({ title: "Inactive Family Role", role_family_id: missingId }),
    validJob({ title: "Unknown Family Role", role_family_id: unknownId }),
  ]));
  assert.equal(parsed.ok, true);
  const validated = importer.validateRoleFamilyImportEntries(parsed.entries, [
    ...activeRoleFamilies,
    { id: missingId, name: "Inactive Family", is_active: false },
  ]);
  assert.equal(validated[0].validation.isValid, true);
  assert.equal(validated[0].validation.data.role_family_id, roleFamilyId);
  assert.equal(validated[1].validation.isValid, false);
  assert.match(validated[1].validation.errors.role_family_id, /inactive/i);
  assert.equal(validated[2].index, 3);
  assert.equal(validated[2].validation.isValid, false);
  assert.match(validated[2].validation.errors.role_family_id, /does not exist/i);

  let createCalls = 0;
  const summary = await importer.runBulkJobImport(validated, async (job) => {
    createCalls += 1;
    assert.equal(job.role_family_id, roleFamilyId);
    return { status: "created" };
  });
  assert.equal(createCalls, 0, "all records are validated before writes");
  assert.equal(summary.failed, 3);
  assert.match(summary.outcomes[1].error, /role_family_id: Role Family “Inactive Family” is inactive/i);
  assert.match(summary.outcomes[2].error, /role_family_id: This Role Family does not exist/i);
});

test("valid bulk import passes the selected family UUID to the existing create callback", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([validJob({ role_family_id: roleFamilyId })]));
  const validated = importer.validateRoleFamilyImportEntries(parsed.entries, activeRoleFamilies);
  let savedRoleFamilyId;
  const result = await importer.runBulkJobImport(validated, async (job) => {
    savedRoleFamilyId = job.role_family_id;
    return { status: "created" };
  });

  assert.equal(result.created, 1);
  assert.equal(savedRoleFamilyId, roleFamilyId);
});

test("bulk import accepts omitted and null role-family IDs and keeps legacy duplicate behavior", async () => {
  const parsed = importer.parseJobImportJson(JSON.stringify([
    validJob(),
    validJob({ company_name: "Second Company", role_family_id: null }),
  ]));
  const validated = importer.validateRoleFamilyImportEntries(parsed.entries, []);
  assert.deepEqual(validated.map((entry) => entry.validation.data.role_family_id), [null, null]);

  const summary = await importer.runBulkJobImport(validated, async (job) => ({
    status: "created",
    error: job.role_family_id,
  }));
  assert.equal(summary.created, 2);
  assert.equal(summary.failed, 0);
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

