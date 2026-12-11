# RentCheck

**Is your Pune rent fair?** Rental price intelligence for Indian renters.

### 🔗 Live: **https://rentcheck-pune.vercel.app**

Production build running on Vercel against a live Supabase Postgres database.


Enter a flat and its asking rent. RentCheck compares it against real, dated rental
observations in the same locality and tells you — with a confidence level and the
underlying comparables — whether it's a good deal, fair, or overpriced.

Runs on Supabase Postgres in production; falls back to the bundled dataset
when no database is configured (handy for local work and previews).

---

## Stack

- **Next.js 15 (App Router)** + React 19 + TypeScript
- **Tailwind CSS v4** (CSS-first config in `src/app/globals.css`)
- **Supabase Postgres** (row-level security, insert-only public writes)
- **Vercel** deployment target
- Zero runtime dependencies beyond Next/React — fonts via `next/font`

## Quick start

```bash
npm install
cp .env.example .env.local   # add your Supabase URL + anon key (optional)
npm run dev                  # http://localhost:3000
```

Without Supabase env vars the app uses the bundled seed dataset and keeps reports
in memory — everything still works for local development.

```bash
npm test          # engine test suite (10 tests, no extra deps)
npm run typecheck
npm run build
npm start
```

## Database setup

```bash
# 1. Create the schema in a Supabase project (SQL editor or migration API)
cat supabase/migrations/001_init.sql

# 2. Push the seed dataset
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_KEY=<service-role-key> \
node scripts/push-seed.mjs
```

`scripts/seed.mjs` regenerates the deterministic dataset (216 observations,
8 Pune localities) and emits both `src/data/observations.ts` and
`supabase/migrations/002_seed.sql`.

`npm run seed` is available; output is byte-identical across runs.

## How the estimate works

`src/engine/estimate.ts` — pure, deterministic, dependency-free:

1. **Filter** to the same locality + BHK, excluding rejected observations.
2. **Adjust** every comparable's rent to the target flat's carpet area
   (power 0.8 — rent doesn't scale linearly), furnishing (±12%) and parking (~3.5%).
3. **Weight** by area similarity (Gaussian), recency (half-life 365 days) and
   verification status (verified 1.0, pending 0.65).
4. **Estimate** = weighted median. **Range** = weighted 25th–75th percentile,
   widened to at least ±10% so an outlier can't fake precision.
5. **Classify** the gap between asking rent and fair rent into six bands
   (≤ −15% … > +25%), with a confidence level driven by sample size,
   verified share and dispersion.

If there are no comparables, the engine returns an explicit `no_data` result —
it never fabricates an estimate. Fewer than 5 comparables always triggers a
low-confidence warning.

## Data model

| Table | Purpose |
|---|---|
| `localities` | Pune localities with SEO slugs |
| `rental_observations` | Real rents with dates + verification status |
| `reports` | Saved estimates so `/report/{id}` is shareable |
| `waitlist` | Early-access emails (consent enforced by RLS) |
| `feedback` | Per-report accuracy votes |
| `events` | First-party analytics (insert-only, never publicly readable) |

RLS policies: public reads are limited to non-rejected observations; all user
writes are insert-only; observations can only be inserted as `pending` + `user`.
A unique index on `(locality_id, bhk, carpet_area_sqft, furnishing, monthly_rent, observed_on)`
catches duplicates and returns a friendly "we already have this one".

## Routes

```
/                              Home + inline estimator
/rent/pune                     All localities, BHK medians, data freshness
/rent/pune/[locality]          SEO page: ranges, furnishing, FAQ (JSON-LD)
/estimate                      3-step estimator
/report/[id]                   Verdict, chart, confidence, comparables, negotiation
/contribute                    Anonymous observation submission
/waitlist                      Email capture with consent
/how-it-works                  Full methodology
/privacy                       Data policy
/api/estimate                  POST — fair-rent estimate
/api/observations              POST — contribute (duplicate-safe)
/api/waitlist                  POST — waitlist (generic response)
/api/feedback                  POST — report feedback
/api/events                    POST — first-party analytics
```

## Accessibility & performance

- WCAG 2.1 AA contrast, visible focus rings, 44 px tap targets, labelled inputs
- Charts render an SVG visual **and** an `sr-only` text equivalent
- Responsive from 360 px; content capped at 1100 px
- First-load JS ≈ 103 kB shared (≤120 kB budget)
- `prefers-reduced-motion` respected

## Tests

`npm test` covers: valid input → estimate, zero comparables → no estimate,
<5 comparables → low confidence, determinism, sign of difference, classification
thresholds, rejected-observation exclusion, area adjustment, dataset coverage.

## Analytics events

`page_view`, `locality_selected`, `estimator_started`, `estimator_completed`,
`rent_estimate_generated`, `property_submitted`, `feedback_submitted`,
`waitlist_signup` — all written to the `events` table.

## Live deployment

| | |
|---|---|
| **URL** | https://rentcheck-pune.vercel.app |
| **Vercel project** | `rentcheck-pune` (`prj_ZF9UAa4Zf55GnESbQaxRLlXgFDkt`) |
| **Git source** | `katepallewarprathmesh-sketch/Rentcheck`, branch `main` |
| **Database** | Supabase `bzzwxtoyjfetqyhnjgyc` (Mumbai region) |

Every push to `main` deploys automatically.

## Deploying to Vercel

Environment variables (`Production`, `Preview`, `Development`):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable / anon key |
| `NEXT_PUBLIC_SITE_URL` | optional canonical URL |

Then either connect the repo in the Vercel dashboard, or:

```bash
npx vercel deploy --prod
```

Framework is auto-detected as Next.js. No build overrides needed.
