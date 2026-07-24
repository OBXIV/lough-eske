# Lough Eske - Agent Runbook

Multi-tenant brokerage OS. Next.js App Router, Tailwind v4 tokens in `app/globals.css`, Supabase Postgres with RLS, Vercel deployments. Full environment model in `docs/ENVIRONMENTS.md`.

## Environments
- Dev: local `npm run dev` (port 8060 via `.claude/launch.json`), Supabase `lough-eske-dev`. Local dev has no `DATABASE_URL`, so tenant writes and drag interactions are disabled; demo data comes from `lib/data/demo.ts`.
- Stage: Vercel Preview deployments of feature branches, Supabase `lough-eske-stage`, behind Vercel SSO.
- Prod: Vercel Production from `main`, Supabase `lough-eske-prod`. Never touch without explicit operator confirmation.

## Credentials and access
- `.env.stage.local` (gitignored) holds `MIGRATION_DATABASE_URL` (session pooler) and `VERCEL_AUTOMATION_BYPASS_SECRET`. If they are placeholders, ask the operator to fill them; do not hunt for credentials elsewhere.
- Reach protected Previews by appending `?x-vercel-protection-bypass=<secret>&x-vercel-set-bypass-cookie=true` to any preview URL.
- Vercel CLI and Supabase CLI are authenticated on this machine. `supabase db push` needs a database password prompt, so run seed work through the scripts below instead.

## Common operations
- Reseed Stage: `npm run seed:apply:stage` (prints tenant rows on success). `supabase db push --include-seed` skips the seed when no new migrations apply, so use the script for reseeds.
- Verify env files: `npm run env:verify:stage` / `npm run env:verify:dev`.
- Deployments: `npx vercel ls` for recent builds, `npx vercel inspect <url>` for commit and alias details.
- Always run `npm run lint` and `npm run typecheck` before committing.

## Domain rules that bite
- Tenant `primary_color` from the database overrides the app accent inside the shell (`lib/tenant/tenant-context.ts`). Theme changes in CSS will not show inside `/app` until tenant rows carry matching colors.
- Only tenants with status `active` accept writes (`areTenantWritesEnabled`). Demo Brokerage is read-only by design; Point Realty is the writable pilot, hidden and rejected on Prod.
- Stage validation before merging to `main`; Prod schema changes only through committed migrations.
