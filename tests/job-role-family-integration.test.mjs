import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const read = (file) => readFileSync(resolve(process.cwd(), file), "utf8");
const form = read("components/admin-job-form.tsx");
const createPage = read("app/admin/jobs/create/page.tsx");
const editPage = read("app/admin/jobs/[id]/edit/page.tsx");

test("create and edit pages load role-family options through the admin data-access function", () => {
  for (const page of [createPage, editPage]) {
    assert.match(page, /fetchRoleFamiliesForAdmin\(\)/);
    assert.match(page, /roleFamiliesError/);
    assert.match(page, /roleFamilies=\{roleFamilies\}/);
  }
});

test("role-family selector is optional, starts unassigned and offers active families", () => {
  assert.match(form, /Role Family \(Optional\)/);
  assert.match(form, /family\.is_active \|\|/);
  assert.match(form, /<option value="">Unassigned<\/option>/);
  assert.match(form, /value=\{formData\.role_family_id \?\? ""\}/);
  assert.match(form, /role_family_id: event\.target\.value \|\| null/);
});

test("editing retains an existing inactive assignment and permits clearing it", () => {
  assert.match(form, /role_family_id: initialJob\.role_family_id \?\? null/);
  assert.match(form, /mode === "edit" && family\.id === currentRoleFamilyId/);
  assert.match(form, /Existing assignment/);
  assert.match(form, /allowInactiveId: mode === "edit" \? initialJob\?\.role_family_id \?\? null : null/);
  assert.match(form, /const importedRoleFamily = Object\.prototype\.hasOwnProperty\.call\(importedRecord, "role_family_id"\)/);
  assert.match(form, /importedRoleFamily[\s\S]*?jsonValidationResult\.data\.role_family_id \?\? null[\s\S]*?: formData\.role_family_id \?\? null/);
});

test("manual and JSON import saves persist the validated role-family UUID", () => {
  assert.match(form, /role_family_id: validation\.data\.role_family_id \?\? null/);
  assert.match(form, /Role Family: \{roleFamilyLabel\(entry\.validation\.data\.role_family_id\)\}/);
  assert.match(form, /Role Family:\s*<\/span>[\s\S]*?roleFamilyLabel\(jsonValidationResult\.data\.role_family_id\)/);
});

test("unavailable, inactive and missing role-family errors are surfaced to administrators", () => {
  assert.match(read("lib/admin-job-import.ts"), /Role Family could not be verified because the registry is unavailable/);
  assert.match(read("lib/admin-job-import.ts"), /Role Family “\$\{family\.name\}” is inactive/);
  assert.match(read("lib/admin-job-import.ts"), /This Role Family does not exist/);
  assert.match(form, /New Role Family assignments must use an active family/);
  assert.match(form, /The selected Role Family no longer exists/);
});
