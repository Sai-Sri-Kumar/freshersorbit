# GATES.md — Create/Edit Job Management with JSON Import

## Summary
Implement the complete Create/Edit Job workflow at `/admin/jobs/create` and `/admin/jobs/[id]/edit` for FreshersOrbit.
Supports structured manual entry and one-click JSON import (paste or file upload) with instant schema validation and live preview.

## Acceptance Gates

### G1: TypeCheck Pass
- Runnable check verifying TypeScript compiles with zero errors.
  CHECK: npm run build
  EXPECT: Finished TypeScript

### G2: Lint Pass
- Runnable check verifying ESLint passes with zero errors.
  CHECK: npm run lint
  EXPECT: 

### G3: Build Pass
- Runnable check verifying Next.js production build succeeds with all dynamic admin routes.
  CHECK: npm run build
  EXPECT: ✓ Generating static pages

### G4: Design System & Editorial Fidelity
- Create and Edit pages implement the editorial Stitch design (`stitch-reference/freshersorbit_admin_create_edit_job_form/code.html`):
  - Sticky editorial header with state badges and quick actions
  - Two-column responsive layout (main content 8 cols, sidebar 4 cols)
  - Color palette (#243D32, #F7F5EF, #343A35, #DCE6DA, #E9E4D9, #B66A45)
  - Newsreader headings and Inter body fonts

### G5: Complete Manual Job Creation & Edit Mode
- Form fields for:
  - Title, Company Name, Location, Employment Type
  - Description, Eligibility, Skills (as taggable chips or comma list)
  - Salary Disclosed toggle, Salary Min, Salary Max, Currency
  - Application URL, Source URL, Deadline, Expiry
  - Publication Status (draft, published, closed, expired)
  - Verification Status (unverified, verified, needs_recheck, rejected)
- Auto-generates clean, URL-safe slug from company + title with collision avoidance.
- Preserves existing record ID and metadata on edit.

### G6: Robust JSON Import Workflow
- Dual input mode: Paste JSON text or upload local `.json` file.
- Client-side validation: Syntax parsing, required field checks, type and enum validation, clear actionable error display.
- Interactive Preview card before committing.
- Single-click "Import & Create Job" (with safe defaults: draft, unverified if omitted) or "Apply to Form".

### G7: Security & RLS Compliance
- Respects Supabase SSR cookie authentication and RLS write policies.
- Validates user identity and admin role server-side.
- Never exposes service-role keys.
