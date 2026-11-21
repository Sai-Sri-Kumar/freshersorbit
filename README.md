This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Production environment variables

Configure variables in the Vercel project’s Production environment. The application uses the following variables; do not commit their values.

| Variable | Deployment requirement | Visibility | Used for | Obtain or configure at |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Required for the website | Public; `NEXT_PUBLIC_` values are included in the browser bundle | Supabase browser, server and public listing clients | Supabase project API settings; copy the project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Required for the website | Public; `NEXT_PUBLIC_` values are included in the browser bundle | Supabase browser, server and public listing clients | Supabase project API settings; use the publishable key. Database RLS must protect access. |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for cleanup dry-run and deletion; otherwise not required by the public website | Server-only secret; never expose it to browser code | Creates the privileged Supabase client used by the cleanup route | Supabase project API settings; store only as a Vercel server environment variable. |
| `CRON_SECRET` | Required to access the cleanup endpoint; otherwise not required by the public website | Server-only secret; never publish or commit it | Bearer-token authorization for the cleanup API | Generate a long, random secret and configure it as a Vercel server environment variable. Vercel Cron uses it for the Authorization bearer header. |
| `EXPIRED_JOB_CLEANUP_DELETE_ENABLED` | Required for deletion after the dry-run is approved; keep `false` until then | Server-only configuration | Application-side guard for permanent cleanup deletion; only the exact value `true` enables this guard | Configure in Vercel Production; set to `true` only after the approved dry-run. |

### Expired-job cleanup production sequence

Cleanup is a permanent deletion process. Dry-run is the default; deletion requires both the application flag and the Supabase database switch. Never expose `CRON_SECRET` or `SUPABASE_SERVICE_ROLE_KEY` through a `NEXT_PUBLIC_` variable, source control, logs or client-side code.

The dry-run endpoint itself requires `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY`. Configure those server-side credentials with `EXPIRED_JOB_CLEANUP_DELETE_ENABLED` unset or `false` before the initial dry-run. Then follow this sequence:

1. Apply and verify `202611120001_expired_job_cleanup_dry_run.sql` and `202611130001_expired_job_cleanup_deletion.sql` in the intended production Supabase project.
2. Keep `expired_job_cleanup_config.deletion_enabled` false and the application deletion flag false while running the production dry-run.
3. Review the complete candidate list, effective expiry and deletion-eligibility timestamp; approve the list before proceeding.
4. Confirm the production server-side credentials are configured and protected. Keep the application deletion flag false until approval is complete.
5. Enable the database switch and set `EXPIRED_JOB_CLEANUP_DELETE_ENABLED` to `true` only after the dry-run approval.
6. Activate the approved daily Vercel Cron configuration from `vercel-cron.approval-template.json` as the root `vercel.json` configuration.
7. Verify the first scheduled execution result and matching audit records in `expired_job_cleanup_audit`.

Do not configure or activate the Cron schedule before the dry-run is approved and both deletion switches are intentionally enabled. Never publish or commit the cron secret or Supabase service-role key.
