import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const form = readFileSync(resolve(process.cwd(), "components/admin-career-guide-form.tsx"), "utf8");

const editableContentSource = form.match(/function editableContent\(content\?: CareerGuideContent\): GuideEditorContent \{[\s\S]*?^\}/m)?.[0];
assert.ok(editableContentSource, "editableContent helper should exist");
const editableContentModule = { exports: {} };
const editableContentOutput = ts.transpileModule(`${editableContentSource}\nmodule.exports = editableContent;`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
new Function("module", "exports", editableContentOutput)(editableContentModule, editableContentModule.exports);
const { exports: editableContent } = editableContentModule;

const moveHelper = form.match(/function moveListItem<T>\([\s\S]*?\n}/)?.[0];
assert.ok(moveHelper, "moveListItem helper should exist");
const { outputText } = ts.transpileModule(`${moveHelper}\nmodule.exports = moveListItem;`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const helperModule = { exports: {} };
new Function("module", "exports", outputText)(helperModule, helperModule.exports);
const { exports: moveListItem } = helperModule;

test("list reordering moves subsection, skill and category entries while respecting boundaries", () => {
  const values = ["first", "second", "third"];
  assert.deepEqual(moveListItem(values, 1, 0), ["second", "first", "third"]);
  assert.deepEqual(moveListItem(values, 1, 2), ["first", "third", "second"]);
  assert.equal(moveListItem(values, 0, -1), values);
  assert.equal(moveListItem(values, 2, 3), values);
});

test("Role Overview editor exposes editable, reorderable subsections and guarded deletion", () => {
  assert.match(form, /introduction: content\?\.role_overview\?\.introduction \?\? ""/);
  assert.match(form, /subsections: \(content\?\.role_overview\?\.subsections \?\? \[\]\)\.map/);
  assert.match(form, /Subsection \$\{index \+ 1\} title/);
  assert.match(form, /Description \(Markdown supported\)/);
  assert.match(form, /Move subsection \$\{index \+ 1\} up/);
  assert.match(form, /Move subsection \$\{index \+ 1\} down/);
  assert.match(form, /disabled=\{index === 0\}/);
  assert.match(form, /disabled=\{index === content\.role_overview\.subsections\.length - 1\}/);
  assert.match(form, /Delete this subsection\?/);
  assert.match(form, /Add subsection/);
});

test("Skills Required editor supports custom categories, skill editing, ordering and deletion", () => {
  assert.match(form, /skills_required: \(content\?\.skills_required \?\? \[\]\)\.map/);
  assert.match(form, /placeholder="Enter a custom skill category"/);
  assert.match(form, /allowReorder\s+addItemLabel="Add skill"/);
  assert.match(form, /Move skill category \$\{groupIndex \+ 1\} up/);
  assert.match(form, /Move skill category \$\{groupIndex \+ 1\} down/);
  assert.match(form, /disabled=\{groupIndex === 0\}/);
  assert.match(form, /disabled=\{groupIndex === content\.skills_required\.length - 1\}/);
  assert.match(form, /Delete this skill category and all its skills\?/);
  assert.match(form, /Add skill group/);
});

test("editor keeps the existing JSONB field names and form serialization", () => {
  assert.match(form, /formData\.set\("content", JSON\.stringify\(normalizeCareerGuideContentForSubmission\(content\)\)\)/);
  assert.match(form, /role_overview: \{\s*\.\.\.previous\.role_overview,\s*subsections:/);
  assert.match(form, /skills_required: previous\.skills_required\.map/);
  assert.match(form, /skills_required: moveListItem\(previous\.skills_required/);
  assert.match(form, /subsections: \[\.\.\.previous\.role_overview\.subsections, \{ title: "", description: "" \}\]/);
  assert.match(form, /skills_required: \[\.\.\.previous\.skills_required, \{ category: "", skills: \[\] \}\]/);
  assert.match(form, /skills_required: previous\.skills_required\.filter/);
  assert.match(form, /items\.filter\(\(_, itemIndex\) => itemIndex !== index\)/);
  assert.match(form, /practical_projects: \(content\?\.practical_projects \?\? \[\]\)\.map/);
  assert.match(form, /practical_projects: previous\.practical_projects\.filter/);
});

test("existing practical_work initializes for editing and absent sections stay absent", () => {
  const source = {
    practical_work: {
      title: "Case Studies",
      description: "Explore practical scenarios.",
      items: [{ title: "Analyze a campaign", description: "Review outcomes.", skills: ["Analysis"] }],
    },
  };
  const initialized = editableContent(source);
  assert.deepEqual(initialized.practical_work, source.practical_work);
  assert.notEqual(initialized.practical_work, source.practical_work);
  assert.notEqual(initialized.practical_work.items[0], source.practical_work.items[0]);
  assert.equal(Object.hasOwn(editableContent({}), "practical_work"), false);
});

test("Practical Work editor supports section creation, item editing, skills, and removal", () => {
  assert.match(form, /practical_work: \{ title: "Practical Work", items: \[\] \}/);
  assert.match(form, /Add Practical Work section/);
  assert.match(form, /label="Section heading"/);
  assert.match(form, /label="Section description \(optional\)"/);
  assert.match(form, /Add practical work item/);
  assert.match(form, /items: \[\.\.\.previous\.practical_work\.items, \{ title: "", description: "" \}\]/);
  assert.match(form, /items: previous\.practical_work\.items\.filter\(\(_, itemIndex\) => itemIndex !== index\)/);
  assert.match(form, /label="Item skills \(optional\)"/);
  assert.match(form, /addItemLabel="Add skill"/);
  assert.match(form, /itemIndex === index \? \{ \.\.\.workItem, skills \}/);
  assert.match(form, /itemIndex === index \? \{ \.\.\.workItem, title: event\.target\.value \}/);
  assert.match(form, /itemIndex === index \? \{ \.\.\.workItem, description: event\.target\.value \}/);
  assert.match(form, /formData\.set\("content", JSON\.stringify\(normalizeCareerGuideContentForSubmission\(content\)\)\)/);
});
