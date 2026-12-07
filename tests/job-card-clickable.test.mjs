import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const jobCard = readFileSync(resolve(process.cwd(), "components/job-card.tsx"), "utf8");

test("the shared job card is one keyboard-accessible Link without nested links", () => {
  assert.match(jobCard, /<Link\s+href=\{jobUrl\}[\s\S]*?aria-label=\{`View details for \$\{listing\.title\} at \$\{listing\.company\}`\}[\s\S]*?>\s*<article/);
  assert.match(jobCard, /focus-visible:ring-2 focus-visible:ring-forest/);
  assert.match(jobCard, /cursor-pointer/);
  assert.equal((jobCard.match(/<Link\b/g) ?? []).length, 1);
  assert.doesNotMatch(jobCard, /<\/Link>\s*<\/article>/);
  assert.match(jobCard, /View Details &amp; Apply/);
});
