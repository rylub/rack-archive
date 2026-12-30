# Rack Archive

[![CI](https://github.com/rylub/rack-archive/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rylub/rack-archive/actions/workflows/ci.yml)

**[See it live](https://rack-archive.vercel.app)** (portfolio preview)

Letterboxd for clothing. Members like brands, rank them against each other, log the pieces they own, record when they wear them, and see what a brand is really like: fit, quality, where it's made and how sustainable it is.

![A member's collection page, with folders of liked brands and wardrobe stats](docs/screenshots/collection.png)

## How it's tested

Every pull request and every push to `main` runs all of this in [GitHub Actions](.github/workflows/ci.yml), in about four minutes:

| | What it covers |
| --- | --- |
| **Browser tests** (Playwright, [`e2e/`](e2e)) | The whole app as a visitor, a member and an admin: joining, ranking, photo upload and approval, notices, search by keyboard, phone layouts |
| **Unit tests** (Vitest, [`tests/`](tests)) | The ranking logic, the shape of the data, and rules such as "every drop has a source" and "fast fashion never scores above 2 for sustainability" |
| **Types and lint** | TypeScript and ESLint |

A few choices worth a look:

- **Real app, throwaway data.** The browser tests run against a production build with a fresh Postgres, real sign-in through a Clerk test app, and [stand-in photo storage](e2e/fake-storage.mjs). They [refuse to start](playwright.config.ts) if the database isn't on `localhost`.
- **Checks what people shouldn't see.** The [private photo test](e2e/private-photos.spec.ts) tries to reach another person's photo through the page, its direct address, the image optimizer and storage.
- **Checks accessibility.** [Every main page](e2e/accessibility.spec.ts) is checked against WCAG 2.2 A and AA with axe, in light and dark, signed out and as a member with real content, plus a keyboard check.
- **Goes looking for races.** [One test](e2e/first-visit.spec.ts) sends a new member's first six requests at once, three times over, and expects exactly one account.
- **Tests clean up after themselves**, without touching the members of another run that's still going.
- **Failures come with a recording**, kept for 7 days.

How to run them is under [Browser tests](#browser-tests).

## Rankings, not star ratings

Star ratings drift: everything ends up a 4. Rack Archive asks for a choice instead.

1. Say how a brand was: **Loved it**, **It was fine** or **Not for me**.
2. Answer a few "which do you prefer?" questions against brands you've already ranked in the same kind (denim against denim). It's a binary search, so even a list of 30 takes about five questions.
3. Your order becomes a 0-10 score: 6.7 and up for loved, 3.4 to 6.7 for fine, below that for the rest.

| Choosing between two brands | The ranked lists it builds |
| --- | --- |
| ![Comparing two denim brands head to head](docs/screenshots/compare.png) | ![Ranked brands with scores out of 10](docs/screenshots/rankings.png) |

Already know your order? Paste a list at `/rank/import`. The logic is in `lib/ranking.ts`, with tests in `tests/ranking.test.ts`.

## What's in it

![The brand directory](docs/screenshots/brands.png)


- **Brands** (157, including 11 fast-fashion): facts, member rankings and reviews, fit reports, sustainability and "made in" estimates, side-by-side compare, "buy it used" links
- **Pieces**: four signature pieces per brand plus any member adds; owner counts, sizes, fit, reviews
- **Your collection**: liked brands in folders by kind, wardrobe value, price paid, cost per wear, wear streaks, year in review
- **Photos**: owners add photos of their pieces; location data is stripped and each is approved in `/admin` before others see it
- **Social**: follow members, feed, lists, taste match
- **Trust**: report a review, suggest a fact correction (with a source), admin queue, data export, account deletion
- **Ask the Archive**: Gemini-backed chat, rate limited per member

Sustainability scores, and "made in" where no source is shown, are **estimates** from public information, labelled as such everywhere. They live in `lib/data/facts.ts`, with the rules for scoring; a deploy updates them. Facts with a source (the fast-fashion brands, and those scored by Fashion Revolution's index) live in `lib/data/fact-sources.ts` and replace the estimate on the page; no re-seed needed.

## Stack

Next.js 16 (App Router, Cache Components, `proxy.ts`), Tailwind v4, Clerk, Supabase Postgres via Prisma 7, Gemini, Vitest, Playwright.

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
| `npm run test:e2e` | Playwright browser tests against a production build. Needs a local database: see [Browser tests](#browser-tests) |
| `npm run db:seed` | Re-seed brands, facts and the piece catalogue (safe to re-run) |

CI (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests and the browser tests on every pull request and every push to `main`.

The same checks run on your machine before each `git push` (`.githooks/pre-push`, switched on by `npm install`) and cancel the push if one fails. They check the files as they are on disk, including uncommitted changes. Skip them with `git push --no-verify`.

### Browser tests

They add and delete members and photos, so they refuse to run unless the database and photo storage are on `localhost`. In CI each run gets an empty Postgres and stand-in photo storage (`e2e/fake-storage.mjs`), plus the Clerk **test** keys from the repository secrets `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. If a test fails, the run keeps a `playwright-report` with a recording of it for 7 days.

To run them on your machine, start a database with `npx prisma dev` and set these in the terminal, where they win over `.env.local`:

- `DATABASE_URL` and `DIRECT_URL`: the `postgres://...localhost...` address it prints
- `NEXT_PUBLIC_SUPABASE_URL`: `http://localhost:54399`
- `SUPABASE_SERVICE_ROLE_KEY`: anything

Then, in the same terminal: `npm run db:deploy`, `npm run db:seed`, `npm run build` and `npm run test:e2e`. Build again without them before running the normal app.

Test members are called `e2e_...` and are deleted afterwards.

## Deploying

Merging to `main` deploys to Vercel. Other branches don't get previews (`vercel.json`): each build runs `prisma migrate deploy`, and there's only one database, so an unmerged branch could change live data.

## Changing the schema

Schema changes go through `prisma/migrations` (hand-written SQL is fine). Never use `--accept-data-loss`.

## Notes for contributors

This Next.js version differs from older ones (for example `error.tsx` gets `retry`, and `proxy.ts` replaces `middleware.ts`). Read `node_modules/next/dist/docs/` before changing framework-level code; see `AGENTS.md`.

Screenshots use sample data.
