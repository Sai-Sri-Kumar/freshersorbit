import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(resolve(process.cwd(), "lib/role-families.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const loaded = { exports: {} };
new Function("module", "exports", "require", outputText)(loaded, loaded.exports, require);
const { validateRoleFamilyInput, slugifyRoleFamilyName, roleFamilySlugAfterNameChange } = loaded.exports;

const valid = (overrides = {}) => ({
  name: "Software Testing",
  slug: "software-testing",
  description: null,
  industry: null,
  is_active: true,
  display_order: 0,
  ...overrides,
});

test("role family requires a trimmed non-empty name", () => {
  assert.equal(validateRoleFamilyInput(valid({ name: "  QA Roles  " })).data.name, "QA Roles");
  assert.equal(validateRoleFamilyInput(valid({ name: "  " })).errors.name, "Name is required.");
});

test("role family slug must be lowercase kebab-case", () => {
  assert.equal(validateRoleFamilyInput(valid({ slug: "qa-engineer-2" })).isValid, true);
  for (const slug of ["", "QA-Engineer", "qa_engineer", "qa--engineer", "-qa"]) {
    assert.ok(validateRoleFamilyInput(valid({ slug })).errors.slug, `expected ${slug} to fail`);
  }
});

test("slug generation is deterministic and manual slug edits are preserved", () => {
  assert.equal(slugifyRoleFamilyName("  QA & Testing — India  "), "qa-testing-india");
  assert.equal(roleFamilySlugAfterNameChange("Software QA", "custom-family", true), "custom-family");
  assert.equal(roleFamilySlugAfterNameChange("Software QA", "", false), "software-qa");
});

test("description and free-text industry are optional", () => {
  const result = validateRoleFamilyInput(valid({ description: "  ", industry: "Cloud & Technology" }));
  assert.equal(result.isValid, true);
  assert.equal(result.data.description, null);
  assert.equal(result.data.industry, "Cloud & Technology");
});

test("display order requires an integer and active status requires a boolean", () => {
  assert.equal(validateRoleFamilyInput(valid({ display_order: -3 })).isValid, true);
  assert.ok(validateRoleFamilyInput(valid({ display_order: 1.5 })).errors.display_order);
  assert.ok(validateRoleFamilyInput(valid({ is_active: "true" })).errors.is_active);
});

test("optional text rejects non-text values", () => {
  assert.ok(validateRoleFamilyInput(valid({ industry: 42 })).errors.industry);
  assert.ok(validateRoleFamilyInput(valid({ description: {} })).errors.description);
});

test("unsupported input fields are rejected", () => {
  assert.ok(validateRoleFamilyInput(valid({ unexpected: "value" })).errors.unexpected);
});
