# ITI Graduation Celebration Platform — Specification

> Revised July 17, 2026 — technology stack re-verified against current releases; dual light/dark theming promoted from out-of-scope to a core requirement.

## Problem Statement

ITI (Information Technology Institute) graduates from the current intake (~110 students across 3 tracks) have no shared digital space to celebrate their graduation, showcase their achievements, or preserve memories from their journey. The existing project was a personal, static countdown page for a single person. It needs to be rebuilt from scratch as a full-stack, multi-user celebration platform that feels cinematic, modern, and community-driven.

## Solution

A full-stack web application that serves as a **digital yearbook meets cinematic celebration experience**. Each graduate gets a personalized, shareable graduation card with a public URL. The platform features a dramatic 3D countdown to graduation day, community features (peer messages, shared memories), instructor feedback, achievement badges, and a jaw-dropping celebration animation sequence when the countdown hits zero.

The site is split into public-facing pages (countdown, graduation cards, graduates directory) and private community features (Wall of Love messaging, memory uploads, admin/instructor dashboards). The entire experience ships in two first-class themes — a deep, cinematic dark mode and a warm, editorial light mode — switchable instantly from anywhere on the site.

## User Stories

### Visitor (Public, No Login)

1. As a visitor, I want to see a cinematic countdown to the ITI graduation date, so that I feel the excitement building toward the big day.
2. As a visitor, I want to see a 3D animated hero section with floating graduation caps, particles, and ambient glow, so that the site feels premium and immersive from the first glance.
3. As a visitor, I want to see information about this ITI intake and the three tracks (Open Source, PD & BI, UI/UX), so that I understand what this cohort studied.
4. As a visitor, I want to browse a searchable, filterable directory of all graduates grouped by track, so that I can find a specific person.
5. As a visitor, I want to view a shared memory gallery of photos from the cohort's ITI journey, so that I can see their experiences.
6. As a visitor, I want to visit a student's personal graduation card via a shareable URL (e.g., `/graduate/mahmoud`), so that I can see their profile, achievements, and instructor feedback.
7. As a visitor, I want to see the student's name, photo, track, bio, project showcase, badges, and instructor testimonial on their graduation card, so that I get a full picture of their accomplishments.
8. As a visitor, I want to see public Wall of Love messages on a student's graduation card, so that I can read peer endorsements.
9. As a visitor, I want to click a "Celebrate" button on any graduation card to trigger the full 3D celebration (confetti, fireworks, cap toss) on demand, so that the celebration feels interactive and alive.
10. As a visitor, I want each graduation card to carry proper OG meta tags **and a dynamically generated OG image** (name, photo, track, badge count on branded artwork), so that when a student shares their link on LinkedIn or social media, it shows a rich, personalized preview.
11. As a visitor, I want to experience the full cinematic celebration sequence when the countdown hits zero — the countdown shatters, 3D graduation caps toss across the screen, fireworks and confetti rain down, so that the moment feels like an awards show reveal.
12. As a visitor, I want to toggle sound on/off via a speaker icon (muted by default), so that I can optionally hear celebration sounds, ambient music, and firework pops without being forced into it.
13. As a visitor, I want to switch between light and dark themes via a toggle (defaulting to my system preference), and have the whole experience — including the 3D scenes and particles — adapt beautifully to my choice, which is remembered on my next visit.

### Student (Logged In)

14. As a student, I want to receive a magic link via email to log in without a password, so that authentication is frictionless.
15. As a student, I want to upload and change my profile photo, so that my graduation card has my picture.
16. As a student, I want to write and edit a personal bio or quote about my ITI journey, so that my card feels personal.
17. As a student, I want to add my capstone/final project with a title, description, and link, so that visitors can see what I built.
18. As a student, I want to write a Wall of Love message (shoutout) to any other student, so that I can leave a digital yearbook signing.
19. As a student, I want to choose whether each Wall of Love message I write is public or private, so that I control what's visible to non-logged-in visitors vs. only the recipient.
20. As a student, I want to upload photos to the shared memory gallery with a caption, so that we collectively preserve our ITI memories.
21. As a student, I want to see my badges/achievements on my profile, so that I feel recognized for my contributions.
22. As a student, I want to see the personalized feedback my instructor wrote for me, so that I have a lasting testimonial.
23. As a student, I want to share my graduation card on LinkedIn, Twitter, and Facebook via one-click social sharing buttons, so that I can proudly show my achievement.
24. As a student, I want to view private Wall of Love messages that others wrote for me, so that I can read personal shoutouts.

### Instructor (Logged In)

25. As an instructor, I want to see a list of students in my track, so that I know who I'm responsible for.
26. As an instructor, I want to write a personalized feedback message for each student, so that it appears as a testimonial on their graduation card.
27. As an instructor, I want to award badges/achievements to my students, so that outstanding contributions are recognized.

### Admin (Logged In)

28. As an admin, I want to set and update the graduation countdown date and time for everyone, so that the site counts down to the correct moment.
29. As an admin, I want to bulk-import students and instructors via CSV upload, so that I can onboard the entire cohort quickly.
30. As an admin, I want to manually create individual user accounts (student or instructor) and assign them to a track, so that I can handle additions one-by-one.
31. As an admin, I want to send magic link invitation emails to all users or specific individuals, so that they can log in for the first time.
32. As an admin, I want to create and manage badge types (e.g., "Best Project," "Most Helpful," "Bug Slayer," "Night Owl"), so that instructors can award them.
33. As an admin, I want to update site-level settings (intake name, welcome message, branding copy), so that the site reflects the correct cohort information.
34. As an admin, I want to manage all user accounts (view, edit roles, deactivate), so that I have full control over access.

## Implementation Decisions

### Tech Stack

Verified against current releases as of July 2026.

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Full-stack framework** | TanStack Start v1 (Vite) | Now stable v1 (RC Sept 2025, GA late 2025). Type-safe server functions, TanStack Router, SSR + streaming for public graduation cards and OG tags. Runs as a first-party Vite plugin; deploys to Vercel with zero config |
| **Styling** | Tailwind CSS v4.1 | CSS-first config, OKLCH design tokens via `@theme`, class-based dark mode via `@custom-variant`, new text-shadow and mask utilities — the theming backbone for light/dark |
| **UI components** | shadcn/ui | Accessible base-based primitives styled with Tailwind, code lives in-repo (fully customizable to the ITI visual language), dashboard-grade tables/forms/dialogs for admin & instructor panels |
| **Database** | Turso Cloud (libSQL) + Drizzle ORM | Lightweight, type-safe queries, free tier (100 DBs, 5 GB storage, 500M row reads/mo, 10M row writes/mo) is far beyond this cohort's needs. Note: Turso the company has refocused on its Rust SQLite rewrite; the cloud platform remains supported, and Drizzle keeps a trivial exit path to Postgres (Neon/Supabase) if that ever changes |
| **Authentication** | Better Auth 1.5+ (magic link plugin + TanStack Start cookies plugin) | v1.5 (Feb 2026) was its biggest release; magic-link flow received security hardening through mid-2026 (single-use token enforcement, expired-token rejection). Roles & permissions, native Drizzle integration, first-class TanStack Start support |
| **Validation** | Zod v4 | Runtime validation on every server function boundary (CSV import rows, message bodies, upload metadata); shared schemas between client forms and server |
| **Email** | Resend | Modern developer-friendly API, free tier (3,000 emails/mo, 100/day) comfortably covers invite blasts for ~110 users, clean Better Auth integration |
| **3D rendering** | React Three Fiber v9 + @react-three/drei + @react-three/postprocessing v3 (React 19) | Industry standard for React 3D — JSX-based Three.js, bloom/glow via postprocessing, drei helpers for text, environment, and instancing. v9 is the React 19-native line; stay on it (v10 is still alpha) |
| **Cinematic sequencing** | GSAP timelines + @gsap/react (`useGSAP`) | **Replaces Theatre.js**, which is effectively unmaintained (no releases since ~2023) — a dead dependency at the heart of the signature moment is unacceptable. GSAP timelines choreograph the countdown-shatter → cap-toss → fireworks reveal with precise sequencing, labels, and easing, and drive R3F camera/object properties directly |
| **UI animations** | Motion v12+ (motion.dev) | Page transitions, scroll reveals, component enter/exit, countdown number flips, layout animations |
| **Celebration particles** | @tsparticles/confetti + @tsparticles/fireworks | Actively maintained dedicated bundles (successors to the old presets) — one-call full-screen confetti bursts and firework shows, theme-aware color palettes |
| **Scroll animations** | GSAP ScrollTrigger + SplitText | 100% free since GSAP 3.13 (all former Club plugins included). SplitText was rewritten in 3.13: 50% smaller with built-in screen-reader accessibility — ideal for the journey section's text reveals |
| **Audio** | Howler.js | Sprite-based playback for celebration sounds and UI clicks, global mute state, handles mobile autoplay-unlock correctly; muted by default per sound design |
| **OG image generation** | Satori (`@vercel/og`) via a TanStack Start server route | Renders each graduate's share card (name, photo, track, badges on branded artwork) to a PNG at request time — the single highest-leverage feature for LinkedIn shares |
| **Image storage** | Vercel Blob | 1 GB free storage, 10 GB transfer/month on Hobby, native Vercel integration, sufficient for ~110 profiles + gallery |
| **Hosting** | Vercel (Hobby/free tier) | Zero-config TanStack Start deployment, automatic HTTPS, preview deploys, custom domain support later. Hobby is non-commercial only — fine for a free celebration project |

### Architecture

- **Single repo, full-stack** — no microservices, no separate API server. TanStack Start server functions serve as the API layer; server routes handle OG image generation.
- **SSR for public pages** — graduation cards and the landing page are server-rendered for SEO and social media link previews (OG tags + generated OG images).
- **Client-side hydration for interactivity** — 3D scenes, animations, and dashboard features hydrate on the client. The R3F canvas is client-only (lazy-mounted) with a styled static fallback during load.
- **File-based routing** via TanStack Router.
- **Theme is resolved server-side** — the preference cookie is read during SSR so the correct theme class is on `<html>` in the initial payload (no flash of wrong theme).

### Data Model (Conceptual)

- **User** — id, name, email, role (admin | instructor | student), track (open_source | pd_bi | ui_ux | null for admins), photo URL, bio, created_at
- **Project** — id, student_id (FK), title, description, link
- **Badge Type** — id, name, icon, description (created by admin)
- **Awarded Badge** — id, badge_type_id (FK), student_id (FK), awarded_by (FK to instructor/admin), awarded_at
- **Instructor Feedback** — id, instructor_id (FK), student_id (FK), message, created_at
- **Wall of Love Message** — id, author_id (FK), recipient_id (FK), message, is_public (boolean), created_at
- **Memory** — id, uploaded_by (FK), image_url, caption, created_at
- **Site Settings** — singleton row: graduation_date, intake_name, welcome_message

(Theme preference is a client-side cookie, not a database field — it applies to visitors and logged-in users alike.)

### Authentication Flow

1. Admin creates user accounts (individually or bulk CSV import) with name, email, role, and track.
2. Admin triggers "send magic link" for users.
3. User receives email with a magic link via Resend.
4. User clicks the link → Better Auth verifies the token → session is created via `tanstackStartCookies()`.
5. No passwords are ever created, stored, or managed.

### Design System

**Dual-theme by design.** Both themes are first-class citizens — neither is a filtered afterthought of the other. All colors are defined as semantic OKLCH tokens (`--color-surface`, `--color-accent`, `--color-glow`, …) in Tailwind v4's `@theme`, with per-theme values.

- **Dark theme (default fallback)** — *"the night before the ceremony."* Deep navy/charcoal base, ITI crimson red primary accent (from the geometric diamond logo), gold/amber celebration accent, glassmorphism cards over ambient glow, pronounced bloom in the 3D scene.
- **Light theme** — *"the morning of the ceremony."* Warm ivory/pearl base with subtle paper grain, the same crimson as primary (deepened slightly for AA contrast), gold foil accents, soft long shadows instead of glow, glassmorphism becomes frosted white.
- **Theme-aware 3D & particles** — scene background, fog, light rigs, bloom intensity, and particle palettes swap with the theme: dark mode leans into neon glow and bloom; light mode into soft studio lighting and confetti in saturated crimson/gold that reads against ivory.
- **Typography**: Modern Google Fonts (e.g., Inter, Outfit, or similar premium sans-serif); SplitText-driven reveals on headlines.
- **Visual motifs**: Geometric diamond textures inspired by the ITI logo; glassmorphism cards; gradient overlays.
- **Animations**: Every interaction should feel alive — hover effects, micro-animations, scroll-driven reveals, page transitions.
- **Motion accessibility**: `prefers-reduced-motion` is respected everywhere — heavy sequences degrade to elegant crossfades, the countdown still ticks, and the celebration still lands (statically). All text passes WCAG AA contrast in **both** themes.
- **Mobile-first**: Fully responsive; 3D animations gracefully degrade on lower-end devices (fewer particles, simpler effects) to preserve performance and battery.

### Theming Behavior

- **First visit**: theme follows `prefers-color-scheme` (system preference).
- **Manual toggle**: sun/moon control in the header overrides system preference; the choice persists in a cookie (readable during SSR — no flash of the wrong theme, ever).
- **Toggle transition**: an animated circular-reveal theme swap via the View Transitions API where supported, instant swap as the fallback — the toggle itself should feel like a signature micro-interaction.
- **Implementation**: Tailwind v4 class strategy (`@custom-variant dark (&:where(.dark, .dark *))`); the theme class is stamped on `<html>` server-side from the cookie.

### Sound Design

- **Muted by default** — speaker toggle icon in the corner.
- When enabled: ambient soundtrack on countdown page, celebration sounds (party horns, cheering) when countdown hits zero, firework pops during celebration, satisfying click/swoosh on interactive elements.
- Implemented with Howler.js audio sprites; the mute state persists alongside the theme preference.

### Public vs. Private Access

| Content | Visibility |
|---------|-----------|
| Countdown, landing page, graduates directory | Public |
| Personal graduation card (name, photo, track, bio, badges, instructor feedback, public Wall of Love messages, project showcase) | Public |
| Wall of Love writing, private messages | Logged-in users only |
| Memory gallery uploads | Logged-in users only |
| Student dashboard (edit profile) | Logged-in student only |
| Instructor dashboard | Logged-in instructor only |
| Admin panel | Logged-in admin only |

### Graduation Date

- Placeholder: **August 30, 2026** — admin-configurable via the admin panel.
- Same ceremony date for all three tracks.

### ITI Logo & Branding

- The ITI logo (crimson red geometric diamond pattern) has been provided and will be incorporated into the site header and footer.
- This is a student-driven celebration project, not an official ITI product — the design is custom and premium, inspired by the logo's visual language but not bound by strict brand guidelines.

## Testing Decisions

> [!NOTE]
> Testing strategy is deferred. To be defined during implementation planning.

## Out of Scope

The following items were not discussed and are explicitly deferred:

1. **Content moderation** — admin approval/rejection of Wall of Love messages and memory gallery uploads. Confirmed as a post-launch feature.
2. **Internationalization (i18n)** — site will be in English only.
3. **Notifications** — no in-app notification system, push notifications, or email digests beyond the initial magic link invite.
4. **Real-time updates** — no WebSocket/SSE for live Wall of Love message streaming. Standard request/response is sufficient.
5. **Analytics/tracking** — no analytics dashboard, visitor counters, or usage metrics.
6. **Full accessibility audit** — semantic HTML, ARIA roles, `prefers-reduced-motion` support, and AA contrast in both themes are in scope; a formal WCAG audit is not.
7. **CI/CD pipeline** — deployment will be manual via Vercel Git integration.
8. **Automated testing** — focused test suite in the initial build.
9. **Rate limiting / abuse protection** — not addressed for initial launch.
10. **Data export** — no CSV/PDF export of graduation cards or data.
11. **Offline support / PWA** — not a progressive web app.
12. **Video uploads** — memory gallery is photos only.
13. **Comments on memories** — photos have captions but no comment threads.
14. **Student-to-student direct messaging** — Wall of Love is public/private shoutouts, not a chat system.
15. **Custom domain** — deferred; Vercel URL used initially, custom domain added later via DNS.
