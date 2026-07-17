# Deployment runbook

Production wiring for the ITI Graduation Celebration Platform: **Turso** (database),
**Resend** (email), **Vercel Blob** (uploads), on **Vercel** (hosting).

Local development needs none of this — see the [README](../README.md#getting-started).
This document is the one-time production setup plus the per-deploy checklist.

Every configuration value below maps to an entry in [`.env.example`](../.env.example).

---

## 1. Turso (database)

Drizzle targets libSQL; production uses a hosted Turso database. Migrations are
committed under [`drizzle/`](../drizzle) — production is migrated, never `db:push`ed.

```bash
# Install the CLI and sign in (once)
curl -sSfL https://tur.so/install.sh | bash
turso auth login

# Create the database and read its credentials
turso db create iti-graduation
turso db show iti-graduation --url          # -> DATABASE_URL  (libsql://…turso.io)
turso db tokens create iti-graduation       # -> DATABASE_AUTH_TOKEN
```

Apply the committed migrations to it (run locally, pointing at prod):

```bash
DATABASE_URL='libsql://<db>-<org>.turso.io' \
DATABASE_AUTH_TOKEN='<token>' \
corepack pnpm db:migrate
```

Create the first admin (idempotent — safe to re-run; it never creates duplicates):

```bash
DATABASE_URL='libsql://<db>-<org>.turso.io' \
DATABASE_AUTH_TOKEN='<token>' \
ADMIN_EMAIL='you@iti.gov.eg' ADMIN_NAME='Site Admin' \
corepack pnpm bootstrap:admin
```

> Do **not** run `pnpm db:seed` against Turso — the seed script refuses any
> non-`file:` `DATABASE_URL` on purpose (it wipes and repopulates demo data).

---

## 2. Resend (email)

Magic-link sign-in and admin invites deliver through Resend.

1. Create an API key at <https://resend.com/api-keys> → `RESEND_API_KEY` (`re_…`).
2. Verify your sending domain (Domains → add DNS records), then set the sender:
   `EMAIL_FROM="ITI Graduation <noreply@your-domain>"`. Until a domain is verified
   you can only send from `onboarding@resend.dev`.
3. Set `EMAIL_DRIVER=resend` (the default `console` just prints links to the log).

> **Free-tier limit: 100 emails/day.** Each selected user in an invite batch is one
> email — batches larger than that will start returning per-recipient failures in
> the admin "send invites" report. Split large cohorts across days or upgrade the plan.

---

## 3. Vercel Blob (uploads)

Avatar/memory uploads go to Vercel Blob in production (the local filesystem on
Vercel is read-only and ephemeral).

1. Vercel dashboard → **Storage** → **Create** → **Blob** → create the store.
2. Connect it to the project; copy its read-write token → `BLOB_READ_WRITE_TOKEN`.
3. Set `STORAGE_DRIVER=vercel-blob` (the default `local` writes to `public/uploads`).

Uploads are capped at 4 MB server-side and downscaled client-side to JPEG, which
keeps them under Vercel's ~4.5 MB server-function body limit.

---

## 4. Vercel (hosting)

Deploy via Git integration (Vercel builds with the `vercel` Nitro preset
automatically — no `vercel.json` needed).

### Environment variables

Set these in **Project → Settings → Environment Variables** (Production scope):

| Variable | Value / guidance |
|---|---|
| `DATABASE_URL` | `libsql://<db>-<org>.turso.io` (from step 1) |
| `DATABASE_AUTH_TOKEN` | Turso token (from step 1) |
| `SITE_URL` | Canonical public origin, e.g. `https://grad.iti.gov.eg` — used for absolute OG/share URLs |
| `BETTER_AUTH_SECRET` | Generate with `openssl rand -hex 32` — **unique per environment, keep secret** |
| `BETTER_AUTH_URL` | Production origin (same as `SITE_URL`), e.g. `https://grad.iti.gov.eg` |
| `EMAIL_DRIVER` | `resend` |
| `RESEND_API_KEY` | `re_…` (from step 2) |
| `EMAIL_FROM` | `ITI Graduation <noreply@your-domain>` |
| `STORAGE_DRIVER` | `vercel-blob` |
| `BLOB_READ_WRITE_TOKEN` | Blob token (from step 3) — often auto-injected once the store is connected |

`ADMIN_EMAIL` / `ADMIN_NAME` are only needed by the `bootstrap:admin` script (step 1),
not by the running app — no need to set them on Vercel.

### Deploy

Push to the connected branch (or **Deploy** in the dashboard). Vercel runs
`corepack pnpm build`, which emits `.vercel/output` (static assets + the server
function, including the traced satori fonts and the `@resvg` native binary).

### Post-deploy checklist

1. **Bootstrap admin** — run the `bootstrap:admin` command from step 1 (once).
2. **Sign in** — visit `/login`, request a link for the admin address, confirm the
   Resend email arrives (branded template with the gold button) and signs you in.
3. **Admin panel** — open `/dashboard`; confirm the admin tabs load.
4. **CSV import** — import the student roster (Users tab).
5. **Send invites** — select users and send; confirm the sent/failed report and that
   real magic-link emails arrive.
6. **OG preview** — paste a graduate card URL (`https://<domain>/graduate/<slug>`)
   into the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and
   confirm the 1200×630 card renders with fonts and the graduate's photo/initials.

---

## Rollback / notes

- Migrations are forward-only here; to change schema, add a new migration with
  `corepack pnpm db:generate`, commit it, and re-run `db:migrate` against Turso.
- `public/uploads/` is gitignored and **not** part of the deploy — production
  uploads live in Blob. Local dev uploads never ship.
- Switching any driver back to its default (`console` / `local`) is a safe no-op
  fallback if a third-party service is unavailable.
