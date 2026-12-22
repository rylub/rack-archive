# Rack Archive

Letterboxd for clothing. Members like brands, rate them, log the pieces they own, record when they wear them, and see what a brand is really like: fit, quality, where it's made and how sustainable it is.

## What's in it

- **Brands** (157, including 11 fast-fashion): facts, member ratings and reviews, fit reports, sustainability and "made in" estimates, side-by-side compare, "buy it used" links
- **Pieces**: four signature pieces per brand plus any member adds; owner counts, sizes, fit, reviews
- **Your collection**: liked brands in folders by kind, wardrobe value, price paid, cost per wear, wear streaks, year in review
- **Social**: follow members, feed, lists, taste match
- **Trust**: report a review, suggest a fact correction (with a source), admin queue, data export, account deletion
- **Ask the Archive**: Gemini-backed chat, rate limited per member

Sustainability and sourcing facts are **estimates** from public information, labelled as such everywhere. They live in `lib/data/facts.ts`; edit there and re-seed.

## Stack

Next.js 16 (App Router, Cache Components, `proxy.ts`), Tailwind v4, Clerk, Supabase Postgres via Prisma 7, Gemini, Vitest.

## Setup

```bash
npm install
cp .env.example .env.local     # fill in the values; see the comments in the file
npx prisma migrate deploy      # create / update the tables
npm run db:seed                # brands, facts, signature pieces
npm run dev                    # http://localhost:3000
```

Set `ADMIN_USERNAMES` to your username to use `/admin`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Generate the Prisma client and build (needs the database for static pages) |
| `npm run typecheck` | `tsc --noEmit` (run `npx next typegen` after adding routes) |
| `npm run lint` | ESLint |
| `npm test` | Vitest: data integrity and the pure logic (no database needed) |
| `npm run test:e2e` | Playwright browser tests against a production build (`npm run build` first). Uses the database and Clerk **test** keys in `.env.local`; creates throwaway `e2e_` members and deletes them |
| `npm run db:seed` | Re-seed brands, facts and the piece catalogue (safe to re-run) |

CI (`.github/workflows/ci.yml`) runs typecheck, lint and tests on every pull request and every push to `main`.

The same checks run on your machine before each `git push` (`.githooks/pre-push`, switched on by `npm install`) and cancel the push if one fails. They check the files as they are on disk, including uncommitted changes. Skip them with `git push --no-verify`.

## Changing the schema

Schema changes go through `prisma/migrations` (hand-written SQL is fine). Never use `--accept-data-loss`.

## Notes for contributors

This Next.js version differs from older ones (for example `error.tsx` gets `retry`, and `proxy.ts` replaces `middleware.ts`). Read `node_modules/next/dist/docs/` before changing framework-level code; see `AGENTS.md`.
