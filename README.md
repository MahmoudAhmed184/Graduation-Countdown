# ITI Graduation Celebration Platform

A digital yearbook meets cinematic celebration experience for the ITI Class of 2026 —
a dramatic 3D countdown to graduation day, personalized shareable graduation cards,
a graduates directory, a shared memory gallery, and a jaw-dropping celebration
sequence when the countdown hits zero.

Full specification: [`docs/project-specification.md`](docs/project-specification.md).

## Stack

TanStack Start v1 (Vite 8, React 19) · Tailwind CSS v4 (CSS-first, dual OKLCH themes) ·
shadcn/ui · Drizzle ORM + libSQL (Turso-ready) · React Three Fiber v9 + drei +
postprocessing · GSAP (ScrollTrigger, SplitText, Physics2D) · Motion v12 ·
@tsparticles confetti/fireworks · Howler.js · Zod v4

## Getting started

```bash
pnpm install
cp .env.example .env.local   # defaults work out of the box (local SQLite file)
pnpm db:push                 # create the schema in data/local.db
pnpm db:seed                 # 110-student demo cohort, badges, messages, memories
pnpm dev                     # http://localhost:3000
```

Zero-cloud development: the database is a local SQLite file, magic links will print
to the terminal (auth phase), and uploads write to `public/uploads`. Turso, Resend,
and Vercel Blob are only wired in at deploy time.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm preview` | dev server · production build · preview |
| `pnpm db:push` / `db:seed` / `db:studio` | apply schema · seed demo data · browse DB |
| `pnpm test` | run vitest |

## Dev conveniences

- `/dev/styleguide` — every design token, surface, and motion primitive in both themes
- `/dev/celebration` — fire confetti/fireworks in isolation
- `/?target=now+10s` — countdown hits zero in 10 seconds (full celebration rehearsal)
- `/?celebrate=1` — run the celebration timeline right after load
- Theme and sound preferences persist in cookies; sound is muted by default

## Status

The public cinematic experience is complete: dual-theme design system, SSR
cookie theming, server-synced countdown with rolodex digit flips, lazy 3D hero
(floating caps, embers, performance tiers), the zero-hour celebration sequence
(shatter → cap toss → fireworks → reveal), landing scroll story, graduates
directory, graduation cards with OG meta, memory gallery, and sound design
(synthesized placeholder audio in `public/audio` — swap for real CC0 assets).

Next phases per the spec: magic-link auth (Better Auth), student/instructor/admin
dashboards, Satori OG image generation, and Vercel/Turso/Resend production wiring.

> A student-driven celebration project — not an official ITI product.
