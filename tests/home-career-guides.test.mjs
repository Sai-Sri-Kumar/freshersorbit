import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const component = readFileSync(resolve(process.cwd(), "components/home-career-guides.tsx"), "utf8");
const homepage = readFileSync(resolve(process.cwd(), "app/page.tsx"), "utf8");

test("homepage Career Guides section uses exactly the requested published guides and listing route", () => {
  const guides = [...component.matchAll(/title: "([^"]+)",\s*slug: "([^"]+)"/g)]
    .map(([, title, slug]) => ({ title, slug }));
  assert.deepEqual(guides, [
    { title: "Frontend Developer Career Guide", slug: "frontend-developer" },
    { title: "AWS Cloud Engineer Career Guide", slug: "aws-cloud-engineer-career-guide-for-freshers" },
    { title: "Digital Marketing Career Guide for Freshers", slug: "digital-marketing-career-guide-for-freshers" },
  ]);
  assert.match(component, /href=\{`\/career-guides\/\$\{encodeURIComponent\(guide\.slug\)\}`\}/);
  assert.match(component, /href="\/career-guides"/);
  assert.equal((component.match(/Read guide/g) ?? []).length, 1);
  assert.doesNotMatch(component, /supabase|fetchCareerGuide/i);
});

test("homepage Career Guides cards use spacious responsive sizing", () => {
  assert.match(component, /min-h-\[150px\].*rounded-2xl/);
  assert.match(component, /grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3/);
  assert.match(component, /px-5 py-5 sm:px-6 sm:py-6/);
  assert.match(component, /bg-\[#733514\]/);
});

test("the full Career Guide card is one keyboard-accessible link without nested links", () => {
  const guideCardStart = component.indexOf("<Link\n              key={guide.slug}");
  const guideCardEnd = component.indexOf("</Link>", guideCardStart);
  assert.notEqual(guideCardStart, -1);
  assert.notEqual(guideCardEnd, -1);

  const guideCard = component.slice(guideCardStart, guideCardEnd);
  assert.match(guideCard, /href=\{`\/career-guides\/\$\{encodeURIComponent\(guide\.slug\)\}`\}/);
  assert.match(guideCard, /<article[\s\S]*Read guide[\s\S]*<\/span>/);
  assert.equal((guideCard.match(/<Link\b/g) ?? []).length, 1);
  assert.match(guideCard, /focus-visible:outline-2/);
});

test("homepage Career Guides section sits between the jobs feed and social CTA", () => {
  assert.match(homepage, /<\/JobDiscoveryProvider>\s*<HomeCareerGuides\s*\/>\s*<SocialMediaCta\s*\/>/);
});
