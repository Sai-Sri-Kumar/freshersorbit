import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import ReactMarkdown from "react-markdown";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(resolve(process.cwd(), "components/career-guide-markdown.tsx"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
});
const loadedModule = { exports: {} };
const localRequire = (id) => id === "react-markdown"
  ? { __esModule: true, default: ReactMarkdown }
  : require(id);
new Function("module", "exports", "require", outputText)(loadedModule, loadedModule.exports, localRequire);

const {
  CareerGuideMarkdown,
  prepareProjectMarkdown,
  safeCareerGuideMarkdownUrl,
} = loadedModule.exports;
const render = (element) => renderToStaticMarkup(element);

function loadTsxComponent(relativePath, dependencies = {}) {
  const componentSource = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const component = ts.transpileModule(componentSource, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  const componentModule = { exports: {} };
  const componentRequire = (id) => Object.hasOwn(dependencies, id) ? dependencies[id] : require(id);
  new Function("module", "exports", "require", component.outputText)(componentModule, componentModule.exports, componentRequire);
  return componentModule.exports;
}

test("Career Guide Markdown renders bold, italic, paragraphs, lists, headings and safe links", () => {
  const html = render(CareerGuideMarkdown({
    children: "A **Frontend Developer** builds *interactive* websites.\n\n## Key responsibilities\n\n- Build components.\n- Integrate APIs.\n\n1. Test changes.\n2. Review results.\n\n[Documentation](https://example.com/docs)",
  }));

  assert.match(html, /<strong[^>]*>Frontend Developer<\/strong>/);
  assert.match(html, /<em>interactive<\/em>/);
  assert.match(html, /<p[^>]*>A /);
  assert.match(html, /<h3[^>]*>Key responsibilities<\/h3>/);
  assert.match(html, /<ul[^>]*>[\s\S]*<li[^>]*>Build components\.<\/li>[\s\S]*<li[^>]*>Integrate APIs\.<\/li>/);
  assert.match(html, /<ol[^>]*>[\s\S]*<li[^>]*>Test changes\.<\/li>[\s\S]*<li[^>]*>Review results\.<\/li>/);
  assert.match(html, /href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer"/);
});

test("plain text remains readable and raw HTML is not interpreted", () => {
  const html = render(CareerGuideMarkdown({ children: "Plain text stays visible.\nSecond line." }));
  assert.match(html, /Plain text stays visible\./);
  assert.match(html, /Second line\./);

  const unsafeHtml = render(CareerGuideMarkdown({ children: "<img src=x onerror=alert(1)>Safe text" }));
  assert.doesNotMatch(unsafeHtml, /<img|onerror|alert\(1\)/i);
  assert.match(unsafeHtml, /Safe text/);
});

test("project labels stay emphasized without duplicating existing Markdown bold markers", () => {
  const plainLabel = prepareProjectMarkdown("Objective: **What to implement:** build and test the feature.\n\nDeliverables: a working demo.");
  const html = render(CareerGuideMarkdown({ children: plainLabel }));

  assert.match(html, /<strong[^>]*>Objective:<\/strong>/);
  assert.match(html, /<strong[^>]*>What to implement:<\/strong>/);
  assert.match(html, /<strong[^>]*>Deliverables:<\/strong>/);
  assert.doesNotMatch(html, /<strong[^>]*><strong/);
});

test("link sanitizer rejects executable and unsupported schemes while allowing safe destinations", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,hi", "file:///tmp/a", "ftp://example.com/file", "//example.com/path"]) {
    assert.equal(safeCareerGuideMarkdownUrl(url), "", `${url} should be rejected`);
  }
  assert.equal(safeCareerGuideMarkdownUrl("https://example.com"), "https://example.com");
  assert.equal(safeCareerGuideMarkdownUrl("mailto:help@example.com"), "mailto:help@example.com");
  assert.equal(safeCareerGuideMarkdownUrl("/career-guides/qa"), "/career-guides/qa");
  assert.equal(safeCareerGuideMarkdownUrl("#role-overview"), "#role-overview");
});

test("optional sections remain guarded by their existing content checks", () => {
  const page = readFileSync(resolve(process.cwd(), "components/career-guide-content.tsx"), "utf8");
  assert.match(page, /roleIntroduction \|\| roleSubsections\.length/);
  assert.match(page, /roleSubsections\.map/);
  assert.match(page, /skillsTip \?/);
  assert.match(page, /practicalSection\.tip \?/);
  assert.match(page, /practicalSection \?/);
  assert.match(page, /item\.answer_outline\?\.trim\(\) \?/);
  assert.match(page, /stage\.outcome\?\.trim\(\) \?/);
  assert.match(page, /growthIntro \?/);
  assert.match(page, /growthAdvice \?/);
  assert.match(page, /finalAdvice \?/);

  const { CareerGuideContent: Content } = loadTsxComponent("components/career-guide-content.tsx", {
    "@/components/career-guide-checklist": { InteractiveChecklist: () => null },
    "@/components/career-guide-markdown": { CareerGuideMarkdown, prepareProjectMarkdown },
  });
  const groupedSkills = render(Content({
    guide: { content: { skills_required: [{ category: "QA Automation", skills: ["Playwright", "Test design"] }] } },
  }));
  assert.match(groupedSkills, /QA Automation/);
  assert.match(groupedSkills, /Playwright/);
  assert.match(groupedSkills, /Test design/);
  assert.doesNotMatch(groupedSkills, /Role Overview|Practical Projects|Interview Preparation|Learning Roadmap|Final Advice/);

  const emptyGuide = render(Content({
    guide: {
      content: {
        role_overview: { introduction: "", subsections: [] },
        skills_required: [],
        practical_projects: [],
        interview_preparation: [],
        interview_questions: [],
        resume_preparation: [],
        learning_roadmap: [],
        interview_checklist: [],
        recommended_resources: [],
        career_growth: { introduction: "", paths: [], quick_advice: "" },
        final_advice: "",
      },
    },
  }));
  assert.doesNotMatch(emptyGuide, /Role Overview|Skills|Practical Projects|Interview Preparation|Common Interview Questions|Resume Preparation|Learning Roadmap|Interview Checklist|Recommended Learning Resources|Career Growth|Final Advice/);
});
