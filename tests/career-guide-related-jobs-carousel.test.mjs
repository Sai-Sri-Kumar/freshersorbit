import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const carousel = readFileSync(resolve(process.cwd(), "components/related-jobs-carousel.tsx"), "utf8");
const guidePage = readFileSync(resolve(process.cwd(), "app/career-guides/[slug]/page.tsx"), "utf8");
const homePage = readFileSync(resolve(process.cwd(), "app/page.tsx"), "utf8");
const discovery = readFileSync(resolve(process.cwd(), "components/job-discovery.tsx"), "utf8");

test("related jobs reuse JobCard in a responsive, scroll-snapping horizontal carousel", () => {
  assert.match(carousel, /<JobCard listing=\{job\} wrapContent \/>/);
  assert.match(carousel, /overflow-x-auto/);
  assert.match(carousel, /snap-x snap-mandatory/);
  assert.match(carousel, /shrink-0 snap-start basis-\[88%\].*sm:basis-\[calc\(50%_-_0\.5rem\)\].*lg:basis-\[calc\(33\.333333%_-_0\.666667rem\)\]/);
  assert.match(carousel, /scrollBy\(\{[\s\S]*behavior: "smooth"/);
  assert.match(carousel, /Show previous related jobs/);
  assert.match(carousel, /Show next related jobs/);
  assert.match(carousel, /tabIndex=\{0\}/);
});

test("Browse all jobs links to homepage jobs with the current canonical Role Family ID", () => {
  assert.match(guidePage, /\?role=\$\{encodeURIComponent\(guide\.role_family_id\)\}#jobs/);
  assert.match(homePage, /parseRoleFamilyFilter\(requestedRole\)/);
  assert.match(discovery, /params\.set\("role", selectedRoleFamilyId\)/);
});
