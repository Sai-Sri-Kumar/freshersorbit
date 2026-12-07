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

function loadTsxComponent(relativePath, dependencies = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const loadedModule = { exports: {} };
  const localRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);
  return loadedModule.exports;
}

function makeJob(id) {
  return {
    id,
    slug: `job-${id}`,
    title: "QA Engineer",
    company_name: "Example Employer",
    role_description: "Test software",
    key_responsibilities: null,
    location: "Hyderabad",
    employment_type: "full_time",
    eligibility: null,
    skills: ["Testing"],
    deadline: null,
    source_url: null,
    application_url: "https://example.test/apply",
    publication_status: "published",
    verification_status: "verified",
    created_at: "2026-11-20T00:00:00Z",
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    salary_disclosed: false,
    date_posted: null,
    role_family_id: "f4a51c38-2de3-42c9-9c84-4f6dff017017",
  };
}

function createJobsClient(rows, queryError = null) {
  const calls = [];
  const client = {
    from(table) {
      const query = {
        table,
        selection: "",
        filters: [],
        orders: [],
        select(selection, options) { this.selection = selection; this.options = options; return this; },
        eq(column, value) { this.filters.push(["eq", column, value]); return this; },
        neq(column, value) { this.filters.push(["neq", column, value]); return this; },
        or(value) { this.filters.push(["or", value]); return this; },
        order(column, options) { this.orders.push([column, options]); return this; },
        async range(from, to) {
          calls.push({ ...this, filters: [...this.filters], orders: [...this.orders], from, to });
          return { data: rows, error: queryError };
        },
      };
      return query;
    },
  };
  return { client, calls };
}

async function loadPublicJobsClient(mockClient) {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
  try {
    return loadTypeScriptModule("lib/supabase/client.ts", {
      "@supabase/supabase-js": { createClient: () => mockClient },
      "@supabase/ssr": { createBrowserClient: () => mockClient },
      "@/lib/public-listings": { PUBLIC_JOBS_PAGE_SIZE: 12 },
      "@/lib/helpers/date": { formatKolkataDateTime: () => "Listed", todayKolkata: () => "2026-11-23" },
      "@/lib/role-matching": { ROLE_FAMILIES: [], roleFamilyTitleRegex: () => "" },
      "@/lib/role-families": { isUuid: () => false },
    });
  } finally {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousKey;
  }
}

test("related jobs use exact Role Family association, public eligibility filters, stable order and bounded limit", async () => {
  const roleFamilyId = "f4a51c38-2de3-42c9-9c84-4f6dff017017";
  const { client, calls } = createJobsClient([makeJob("job-1")]);
  const service = await loadPublicJobsClient(client);
  const jobs = await service.fetchPublicJobsForRoleFamily(roleFamilyId, 6);

  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, "QA Engineer");
  const [call] = calls;
  assert.equal(call.table, "jobs");
  assert.match(call.selection, /role_family_id/);
  assert.equal(call.options, undefined);
  assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "role_family_id" && value === roleFamilyId));
  assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "publication_status" && value === "published"));
  assert.ok(call.filters.some(([method, column, value]) => method === "eq" && column === "verification_status" && value === "verified"));
  assert.ok(call.filters.some(([method, value]) => method === "or" && value.startsWith("deadline.is.null,")));
  assert.ok(call.filters.some(([method, value]) => method === "or" && value.startsWith("expires_at.is.null,")));
  assert.deepEqual(call.orders.map(([column]) => column), ["created_at", "id"]);
  assert.equal(call.from, 0);
  assert.equal(call.to, 5);
});

test("related jobs safely handle invalid IDs, empty results and query errors", async () => {
  const emptyClient = createJobsClient([]);
  const emptyService = await loadPublicJobsClient(emptyClient.client);
  assert.deepEqual(await emptyService.fetchPublicJobsForRoleFamily("invalid-id"), []);
  assert.equal(emptyClient.calls.length, 0);
  assert.deepEqual(await emptyService.fetchPublicJobsForRoleFamily("f4a51c38-2de3-42c9-9c84-4f6dff017017"), []);

  const errorClient = createJobsClient([], { message: "permission denied" });
  const errorService = await loadPublicJobsClient(errorClient.client);
  await assert.rejects(errorService.fetchPublicJobsForRoleFamily("f4a51c38-2de3-42c9-9c84-4f6dff017017"), /Unable to load jobs for Career Guide Role Family/);

  for (const unexpectedData of [null, { id: "not-an-array" }]) {
    const invalidClient = createJobsClient(unexpectedData);
    const invalidService = await loadPublicJobsClient(invalidClient.client);
    await assert.rejects(
      invalidService.fetchPublicJobsForRoleFamily("f4a51c38-2de3-42c9-9c84-4f6dff017017"),
      /Supabase returned no list data/,
    );
  }
});

test("public guide routes render all supported content sections and use published-only server reads", () => {
  const detail = readFileSync(resolve(process.cwd(), "app/career-guides/[slug]/page.tsx"), "utf8");
  const content = readFileSync(resolve(process.cwd(), "components/career-guide-content.tsx"), "utf8");
  const directory = readFileSync(resolve(process.cwd(), "app/career-guides/page.tsx"), "utf8");
  const sitemap = readFileSync(resolve(process.cwd(), "app/sitemap.ts"), "utf8");

  assert.match(detail, /fetchPublishedCareerGuideBySlug/);
  assert.match(detail, /if \(!guide\) notFound\(\)/);
  assert.match(detail, /fetchPublicJobsForRoleFamily\(guide\.role_family_id\)/);
  assert.match(detail, /alternates: \{ canonical \}/);
  assert.match(detail, /robots: \{ index: false, follow: false \}/);
  assert.doesNotMatch(detail, /JobPosting|buildJobPostingJsonLd/);
  for (const section of ["Role Overview", "Skills", "Interview Preparation", "Resume Preparation", "Learning Roadmap", "Interview Checklist", "Recommended Learning Resources", "Career Growth", "Final Advice"]) {
    assert.ok(content.includes(`title="${section}"`), `missing rendered section ${section}`);
  }
  assert.match(content, /title: "Practical Projects"/);
  assert.match(content, /title=\{practicalSection\.title\}/);
  for (const field of ["role_overview", "skills_required", "skills_required_tip", "programming_languages_and_tools", "core_concepts", "practical_projects", "practical_projects_tip", "practical_work", "interview_preparation", "interview_questions", "resume_preparation", "resume_preparation_tip", "learning_roadmap", "interview_checklist", "recommended_resources", "career_growth", "final_advice"]) {
    assert.ok(content.includes(`content.${field}`) || content.includes(`content?.${field}`), `missing schema mapping ${field}`);
  }
  assert.match(directory, /fetchCareerGuideDirectoryDataForPublic/);
  assert.match(directory, /alternates: \{ canonical: "\/career-guides" \}/);
  assert.match(sitemap, /fetchPublishedCareerGuideSitemapEntries/);
  assert.match(sitemap, /career-guides/);
  assert.match(sitemap, /https:\/\/www\.freshersorbit\.com/);
});

test("sitemap includes the directory and published guide URLs on the www canonical host without duplicates", async () => {
  const sitemapModule = loadTypeScriptModule("app/sitemap.ts", {
    "@/lib/supabase/client": {
      fetchPublicJobSitemapEntries: async () => [{ slug: "qa-role", created_at: null, updated_at: null }],
    },
    "@/lib/supabase/career-guides": {
      fetchPublishedCareerGuideSitemapEntries: async () => [
        { slug: "qa-career-guide", updated_at: "2026-11-21T00:00:00Z" },
        { slug: "qa-career-guide", updated_at: "2026-11-21T00:00:00Z" },
      ],
    },
  });
  const routes = await sitemapModule.default();
  const urls = routes.map((route) => route.url);

  assert.ok(urls.includes("https://www.freshersorbit.com/career-guides"));
  assert.ok(urls.includes("https://www.freshersorbit.com/career-guides/qa-career-guide"));
  assert.equal(urls.filter((url) => url === "https://www.freshersorbit.com/career-guides/qa-career-guide").length, 1);
  assert.ok(urls.every((url) => url.startsWith("https://www.freshersorbit.com/")));
});

test("sitemap keeps each successful URL source when the other query fails", async () => {
  async function renderSitemap(jobQuery, guideQuery) {
    const sitemapModule = loadTypeScriptModule("app/sitemap.ts", {
      "@/lib/supabase/client": { fetchPublicJobSitemapEntries: jobQuery },
      "@/lib/supabase/career-guides": { fetchPublishedCareerGuideSitemapEntries: guideQuery },
    });
    const messages = [];
    const originalError = console.error;
    console.error = (...args) => messages.push(args.map(String).join(" "));
    try {
      return { routes: await sitemapModule.default(), messages };
    } finally {
      console.error = originalError;
    }
  }

  const { routes: jobsOnly, messages: guideFailureMessages } = await renderSitemap(
    async () => [{ slug: "available-job", created_at: null, updated_at: null }],
    async () => { throw new Error("guide query failed"); },
  );
  assert.ok(jobsOnly.some(({ url }) => url.endsWith("/jobs/available-job")));
  assert.ok(jobsOnly.some(({ url }) => url.endsWith("/career-guides")));
  assert.equal(jobsOnly.some(({ url }) => url.endsWith("/career-guides/a-guide")), false);
  assert.ok(guideFailureMessages.some((message) => message.includes("Career Guide")));

  const { routes: guidesOnly, messages: jobFailureMessages } = await renderSitemap(
    async () => { throw new Error("job query failed"); },
    async () => [{ slug: "available-guide", updated_at: null }],
  );
  assert.ok(guidesOnly.some(({ url }) => url.endsWith("/career-guides/available-guide")));
  assert.equal(guidesOnly.some(({ url }) => url.endsWith("/jobs/available-job")), false);
  assert.ok(guidesOnly.some(({ url }) => url.endsWith("/career-guides")));
  assert.ok(jobFailureMessages.some((message) => message.includes("job sitemap")));

  const { routes: staticOnly, messages: bothFailureMessages } = await renderSitemap(
    async () => { throw new Error("job query failed"); },
    async () => { throw new Error("guide query failed"); },
  );
  assert.ok(staticOnly.some(({ url }) => url.endsWith("/career-guides")));
  assert.equal(staticOnly.some(({ url }) => url.includes("/jobs/")), false);
  assert.equal(staticOnly.some(({ url }) => url.match(/\/career-guides\/[^/]+$/)), false);
  assert.equal(bothFailureMessages.length, 2);
});

test("guide content renders all nine structured sections and omits empty optional sections", async () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const reactMarkdown = await import("react-markdown");
  const markdownModule = loadTsxComponent("components/career-guide-markdown.tsx", {
    "react-markdown": reactMarkdown,
  });
  const checklistModule = loadTsxComponent("components/career-guide-checklist.tsx", {
    "@/components/career-guide-markdown": markdownModule,
  });
  const { CareerGuideContent } = loadTsxComponent("components/career-guide-content.tsx", {
    "@/components/career-guide-checklist": checklistModule,
    "@/components/career-guide-markdown": markdownModule,
  });
  const guide = {
    content: {
      role_overview: {
        introduction: "A role overview.",
        subsections: [
          { title: "What QA means", description: "A **quality-focused** discipline." },
          { title: "Responsibilities", description: "Plan tests and report defects." },
          { title: "Quality practices", description: "Review outcomes and improve the process." },
        ],
      },
      skills_required: [
        { category: " programming languages ", skills: ["Testing", "Automation"] },
        { category: "DATA STRUCTURES & ALGORITHMS", skills: ["Communication"] },
        { category: "Object-Oriented Programming", skills: ["Encapsulation"] },
        { category: "Databases", skills: ["SQL"] },
        { category: "Operating Systems", skills: ["Processes"] },
        { category: "Computer Networks", skills: ["TCP/IP"] },
        { category: "Version Control", skills: ["Git"] },
        { category: "Problem Solving", skills: ["Debugging"] },
        { category: "Communication Skills", skills: ["Writing"] },
      ],
      programming_languages_and_tools: { languages: ["JavaScript"], tools: ["Playwright"] },
      core_concepts: ["Test design", "Regression", "Bug lifecycle"],
      practical_projects: [{ title: "Test a sample app", description: "Create and run a test plan.", skills: ["Playwright"] }],
      interview_preparation: ["Review testing fundamentals."],
      interview_questions: [{ question: "What is regression testing?", answer_outline: "Retest changes." }],
      resume_preparation: ["Describe measurable project work."],
      learning_roadmap: [{ stage: "Foundations", outcome: "Understand test design", steps: ["Write test cases"] }],
      interview_checklist: ["Review data structures", "Prepare behavioral answers"],
      recommended_resources: [
        { name: "Playwright Docs", description: "Official documentation", url: "https://playwright.dev", category: "Documentation" },
      ],
      career_growth: {
        introduction: "QA engineers can grow into Automation or SDET roles.",
        paths: ["QA Engineer to SDET to Test Architect"],
        quick_advice: "Learn coding fundamentals early.",
      },
      final_advice: "Keep learning and practicing edge case testing.",
      skills_required_tip: "Focus on fundamentals first.",
      practical_projects_tip: "Add tests to your GitHub repositories.",
      resume_preparation_tip: "Quantify defect detection metrics.",
    },
  };
  const markup = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide }));
  assert.match(markup, /<strong[^>]*>quality-focused<\/strong>/);
  for (const heading of [
    "Role Overview",
    "Skills",
    "Practical Projects",
    "Interview Preparation",
    "Common Interview Questions",
    "Resume Preparation",
    "Learning Roadmap",
    "Interview Checklist",
    "Recommended Learning Resources",
    "Career Growth",
    "Final Advice",
  ]) {
    assert.ok(markup.includes(heading), `missing rendered heading ${heading}`);
  }
  for (const value of [
    "A role overview.",
    "What QA means",
    "quality-focused",
    "Responsibilities",
    "Programming Languages",
    "DATA STRUCTURES &amp; ALGORITHMS",
    "Object-Oriented Programming",
    "Databases",
    "Operating Systems",
    "Computer Networks",
    "Version Control",
    "Problem Solving",
    "Communication Skills",
    "Testing",
    "JavaScript",
    "Playwright",
    "Test design",
    "Test a sample app",
    "Review testing fundamentals.",
    "What is regression testing?",
    "Describe measurable project work.",
    "Foundations",
    "Write test cases",
    "Review data structures",
    "Playwright Docs",
    "https://playwright.dev",
    "QA engineers can grow into Automation or SDET roles.",
    "QA Engineer to SDET to Test Architect",
    "Learn coding fundamentals early.",
    "Keep learning and practicing edge case testing.",
    "Focus on fundamentals first.",
    "Add tests to your GitHub repositories.",
    "Quantify defect detection metrics.",
  ]) {
    assert.ok(markup.includes(value), `missing rendered content ${value}`);
  }

  // Check safe external link attributes
  assert.ok(markup.includes('target="_blank"'));
  assert.ok(markup.includes('rel="noopener noreferrer"'));

  // Role subsections retain their palette; skills use transparent framing, white cards and category-level chip colors.
  assert.match(markup, /grid grid-cols-1 gap-4 md:grid-cols-2/);
  assert.match(markup, /grid grid-cols-1 items-stretch gap-5 md:grid-cols-2/);
  assert.match(markup, /bg-sage-light\/70/);
  assert.match(markup, /bg-sand-light\/80/);
  assert.match(markup, /bg-terracotta-soft\/70/);

  const skillsSection = markup.match(/<section id="skills"[\s\S]*?<\/section>/)?.[0];
  assert.ok(skillsSection, "Skills section should render");
  assert.match(skillsSection, /class="scroll-mt-24"/);
  assert.doesNotMatch(skillsSection, /<svg\b/);
  assert.doesNotMatch(skillsSection, /rounded-xl border border-sand bg-white p-5 shadow-card/);

  const skillCards = [...skillsSection.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)];
  assert.equal(skillCards.length, 12);
  assert.ok(skillCards.every(([, attributes]) => /rounded-xl/.test(attributes)
    && /border-sand/.test(attributes)
    && /bg-white/.test(attributes)
    && /shadow-subtle/.test(attributes)));
  const expectedChipColors = ["bg-sage-soft", "bg-sand", "bg-terracotta-soft"];
  const skillsPerCard = [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3];
  skillCards.forEach(([, , card], index) => {
    const color = expectedChipColors[index % expectedChipColors.length];
    const coloredChips = [...card.matchAll(/<span class="([^"]*\bbg-(?:sage-soft|sand|terracotta-soft)\b[^"]*)">/g)];
    assert.equal(coloredChips.length, skillsPerCard[index], `unexpected chip count in category ${index + 1}`);
    assert.ok(coloredChips.every(([, classes]) => classes.includes(color)), `category ${index + 1} should use ${color}`);
  });

  const customCategory = renderToStaticMarkup(React.createElement(CareerGuideContent, {
    guide: { content: { skills_required: [{ category: "  Custom Area  ", skills: ["A skill"] }] } },
  }));
  assert.match(customCategory, /Custom Area/);
  assert.doesNotMatch(customCategory, /<svg\b/);

  const emptyOptional = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide: { content: {} } }));
  assert.doesNotMatch(emptyOptional, /Role Overview|Practical Projects|Learning Roadmap|Interview Checklist|Recommended Learning Resources|Career Growth|Final Advice/);
});

test("Practical Work renders with its custom heading, description, Markdown, and skills", async () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const reactMarkdown = await import("react-markdown");
  const markdownModule = loadTsxComponent("components/career-guide-markdown.tsx", { "react-markdown": reactMarkdown });
  const checklistModule = loadTsxComponent("components/career-guide-checklist.tsx", {
    "@/components/career-guide-markdown": markdownModule,
  });
  const contentModule = loadTsxComponent("components/career-guide-content.tsx", {
    "@/components/career-guide-checklist": checklistModule,
    "@/components/career-guide-markdown": markdownModule,
  });
  const { CareerGuideContent, getCareerGuidePracticalSection } = contentModule;
  const content = {
    practical_work: {
      title: "Case Studies",
      description: "Explore **realistic business scenarios**.",
      items: [
        { title: "Campaign review", description: "Assess **campaign performance**.", skills: ["Research", "Analysis"] },
        { title: "Budget simulation", description: "Prepare a budget model." },
      ],
    },
  };
  const markup = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide: { content } }));
  const section = markup.match(/<section id="practical-work"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, "Practical Work section should render with its anchor");
  assert.match(section, /<h2[^>]*id="practical-work-heading"[^>]*>Case Studies<\/h2>/);
  assert.match(section, /Explore <strong[^>]*>realistic business scenarios<\/strong>/);
  assert.match(section, /Campaign review/);
  assert.match(section, /Assess <strong[^>]*>campaign performance<\/strong>/);
  assert.match(section, /Research/);
  assert.match(section, /Analysis/);
  assert.match(section, /Work item/);
  assert.match(section, /rounded-xl border border-sand bg-ivory\/60 shadow-subtle/);

  const page = readFileSync(resolve(process.cwd(), "app/career-guides/[slug]/page.tsx"), "utf8");
  assert.match(page, /const practicalSection = getCareerGuidePracticalSection\(content\)/);
  assert.match(page, /if \(practicalSection\) \{\s*tocItems\.push\(\{ id: practicalSection\.id, number: "03", title: practicalSection\.title \}\)/);
  assert.equal(getCareerGuidePracticalSection(content).id, "practical-work");
  assert.equal(getCareerGuidePracticalSection(content).title, "Case Studies");
});

test("Practical Projects take priority and Practical Work is the fallback", async () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const reactMarkdown = await import("react-markdown");
  const markdownModule = loadTsxComponent("components/career-guide-markdown.tsx", { "react-markdown": reactMarkdown });
  const checklistModule = loadTsxComponent("components/career-guide-checklist.tsx", {
    "@/components/career-guide-markdown": markdownModule,
  });
  const { CareerGuideContent, getCareerGuidePracticalSection } = loadTsxComponent("components/career-guide-content.tsx", {
    "@/components/career-guide-checklist": checklistModule,
    "@/components/career-guide-markdown": markdownModule,
  });
  const projects = [{ title: "Existing project", description: "Existing project description." }];
  const practicalWork = {
    title: "Portfolio Work",
    description: "Only used as fallback.",
    items: [{ title: "Alternative", description: "Alternative description." }],
  };
  const priorityContent = { practical_projects: projects, practical_work: practicalWork };
  const priorityMarkup = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide: { content: priorityContent } }));
  assert.match(priorityMarkup, /<section id="practical-projects"/);
  assert.match(priorityMarkup, /Existing project/);
  assert.doesNotMatch(priorityMarkup, /Portfolio Work|Only used as fallback|Alternative description/);
  assert.equal(getCareerGuidePracticalSection(priorityContent).id, "practical-projects");

  for (const content of [{ practical_work: practicalWork }, { practical_projects: [], practical_work: practicalWork }]) {
    const markup = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide: { content } }));
    assert.match(markup, /<section id="practical-work"/);
    assert.match(markup, /Portfolio Work/);
  }
});

test("empty or invalid practical content renders neither section and the TOC uses the chosen section anchor", async () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const reactMarkdown = await import("react-markdown");
  const markdownModule = loadTsxComponent("components/career-guide-markdown.tsx", { "react-markdown": reactMarkdown });
  const checklistModule = loadTsxComponent("components/career-guide-checklist.tsx", {
    "@/components/career-guide-markdown": markdownModule,
  });
  const { CareerGuideContent, getCareerGuidePracticalSection } = loadTsxComponent("components/career-guide-content.tsx", {
    "@/components/career-guide-checklist": checklistModule,
    "@/components/career-guide-markdown": markdownModule,
  });
  for (const content of [
    {},
    { practical_projects: [], practical_work: { title: "Case Studies", items: [] } },
    { practical_projects: [{ title: " ", description: "Description" }], practical_work: { title: " ", items: [{ title: "Work", description: " " }] } },
    { practical_work: { title: "Case Studies", items: [{ title: "Work", description: "Description", skills: [42] }] } },
  ]) {
    const markup = renderToStaticMarkup(React.createElement(CareerGuideContent, { guide: { content } }));
    assert.equal(getCareerGuidePracticalSection(content), null);
    assert.doesNotMatch(markup, /id="practical-projects"|id="practical-work"/);
  }

  const source = readFileSync(resolve(process.cwd(), "components/career-guide-content.tsx"), "utf8");
  assert.match(source, /id=\{practicalSection\.id\}[\s\S]*?title=\{practicalSection\.title\}/);
});
