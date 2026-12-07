import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const read = (path) => readFileSync(resolve(process.cwd(), path), "utf8");
const createPage = read("app/admin/career-guides/create/page.tsx");
const editPage = read("app/admin/career-guides/[id]/edit/page.tsx");
const listingPage = read("app/admin/career-guides/page.tsx");
const form = read("components/admin-career-guide-form.tsx");
const list = read("components/admin-career-guides-list.tsx");
const action = read("app/admin/career-guides/actions.ts");
const service = read("lib/supabase/career-guides.ts");

test("Career Guide create and edit routes load registry options through the admin data layer", () => {
  for (const page of [createPage, editPage]) {
    assert.match(page, /fetchRoleFamiliesForAdmin\(\)/);
    assert.match(page, /roleFamilies=\{roleFamilies\}/);
    assert.match(page, /roleFamiliesError=\{roleFamiliesError\}/);
  }
});

test("create selector requires an explicit active UUID and blocks creation when no active family exists", () => {
  assert.match(form, /name="role_family_id"[\s\S]*?required/);
  assert.match(form, /value=\{metadata\.role_family_id\}/);
  assert.match(form, /family\.name/);
  assert.match(form, /activeRoleFamilies = roleFamilies\.filter\(\(family\) => family\.is_active\)/);
  assert.match(form, /mode === "create"[\s\S]*?family\.is_active/);
  assert.match(form, /disabled=\{pending \|\| !roleFamilyResolved\}/);
  assert.doesNotMatch(form, /name="role_family"/);
  assert.doesNotMatch(form, /<option value="">Unassigned/);
});

test("edit selector retains only the existing inactive assignment and offers no clear option", () => {
  assert.match(form, /role_family_id: initialGuide\?\.role_family_id \?\? ""/);
  assert.match(form, /family\.is_active \|\| \(mode === "edit" && family\.id === currentFamilyId\)/);
  assert.match(form, /metadata\.role_family_id === currentFamilyId[\s\S]*?selectedFamily\?\.is_active === false/);
  assert.match(form, /mode === "edit" && !currentFamily[\s\S]*?Saving is disabled until it is available/);
  assert.doesNotMatch(form, /<option value="">Unassigned/);
});

test("admin listing resolves UUID assignments to family names and handles legacy rows", () => {
  assert.match(listingPage, /fetchRoleFamiliesForAdmin\(\)/);
  assert.match(list, /roleFamilies\.find\(\(family\) => family\.id === guide\.role_family_id\)\?\.name/);
  assert.match(list, /Unassigned · legacy \$\{guide\.role_family\}/);
});

test("server action forwards the UUID and the write service resolves legacy slug from the registry", () => {
  assert.match(action, /role_family_id: formData\.has\("role_family_id"\)[\s\S]*?: undefined/);
  assert.match(action, /Older forms may still submit the legacy field; it is deliberately ignored\.[\s\S]*?"role_family"/);
  assert.match(service, /const roleFamily = await requireRoleFamilyForWrite\(client, fields\.role_family_id\)/);
  assert.match(service, /role_family: roleFamily\.slug/);
  assert.match(service, /withoutLegacyRoleFamily\(candidate\)/);
  assert.match(service, /fields\.role_family_id === undefined[\s\S]*?existing\.role_family_id/);
  assert.match(service, /if \(!family\.is_active && roleFamilyId !== allowInactiveId\)/);
});

test("family ID is not subject to a one-guide-per-family duplicate check", () => {
  assert.doesNotMatch(service, /duplicate.*role.?family|role_family_id.*unique/i);
  assert.match(service, /error\.code === "23505"/);
  assert.match(service, /with this slug already exists/i);
});
