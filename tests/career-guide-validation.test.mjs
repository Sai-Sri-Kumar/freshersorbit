import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(resolve(process.cwd(), "lib/career-guides.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const loadedModule = { exports: {} };
new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, require);
const { validateCareerGuide, withCareerGuideUpdatedAt, normalizeCareerGuideContentForSubmission } = loadedModule.exports;

const minimumContent = () => ({
  role_overview: {
    introduction: "QA engineers evaluate software quality.",
    subsections: [{ title: "What QA engineers do", description: "They **evaluate software quality**." }],
  },
  skills_required: [{ category: "Testing", skills: ["Test design", "Clear bug reports", "Automation basics"] }],
  programming_languages_and_tools: { languages: ["JavaScript"], tools: [] },
  core_concepts: ["Test cases", "Regression", "Bug lifecycle"],
  practical_projects: [
    { title: "Test a demo app", description: "Write test cases." },
    { title: "Automate a form", description: "Automate form checks." },
  ],
  interview_preparation: ["Review testing basics.", "Practice scenarios.", "Explain projects."],
  interview_questions: [
    { question: "How test login?" },
    { question: "What is regression testing?" },
    { question: "How report a bug?" },
    { question: "How prioritize tests?" },
    { question: "What is smoke testing?" },
  ],
  resume_preparation: ["Describe projects.", "List relevant skills.", "Check accuracy."],
  learning_roadmap: [
    { stage: "Foundations", steps: ["Learn test cases"] },
    { stage: "Practice", steps: ["Test a sample app"] },
    { stage: "Automation", steps: ["Automate a workflow"] },
  ],
  interview_checklist: ["Review testing foundations."],
  recommended_resources: [{ name: "Testing Guide", description: "A practical reference.", url: "https://example.com/testing" }],
  career_growth: { introduction: "QA careers can grow into quality leadership.", paths: ["QA Lead"], quick_advice: "Keep learning." },
  final_advice: "Practice with real examples.",
});

const baseGuide = (overrides = {}) => ({
  id: "f4a51c38-2de3-42c9-9c84-4f6dff017017",
  title: "QA Engineer / Software Tester",
  slug: "qa-engineer-software-tester",
  role_family_id: "9ddd2874-6414-4def-9c6b-e51f9e73cc05",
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

test("valid published guide with ordered repeatable sections is accepted", () => {
  const guide = baseGuide();
  const result = validateCareerGuide(guide);
  assert.equal(result.isValid, true);
  assert.deepEqual(result.data.content.practical_projects, guide.content.practical_projects);
  assert.deepEqual(result.data.content.learning_roadmap, guide.content.learning_roadmap);
});

test("published practical work accepts a titled section with valid items", () => {
  const content = minimumContent();
  content.practical_work = {
    title: "What You Will Practise",
    description: "Optional section introduction.",
    items: [
      { title: "Build a test plan", description: "Document scenarios.", skills: ["Test design"] },
      { title: "Automate a workflow", description: "Write a browser test." },
    ],
  };

  const result = validateCareerGuide(baseGuide({ content }));
  assert.equal(result.isValid, true);
  assert.deepEqual(result.data.content.practical_work, content.practical_work);
});

test("practical work rejects missing or empty titles and invalid description types", () => {
  const cases = [
    [{ description: "Description", items: [] }, "content.practical_work.title"],
    [{ title: "  ", items: [] }, "content.practical_work.title"],
    [{ title: "Practical Work", description: 42, items: [] }, "content.practical_work.description"],
  ];

  for (const [practical_work, expectedError] of cases) {
    const result = validateCareerGuide(baseGuide({
      content: { ...minimumContent(), practical_work },
    }));
    assert.equal(result.isValid, false);
    assert.ok(result.errors[expectedError]);
  }
});

test("practical work requires an items array and validates each item strictly", () => {
  const cases = [
    [{ title: "Practical Work" }, "content.practical_work.items"],
    [{ title: "Practical Work", items: "not-an-array" }, "content.practical_work.items"],
    [{ title: "Practical Work", items: ["not-an-object"] }, "content.practical_work.items[0]"],
    [{ title: "Practical Work", items: [{ title: " ", description: "Description" }] }, "content.practical_work.items[0].title"],
    [{ title: "Practical Work", items: [{ title: "Item", description: 42 }] }, "content.practical_work.items[0].description"],
    [{ title: "Practical Work", items: [{ title: "Item", description: "Description", skills: [42] }] }, "content.practical_work.items[0].skills[0]"],
    [{ title: "Practical Work", items: [{ title: "Item", description: "Description", extra: true }] }, "content.practical_work.items[0].extra"],
    [{ title: "Practical Work", items: [{ title: "One", description: "Description" }] }, "content.practical_work.items"],
  ];

  for (const [practical_work, expectedError] of cases) {
    const result = validateCareerGuide(baseGuide({
      content: { ...minimumContent(), practical_work },
    }));
    assert.equal(result.isValid, false);
    assert.ok(result.errors[expectedError], `Expected ${expectedError} for ${JSON.stringify(practical_work)}`);
  }
});

test("existing guides without practical_work remain valid and drafts can omit it", () => {
  assert.equal(validateCareerGuide(baseGuide()).isValid, true);
  assert.equal(validateCareerGuide(baseGuide({
    publication_status: "draft",
    published_at: null,
    content: {},
  })).isValid, true);
});

test("published guides require valid Practical Projects or Practical Work, and reject malformed supplied sections", () => {
  const validWork = {
    title: "Case Studies",
    description: "Role-specific practice.",
    items: [
      { title: "Analyze a case", description: "Review a realistic scenario." },
      { title: "Present findings", description: "Summarize the outcome." },
    ],
  };

  const projectsOnly = minimumContent();
  delete projectsOnly.practical_work;
  assert.equal(validateCareerGuide(baseGuide({ content: projectsOnly })).isValid, true);

  const workOnly = minimumContent();
  delete workOnly.practical_projects;
  workOnly.practical_work = validWork;
  assert.equal(validateCareerGuide(baseGuide({ content: workOnly })).isValid, true);

  const both = { ...minimumContent(), practical_work: validWork };
  assert.equal(validateCareerGuide(baseGuide({ content: both })).isValid, true);

  const oneProjectAndValidWork = {
    ...minimumContent(),
    practical_projects: [{ title: "One project", description: "A valid project." }],
    practical_work: validWork,
  };
  const oneProjectResult = validateCareerGuide(baseGuide({ content: oneProjectAndValidWork }));
  assert.equal(oneProjectResult.isValid, true);

  const neither = minimumContent();
  delete neither.practical_projects;
  delete neither.practical_work;
  const neitherResult = validateCareerGuide(baseGuide({ content: neither }));
  assert.equal(neitherResult.isValid, false);
  assert.ok(neitherResult.errors["content.practical_projects"]);

  const invalidProjects = { ...minimumContent(), practical_work: validWork };
  invalidProjects.practical_projects[0].title = " ";
  const invalidProjectsResult = validateCareerGuide(baseGuide({ content: invalidProjects }));
  assert.equal(invalidProjectsResult.isValid, false);
  assert.ok(invalidProjectsResult.errors["content.practical_projects[0].title"]);

  const invalidWork = { ...minimumContent(), practical_work: { ...validWork, items: [{ title: "Only one", description: "Incomplete section." }] } };
  const invalidWorkResult = validateCareerGuide(baseGuide({ content: invalidWork }));
  assert.equal(invalidWorkResult.isValid, false);
  assert.ok(invalidWorkResult.errors["content.practical_work.items"]);
});

test("each publication minimum is enforced independently with actionable errors", () => {
  const cases = [
    ["skills_required", []],
    ["programming_languages_and_tools", { languages: [" "], tools: [] }],
    ["core_concepts", ["One", "Two"]],
    ["practical_projects", [{ title: "Only project", description: "Description" }]],
    ["interview_preparation", ["One", "Two"]],
    ["interview_questions", [{ question: "One?" }, { question: "Two?" }, { question: "Three?" }, { question: "Four?" }]],
    ["resume_preparation", ["One", "Two"]],
    ["learning_roadmap", [
      { stage: "One", steps: ["Step"] },
      { stage: "Two", steps: ["Step"] },
      { stage: "Three", steps: [" "] },
    ]],
  ];

  for (const [section, insufficient] of cases) {
    const content = minimumContent();
    if (section === "programming_languages_and_tools") content[section] = insufficient;
    else content[section] = insufficient;
    const result = validateCareerGuide(baseGuide({ content }));
    assert.equal(result.isValid, false, `${section} should be below its publication minimum`);
    assert.ok(result.errors[`content.${section}`], `${section} should have a section-specific error`);
  }

  const noOverview = validateCareerGuide(baseGuide({ content: {
    ...minimumContent(),
    role_overview: { introduction: "", subsections: [] },
  } }));
  assert.ok(noOverview.errors["content.role_overview.subsections"]);
  const noDescription = validateCareerGuide(baseGuide({ short_description: "  " }));
  assert.ok(noDescription.errors.short_description);
  const noTimestamp = validateCareerGuide(baseGuide({ published_at: null }));
  assert.ok(noTimestamp.errors.published_at);
});

test("all publication minima pass when optional fields are empty or absent", () => {
  const content = minimumContent();
  content.practical_projects[0].skills = [""];
  content.interview_questions[0].answer_outline = "  ";
  content.learning_roadmap[0].outcome = "";
  assert.equal(validateCareerGuide(baseGuide({ content })).isValid, true);
});

test("submission omits empty practical_projects while preserving practical_work and valid projects", () => {
  const practicalWork = {
    title: "Business Simulations",
    description: "Practice realistic procurement scenarios.",
    items: [
      { title: "Compare suppliers", description: "Evaluate bids against requirements." },
      { title: "Negotiate terms", description: "Prepare a negotiation plan." },
    ],
  };
  const projects = [
    { title: "Project one", description: "First project." },
    { title: "Project two", description: "Second project." },
  ];

  const workOnly = normalizeCareerGuideContentForSubmission({ practical_work: practicalWork });
  assert.equal(Object.hasOwn(workOnly, "practical_projects"), false);
  assert.deepEqual(workOnly.practical_work, practicalWork);

  const emptyProjectsWithWork = normalizeCareerGuideContentForSubmission({
    practical_projects: [],
    practical_work: practicalWork,
  });
  assert.equal(Object.hasOwn(emptyProjectsWithWork, "practical_projects"), false);
  assert.deepEqual(emptyProjectsWithWork.practical_work, practicalWork);

  const projectsOnly = normalizeCareerGuideContentForSubmission({ practical_projects: projects });
  assert.deepEqual(projectsOnly.practical_projects, projects);

  const bothSections = normalizeCareerGuideContentForSubmission({
    practical_projects: projects,
    practical_work: practicalWork,
  });
  assert.deepEqual(bothSections.practical_projects, projects);
  assert.deepEqual(bothSections.practical_work, practicalWork);

  const neitherContent = minimumContent();
  delete neitherContent.practical_projects;
  delete neitherContent.practical_work;
  const neither = normalizeCareerGuideContentForSubmission({
    ...neitherContent,
    practical_projects: [],
  });
  assert.equal(Object.hasOwn(neither, "practical_projects"), false);
  assert.equal(Object.hasOwn(neither, "practical_work"), false);
  const readiness = validateCareerGuide(baseGuide({ content: neither }));
  assert.equal(readiness.isValid, false);
  assert.ok(readiness.errors["content.practical_projects"]);
});

test("multiple missing publication sections return all relevant section errors", () => {
  const result = validateCareerGuide(baseGuide({ content: {
    role_overview: { subsections: [{ title: "QA overview", description: "QA overview" }] },
    skills_required: [{ category: "Testing", skills: ["One", "Two", "Three"] }],
  } }));
  assert.equal(result.isValid, false);
  for (const field of ["programming_languages_and_tools", "core_concepts", "practical_projects", "interview_preparation", "interview_questions", "resume_preparation", "learning_roadmap"]) {
    assert.ok(result.errors[`content.${field}`], `missing ${field} feedback`);
  }
});

test("empty draft content is valid while required draft metadata remains validated", () => {
  const result = validateCareerGuide(baseGuide({
    publication_status: "draft",
    published_at: null,
    short_description: "",
    content: {},
  }));
  assert.equal(result.isValid, true);
  assert.equal(result.data.publication_status, "draft");
});

test("draft content may be incomplete while published repeatable items must be complete", () => {
  const incomplete = {
    role_overview: { introduction: "", subsections: [{ title: "", description: "" }] },
    skills_required: [{ category: "", skills: [""] }],
    practical_projects: [{ title: "", description: "" }],
    interview_questions: [{ question: "" }],
    learning_roadmap: [{ stage: "", steps: [""] }],
  };
  assert.equal(validateCareerGuide(baseGuide({
    publication_status: "draft",
    published_at: null,
    short_description: "",
    content: incomplete,
  })).isValid, true);
  const published = validateCareerGuide(baseGuide({ content: incomplete }));
  assert.equal(published.isValid, false);
  assert.ok(published.errors["content.skills_required[0].category"]);
  assert.ok(published.errors["content.skills_required[0].skills[0]"]);
  assert.ok(published.errors["content.practical_projects[0].title"]);
});

test("cleared optional fields normalize away while meaningful values and required validation remain", () => {
  const content = minimumContent();
  content.programming_languages_and_tools = { languages: [" JavaScript ", "  "], tools: [""] };
  content.practical_projects[0].skills = ["Playwright", " "];
  content.interview_questions[0].question = "How do you test a form?";
  content.interview_questions[0].answer_outline = "  ";
  content.learning_roadmap[0].outcome = "\t";
  const normalized = normalizeCareerGuideContentForSubmission(content);
  assert.deepEqual(normalized.programming_languages_and_tools, { languages: [" JavaScript "], tools: [] });
  assert.deepEqual(normalized.practical_projects[0].skills, ["Playwright"]);
  assert.equal(Object.hasOwn(normalized.interview_questions[0], "answer_outline"), false);
  assert.equal(Object.hasOwn(normalized.learning_roadmap[0], "outcome"), false);
  assert.deepEqual(normalized.role_overview, content.role_overview);
  assert.equal(validateCareerGuide(baseGuide({ content: normalized })).isValid, true);

  const requiredBlank = normalizeCareerGuideContentForSubmission({
    role_overview: { subsections: [{ title: "Valid", description: "Valid" }] },
    skills_required: [{ category: "Testing", skills: [" "] }],
  });
  const invalid = validateCareerGuide(baseGuide({ content: requiredBlank }));
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors["content.skills_required[0].skills[0]"]);
});

test("invalid publication states, identifiers, slugs, versions, and timestamps are rejected", () => {
  const result = validateCareerGuide(baseGuide({
    slug: "QA Engineer",
    role_family: "Software Testing",
    publication_status: "archived",
    content_version: 2,
    updated_at: "not-a-timestamp",
  }));
  assert.equal(result.isValid, false);
  assert.ok(result.errors.slug);
  assert.ok(result.errors.role_family);
  assert.ok(result.errors.publication_status);
  assert.ok(result.errors.content_version);
  assert.ok(result.errors.updated_at);
});

test("valid timezone-bearing timestamps and leap-year dates are accepted", () => {
  for (const timestamp of [
    "2026-11-21T00:00:00Z",
    "2026-11-21T05:30:00+05:30",
    "2026-11-21T00:00:00.123456+00:00",
    "2024-02-29T23:59:59Z",
  ]) {
    const result = validateCareerGuide(baseGuide({ created_at: timestamp }));
    assert.equal(result.isValid, true, timestamp);
  }
});

test("impossible calendar dates, invalid times, and timestamps without timezone are rejected", () => {
  for (const timestamp of [
    "2025-02-29T00:00:00Z",
    "2026-02-30T00:00:00Z",
    "2026-13-01T00:00:00Z",
    "2026-00-10T00:00:00Z",
    "2026-11-00T00:00:00Z",
    "2026-11-21T24:00:00Z",
    "2026-11-21T23:60:00Z",
    "2026-11-21T23:59:60Z",
    "2026-11-21T23:59:00+24:00",
    "2026-11-21T23:59:00+05:60",
    "2026-11-21T00:00:00",
  ]) {
    const result = validateCareerGuide(baseGuide({ created_at: timestamp }));
    assert.equal(result.isValid, false, timestamp);
    assert.ok(result.errors.created_at, timestamp);
  }
});

test("metadata accepts supported keys and rejects unexpected top-level keys", () => {
  assert.equal(validateCareerGuide(baseGuide({
    meta_title: "QA Career Guide",
    meta_description: "Preparation guidance for QA roles.",
  })).isValid, true);

  const result = validateCareerGuide(baseGuide({ internal_note: "not supported" }));
  assert.equal(result.isValid, false);
  assert.equal(result.errors.internal_note, "Unsupported field.");
});

test("published guide requires publication timestamp, short description, and role overview", () => {
  const result = validateCareerGuide(baseGuide({
    short_description: "  ",
    published_at: null,
    content: { skills_required: [{ category: "Testing", skills: ["Testing", "Automation", "Communication"] }] },
  }));
  assert.equal(result.isValid, false);
  assert.ok(result.errors.short_description);
  assert.ok(result.errors.published_at);
  assert.ok(result.errors["content.role_overview.subsections"]);
});

test("malformed content, invalid repeatable items, and unknown keys are rejected", () => {
  for (const content of [null, [], "text", { skills_required: "not-an-array" }, { extra_section: "unsupported" }]) {
    assert.equal(validateCareerGuide(baseGuide({ content })).isValid, false);
  }

  const result = validateCareerGuide(baseGuide({
    content: {
      role_overview: { introduction: "QA overview", subsections: [{ title: "", description: "Project" }] },
      skills_required: [{ category: "Testing", skills: ["One", "Two", "Three"], extra: true }],
      practical_projects: [{ title: "", description: "Project" }],
      interview_questions: [{ question: "" }],
      learning_roadmap: [{ stage: "", steps: "not-an-array" }],
    },
  }));
  assert.equal(result.isValid, false);
  assert.ok(result.errors["content.practical_projects[0].title"]);
  assert.ok(result.errors["content.interview_questions[0].question"]);
  assert.ok(result.errors["content.learning_roadmap[0].steps"]);
});

test("structured Role Overview accepts optional introduction, multiple subsections, and preserves Markdown", () => {
  const content = minimumContent();
  content.role_overview = {
    subsections: [
      { title: "What is QA?", description: "A **quality-focused** role." },
      { title: "Responsibilities", description: "- Plan tests\n- Report defects" },
    ],
  };
  const result = validateCareerGuide(baseGuide({ content }));
  assert.equal(result.isValid, true);
  assert.deepEqual(result.data.content.role_overview, content.role_overview);
});

test("Role Overview rejects malformed subsections and unsupported nested keys", () => {
  const cases = [
    { introduction: "Intro", subsections: [{ title: "", description: "Body" }] },
    { introduction: "Intro", subsections: [{ title: "Title", description: " " }] },
    { introduction: "Intro", subsections: [{ title: "Title", description: "Body", extra: true }] },
    { introduction: 42, subsections: [{ title: "Title", description: "Body" }] },
    { introduction: "Intro", subsections: "not-an-array" },
    { introduction: "Intro", subsections: [{ title: "Title" }] },
    { introduction: "Intro", subsections: [42] },
  ];
  for (const role_overview of cases) {
    const result = validateCareerGuide(baseGuide({ content: { ...minimumContent(), role_overview } }));
    assert.equal(result.isValid, false, JSON.stringify(role_overview));
  }
  const legacy = validateCareerGuide(baseGuide({ content: { ...minimumContent(), role_overview: "Legacy string" } }));
  assert.equal(legacy.isValid, false);
});

test("grouped Skills Required accepts custom categories and counts skills across groups", () => {
  const content = minimumContent();
  content.skills_required = [
    { category: "Custom QA Category", skills: ["Test design"] },
    { category: "Tools & Collaboration", skills: ["Clear reporting", "Automation"] },
  ];
  const result = validateCareerGuide(baseGuide({ content }));
  assert.equal(result.isValid, true);
  assert.deepEqual(result.data.content.skills_required, content.skills_required);
});

test("grouped Skills Required rejects fewer than three skills and empty or malformed groups", () => {
  const cases = [
    [{ category: "Testing", skills: ["One", "Two"] }],
    [{ category: " ", skills: ["One", "Two", "Three"] }],
    [{ category: "Testing", skills: [] }],
    [{ category: "Testing", skills: ["One", "", "Three"] }],
    [{ category: "Testing", skills: "not-an-array" }],
    [{ category: "Testing", skills: ["One", "Two", "Three"], extra: true }],
    ["not-an-object"],
    [{ category: 42, skills: ["One", "Two", "Three"] }],
    [{ category: "Testing", skills: ["One", "Two", 3] }],
  ];
  for (const skills_required of cases) {
    const result = validateCareerGuide(baseGuide({ content: { ...minimumContent(), skills_required } }));
    assert.equal(result.isValid, false, JSON.stringify(skills_required));
  }
  const legacy = validateCareerGuide(baseGuide({ content: { ...minimumContent(), skills_required: ["One", "Two", "Three"] } }));
  assert.equal(legacy.isValid, false);
});

test("update payload helper always supplies an explicit ISO updated_at", () => {
  const result = withCareerGuideUpdatedAt({ title: "Edited" }, new Date("2026-11-21T12:00:00.000Z"));
  assert.deepEqual(result, { title: "Edited", updated_at: "2026-11-21T12:00:00.000Z" });
});
