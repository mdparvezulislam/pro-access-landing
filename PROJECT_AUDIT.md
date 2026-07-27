# PROJECT_AUDIT.md

> Read-only audit of `pro-access-vip-hub`. Generated 2026-07-26.
> Every claim below is backed by a `file:line` citation or a pasted command output.
> Where something could not be determined, it is marked `UNKNOWN — <reason>`.
> **All secret values are redacted. Only variable NAMES appear in this document.**

---

## 1. Executive Summary

### Inferred purpose

A Bengali/English bilingual e-commerce and membership platform ("Pro Access VIP Hub") selling
digital products and a tiered "VIP membership" to a Bangladeshi audience. It bundles four
distinct sub-applications into one Next.js App Router codebase:

1. **Public marketing landing page** — CMS-driven hero/features/reviews/FAQ/flash-offers.
2. **Manual-payment checkout** — buyer submits a bKash/Nagad/Binance transaction ID plus a
   screenshot URL; an admin verifies out-of-band. There is no payment gateway integration.
3. **VIP membership portal** (`/dashboard`) — installment tracking, payment submission,
   notifications.
4. **Affiliate program** (`/affiliate`) — referral codes, coupons, commission wallets, and
   cash withdrawal requests.

Plus an admin dashboard at `/admin/dashboard` with 10 management tabs.

### Maturity level

**Prototype / early alpha. Not deployable.** This is not a matter of polish — the project does
not currently build, does not lint, has zero tests, no CI, no containerization, no environment
validation, no middleware, and its money-handling and authentication layers are fundamentally
unsound. The README describes it as a "Premium Next.js 16 SaaS platform"; the code does not
support that description.

Concretely:

- `pnpm build` **fails** (see §4).
- `pnpm lint` **fails** with 683 problems (555 errors).
- `pnpm audit` reports **41 vulnerabilities: 19 high, 21 moderate, 1 low**.
- **Zero** test files exist anywhere in the repo.
- **Zero** input-validation schemas exist. `zod` is a declared dependency with **zero** imports.
- The project is **not a git repository** (`git status` → `fatal: not a git repository`).

### Top 10 blockers to production, ranked by severity

| # | Blocker | Evidence |
|---|---|---|
| 1 | `GET /api/vip/members` is unauthenticated and returns every member's `accessCode` — the *only* credential guarding the VIP dashboard. Full mass account takeover, one request. | [route.ts:22-33](src/app/api/vip/members/route.ts#L22-L33), [VIPMembershipUser.ts:58](src/models/VIPMembershipUser.ts#L58) |
| 2 | `PATCH /api/vip/payments/[id]` is unauthenticated. Anyone can approve any payment, zero out a member's balance, and credit + later withdraw affiliate commissions. | [route.ts:110-127](src/app/api/vip/payments/[id]/route.ts#L110-L127) |
| 3 | `POST /api/vip/auth/login` is NoSQL-injectable. A JSON body of `{"credential":{"$ne":null}}` authenticates as an arbitrary member. | [route.ts:8-19](src/app/api/vip/auth/login/route.ts#L8-L19) |
| 4 | The entire `/api/vip/*` admin surface (12 handlers: members, plans, payments, notifications, reminders, stats) has **no auth check whatsoever**. | §8 table |
| 5 | The admin password is hardcoded in the repo (`AdminAccess.tsx`), documented in the README, and seeded into the DB. | [AdminAccess.tsx:29](src/components/AdminAccess.tsx#L29), [README.md:52](README.md#L52), [seedDatabase.ts:19-24](src/lib/seedDatabase.ts#L19-L24) |
| 6 | `pnpm build` fails on prerendering `/_global-error`. The app cannot be deployed at all. Reproduces with a minimal app on this exact dependency tree → toolchain defect. | §4 |
| 7 | `POST /api/orders` trusts the client-supplied `amount`. A buyer can set any price. | [route.ts:151](src/app/api/orders/route.ts#L151), [checkout/page.tsx:137](src/app/checkout/page.tsx#L137) |
| 8 | Affiliate withdrawals are a check-then-act race with no DB transaction. Concurrent requests drain more than the wallet balance. | [route.ts:100-125](src/app/api/affiliate/withdrawals/route.ts#L100-L125) |
| 9 | `GET /api/seed` is unauthenticated and writes to the database. | [route.ts:4-11](src/app/api/seed/route.ts#L4-L11) |
| 10 | `/admin/dashboard` has no route guard — client-side or server-side. There is no `middleware.ts` in the project. | [page.tsx:41-56](src/app/admin/dashboard/page.tsx#L41-L56), §8 |

---

## 2. Stack & Environment

| Layer | Value | Source | Notes |
|---|---|---|---|
| Language | TypeScript `^5` (resolved: see lockfile) | [package.json](package.json) | `strict: true` is on, but 516 `any` escapes defeat it |
| TS target | `ES2017`, `moduleResolution: bundler` | [tsconfig.json](tsconfig.json) | |
| Framework | Next.js `16.2.6` (App Router, Turbopack) | [package.json](package.json) | Latest is `16.2.12` — 6 patches behind, several of them security patches |
| UI runtime | React `19.2.4` / React DOM `19.2.4` | [package.json](package.json) | Latest `19.2.8` |
| React Compiler | `babel-plugin-react-compiler` `1.0.0` (devDep) | [package.json](package.json) | Declared but **not enabled** — `next.config.ts` has no `reactCompiler` flag |
| Styling | Tailwind CSS `^4` via `@tailwindcss/postcss` | [postcss.config.mjs](postcss.config.mjs) | |
| Database | MongoDB via Mongoose `^9.6.2` | [mongodb.ts:1](src/lib/mongodb.ts#L1) | Resolved `9.6.2`; **vulnerable** (prototype pollution, patched in `9.7.2`) |
| Cache | **None** | — | No Redis, no in-process cache, no `unstable_cache`, no `revalidate` exports |
| Queue / jobs | **None** | — | Reminders/notifications are written synchronously in request handlers |
| Auth | Two hand-rolled schemes + one credential-in-localStorage scheme | §8 | `README.md:11` claims NextAuth.js — **false**, NextAuth is not a dependency |
| State (client) | Zustand `^5.0.13` (2 files), TanStack Query `^5.100.9` (8 files) | [useStore.ts](src/store/useStore.ts) | |
| Package manager | pnpm `11.17.0`, lockfile v9.0 | [pnpm-lock.yaml](pnpm-lock.yaml) | |
| Node runtime | `@types/node ^20` → Node 20 assumed | [package.json](package.json) | `@types/node` latest major is 26 — 6 majors behind |
| Hosting target | Vercel (inferred) | [.gitignore:38](.gitignore#L38) `.vercel/`; `public/vercel.svg` | No `vercel.json`, no Dockerfile, no CI config — **UNKNOWN, not declared anywhere** |
| External services | Telegram (deep links only), Cloudinary + Unsplash + DiceBear (image hosts), Google Analytics, Facebook Pixel | [next.config.ts:6-10](next.config.ts#L6-L10), [GoogleAnalytics.tsx](src/components/GoogleAnalytics.tsx), [facebookPixel.ts](src/utils/facebookPixel.ts) | No server-side integration with any of them |

### Version mismatches and EOL concerns

- **`next-pwa@5.6.0`** — last published 2022, unmaintained, declared as a dependency but
  **never imported anywhere** (0 files). It drags in `workbox-*@6`, `babel-loader@8`,
  `@babel/core`, `terser-webpack-plugin`, and `clean-webpack-plugin` — a large share of the
  41 reported vulnerabilities trace through it (`.>next-pwa>babel-loader>@babel/core`).
- **`@types/bcryptjs@2.4.6`** — `pnpm outdated` marks the successor `3.0.0` as **deprecated**;
  `bcryptjs@3` ships its own types. This package is redundant.
- **`eslint@9`** vs latest `10` — one major behind.
- **`@types/node@20`** vs latest `26` — six majors behind.
- **`mongoose@9.6.2`** — below the `9.7.2` patch line for a known prototype-pollution advisory
  that is directly reachable through this codebase's `$set: body` update patterns (§9).
- `README.md:11` lists **NextAuth.js** as the auth mechanism. It is not installed and not used.
  `AuthProvider.tsx:5` confirms it was removed.

---

## 3. Repository Map

```
Pro_access-Landing/
├── AGENTS.md / CLAUDE.md        Agent instructions (CLAUDE.md just @-includes AGENTS.md)
├── README.md                    Setup docs — partly WRONG (see §4, §14)
├── project_data_package.md      310-line legacy spec: TS interfaces + seed content for a
│                                pre-MongoDB (localStorage) version. Historical only. DEAD.
├── metadata.json                4-key stub. Not read by any code. DEAD.
├── .env                         21 vars, gitignored. No .env.example exists.
├── next.config.ts               Image remote patterns + 5 security headers
├── eslint.config.mjs            next/core-web-vitals + next/typescript
├── postcss.config.mjs           Tailwind 4
├── pnpm-workspace.yaml          allowBuilds allowlist only — NOT a real workspace
├── public/                      ONLY the 5 stock Next.js SVGs. Every asset the app actually
│                                references (og-image.png, apple-touch-icon.png, logo.png,
│                                icon-192x192.png, icon-512x512.png) is MISSING → 404s.
└── src/
    ├── app/                     App Router: 21 pages + 68 API route files
    │   ├── api/                 68 route.ts files, ~120 exported handlers (§7)
    │   ├── admin/               Admin login + dashboard (10 tabs, all client components)
    │   ├── affiliate/           8 affiliate portal pages
    │   ├── dashboard/           5 VIP member portal pages
    │   ├── checkout/            Product checkout (527 lines, single file)
    │   ├── privacy|terms|refund/ Static legal pages
    │   ├── layout.tsx           Root layout — performs DB reads + conditional seeding
    │   ├── page.tsx             Homepage — performs DB reads AND DB WRITES
    │   ├── error.tsx            MISPLACED: renders <html>/<body>, which is the
    │   │                        global-error.tsx contract, not error.tsx (§12)
    │   ├── robots.ts / sitemap.ts / manifest.ts
    │   └── globals.css          133 lines
    ├── models/                  24 Mongoose schemas (§6)
    ├── sections/                10 landing-page section components
    ├── components/              17 shared components (2 dead — see below)
    ├── hooks/                   7 TanStack Query / auth hooks
    ├── lib/                     8 files: db, auth (x2), rate-limit, route factories, utils
    ├── services/                5 files — 4 unused, 1 (api.ts) fully DEAD
    ├── providers/               Root/Auth/Query providers
    ├── store/                   2 Zustand stores
    ├── seed/                    defaultData.ts — seed content
    └── utils/                   facebookPixel.ts
```

### Flagged: dead, duplicated, or misplaced

| Item | Verdict | Evidence |
|---|---|---|
| `src/services/api.ts` | **Fully dead.** Zero imports (`grep 'from "@/services"'` → 0 hits). Points at `http://localhost:5000/api` and reads a `localStorage` key `admin_token` that nothing ever writes. | [api.ts:4,13](src/services/api.ts#L4) |
| `src/services/{order,faq,review,product,settings}Service.ts` | Unused — nothing imports from `@/services`. | grep: 0 hits |
| `src/components/AdminAccess.tsx` | **Dead and dangerous.** Never mounted anywhere, but contains the plaintext admin key. | [AdminAccess.tsx:29](src/components/AdminAccess.tsx#L29) |
| `src/components/FlashSaleBar.tsx` | Dead — 0 external references. | grep |
| `src/models/Admin.ts` | Effectively dead. Imported only by `seedDatabase.ts:9` to *create* a record that no login path ever reads. Admin auth uses env vars instead. | [adminAuth.ts](src/lib/adminAuth.ts), [admin/login/route.ts:10-11](src/app/api/admin/login/route.ts#L10-L11) |
| `src/lib/rate-limit.ts` `withRateLimit` | Exported, never used. Only the raw `rateLimit()` is called, and only in one route. | [rate-limit.ts:25](src/lib/rate-limit.ts#L25) |
| `project_data_package.md`, `metadata.json` | Stale artifacts of an earlier architecture. | |
| Affiliate attribution logic | **Triplicated** across three files with subtly different behaviour (§12). | |
| `generateAccessCode()` | **Duplicated** verbatim in two files. | [VIPMembershipUser.ts:38](src/models/VIPMembershipUser.ts#L38), [vip/checkout/route.ts:14](src/app/api/vip/checkout/route.ts#L14) |
| `pnpm-workspace.yaml` | Contains only `allowBuilds`. Misleading — this is not a monorepo. | [pnpm-workspace.yaml](pnpm-workspace.yaml) |

---

## 4. How It Runs

`package.json` defines exactly four scripts. There is no Makefile, no Dockerfile, no CI config.

```json
"scripts": {
  "dev":   "next dev",
  "build": "next build",
  "start": "next start",
  "lint":  "eslint"
}
```

| Task | Command | Status |
|---|---|---|
| Install | `pnpm install` | ✅ Works |
| Dev | `pnpm dev` | Not exercised in this audit — `UNKNOWN` (requires a live MongoDB) |
| Build | `pnpm build` | ❌ **FAILS** |
| Start | `pnpm start` | ❌ Unreachable — requires a successful build |
| Lint | `pnpm lint` | ❌ **FAILS** — 683 problems |
| Typecheck | `npx tsc --noEmit` | ✅ Passes (exit 0) — but see §12 on why this is not reassuring |
| Test | — | ❌ **No test script, no test framework, no test files** |
| Migrate | — | ❌ **No migration tooling.** Schema evolution is implicit (§6) |

### Build failure — verbatim output

```
$ next build
⚠ You are using a non-standard "NODE_ENV" value in your environment.
▲ Next.js 16.2.6 (Turbopack)
- Environments: .env

  Creating an optimized production build ...
✓ Compiled successfully in 4.9s
  Running TypeScript ...
  Finished TypeScript in 5.1s ...
  Collecting page data using 7 workers ...
  Generating static pages using 7 workers (0/80) ...
Each child in a list should have a unique "key" prop.
Check the top-level render call using <__next_viewport_boundary__>.
...
Error occurred prerendering page "/_global-error".
TypeError: Cannot read properties of null (reading 'useContext')
    at <unknown> (.next/server/chunks/ssr/09r7_next_dist_004597.._.js:4:28875) {
  digest: '1059959491'
}
Export encountered an error on /_global-error/page: /_global-error, exiting the build.
⨯ Next.js build worker exited with code: 1 and signal: null
```

**Root cause isolation (performed in a scratch directory; the project was not modified):**

1. Renaming `src/app/error.tsx` → `global-error.tsx` — **still fails**, identical digest.
2. Deleting the error boundary entirely — **still fails**, identical digest.
3. Building a **minimal two-file app** (`layout.tsx` + `page.tsx`, no project source, no
   custom `next.config.ts`) against this exact `node_modules` tree — **still fails**, same
   `TypeError: Cannot read properties of null (reading 'useContext')` on `/_global-error`.

**Conclusion:** the failure is in the installed toolchain (`next@16.2.6` + `react@19.2.4` on
this resolution), **not** in project source. Only one copy each of `next`, `react`, and
`react-dom` is installed (`node_modules/.pnpm` inspection), so this is not a duplicate-React
problem. `next@16.2.12` is available and is the likely fix, but **this was not verified** — the
upgrade could not be installed in the sandbox (`npm error Cannot read properties of null
(reading 'matches')` against the hardlinked tree). Treat "upgrade Next" as a hypothesis to test
first, not a confirmed remedy.

### Other observations

- The build emits `⚠ You are using a non-standard "NODE_ENV" value`. `.env` sets `NODE_ENV`
  explicitly; Next.js manages this itself and setting it causes real inconsistencies
  (`process.env.NODE_ENV === 'production'` gates the `secure` cookie flag in five places —
  §8). **This variable should not be in `.env` at all.**
- The build **reaches out to MongoDB during prerender** — `layout.tsx:59-68` and
  `page.tsx:21-56` call `connectDB()`. `MONGODB_URI` is therefore a hard build-time
  requirement, and `mongodb.ts:5-7` throws at module load if it is absent. A build in a CI
  environment without database access will fail before it starts.
- Four distinct React `key` warnings fire during prerender. Not fatal, but unaddressed.

### Undocumented / wrong in README

- `README.md:22-28` instructs creating `.env.local` with `NEXTAUTH_SECRET` and `NEXTAUTH_URL`.
  **Neither is used by any code.** The actual required variables are listed in §14.
- `README.md:11` claims authentication is NextAuth.js. It is not.
- `README.md:52` publishes the default admin credentials in plaintext.
- No documentation exists for: `/api/seed`, the affiliate portal, the VIP portal, the
  `x-member-id`/`x-access-code` header protocol, or the fact that the homepage self-seeds.

---

## 5. Architecture & Data Flow

### Request lifecycle

There is **no `middleware.ts`** anywhere in the project (verified with
`find . -name 'middleware.ts' -not -path './node_modules/*'` → no results). This is the single
most consequential architectural fact in the codebase: there is no chokepoint for
authentication, authorization, rate limiting, CORS, request IDs, or logging. Every one of those
concerns is either duplicated per-handler or simply absent.

**Public page render (`GET /`):**

```
Request
  └─ next.config.ts headers()          → 5 static security headers (no CSP)
  └─ app/layout.tsx (Server Component)
       └─ getGlobalSettings()
            ├─ connectDB()             → cached global mongoose connection
            ├─ Settings.countDocuments()
            ├─ if 0 → seedDatabase()   ← WRITE during a GET render
            └─ Settings.findOne().lean()
       └─ RootProviders (Client)       → Query + Toaster + GA + 5 always-mounted widgets
       └─ app/page.tsx (Server Component)
            └─ getData()
                 ├─ connectDB()
                 ├─ Settings.countDocuments() + conditional seedDatabase()
                 ├─ VIPPlan.findOne({featured:true})
                 ├─ FlashOffer.find({expired:false, endDate:{$lt:now}})
                 │    └─ for…await offer.save()   ← N sequential WRITES during a GET render
                 └─ Promise.all([ Settings, Product, Review, FAQ, FlashOffer ])  (5 queries)
            └─ JSON.parse(JSON.stringify(x)) × 5  ← full serialize/deserialize round-trip
```

Every homepage hit issues **at minimum 8 database round-trips**, and may issue an unbounded
number of writes. See [page.tsx:20-65](src/app/page.tsx#L20-L65) and
[layout.tsx:58-69](src/app/layout.tsx#L58-L69).

**API request:**

```
Request → route.ts handler
  ├─ (sometimes) verifyAdmin() / verifyAffiliate() / manual header check / NOTHING
  ├─ connectDB()
  ├─ await req.json()          ← NO schema validation, anywhere in the codebase
  ├─ Mongoose call             ← often `findByIdAndUpdate(id, body)` — mass assignment
  └─ NextResponse.json(doc)    ← raw Mongoose document, no serializer, no field allowlist
```

### Layer boundaries

Effectively none. The intended layering (`services/` → `lib/` → `models/`) was abandoned:
`src/services/*` is dead code, and route handlers talk to Mongoose models directly. Business
logic lives in three places at once:

1. **Inside route handlers** — the affiliate commission engine is ~110 lines embedded in
   [orders/route.ts:14-125](src/app/api/orders/route.ts#L14-L125) and another ~75 lines in
   [vip/checkout/route.ts:23-98](src/app/api/vip/checkout/route.ts#L23-L98).
2. **Inside React client components** — pricing is computed in the browser at
   [checkout/page.tsx:110-113](src/app/checkout/page.tsx#L110-L113) and posted to a server that
   accepts it verbatim.
3. **Inside Mongoose schema hooks** — `AffiliateUserSchema.pre('save')` builds the referral link
   using `process.env.NEXT_PUBLIC_SITE_URL`
   ([AffiliateUser.ts:73-77](src/models/AffiliateUser.ts#L73-L77)), which is then *overwritten*
   30 lines later by the register route
   ([register/route.ts:69](src/app/api/affiliate/auth/register/route.ts#L69)).

The only genuine abstractions are two route factories,
[api-helpers.ts:6](src/lib/api-helpers.ts#L6) and
[collection-helpers.ts:6](src/lib/collection-helpers.ts#L6), which back 9 endpoints. They are
the best-structured code in the repo — and notably, they are also the only place where auth is
applied *consistently*.

**Where logic should live:** a `src/server/` (or `src/domain/`) layer holding an
`AffiliateLedger` service that owns every wallet mutation inside a single MongoDB transaction,
a `PricingService` that is the sole authority on what anything costs, and a validation layer
(zod is already installed) between `req.json()` and every model call.

### State management

- **Server state:** TanStack Query, `QueryClient` constructed with zero configuration —
  no `staleTime`, no `retry` policy, no `gcTime`
  ([QueryProvider.tsx:7](src/providers/QueryProvider.tsx#L7)).
- **Client UI state:** Zustand with `persist` to `localStorage` under key
  `pro-access-hub-ui-state` ([useStore.ts:29](src/store/useStore.ts#L29)). It persists an
  `isAdmin: boolean` — a client-controlled flag that a user can flip in DevTools. It currently
  gates nothing server-side, but its existence invites exactly that mistake.
- **Session state:** VIP sessions are a raw JSON blob in `localStorage`
  ([useVIPAuth.ts:14,52](src/hooks/useVIPAuth.ts#L14)) containing the member's live credential.
- **68 of 190 source files** are `"use client"` — including all 10 admin dashboard tabs, which
  means the entire admin UI ships to the browser and fetches over public HTTP APIs rather than
  using Server Components or Server Actions.

---

## 6. Data Layer

24 Mongoose models, no migrations, no transactions. Every model uses `{ timestamps: true }`,
so `createdAt`/`updatedAt` (Date, auto) exist on all of them and are omitted from the tables
below.

Registration pattern is uniform and correct for HMR:
`mongoose.models.X || mongoose.model<IX>('X', XSchema)`.

### 6.1 Connection

```ts
// src/lib/mongodb.ts:20-36
async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    const opts = { bufferCommands: false };
    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => mongoose);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
```

**Problems:**
- No `maxPoolSize` / `minPoolSize` — Mongoose defaults to 100, which will exhaust an Atlas M0/M2
  tier under any concurrency, and is meaningless on serverless where each lambda gets its own.
- No `serverSelectionTimeoutMS`, `socketTimeoutMS`, or `connectTimeoutMS`. A stalled cluster
  will hang requests until the platform's own timeout fires.
- `cached.promise` is never reset on rejection ([mongodb.ts:30-33](src/lib/mongodb.ts#L30-L33)).
  If the very first connect fails, the rejected promise is cached forever and **every**
  subsequent request in that process re-throws the same error. The process never recovers.
- `(global as any).mongoose` — untyped global ([mongodb.ts:14-17](src/lib/mongodb.ts#L14-L17)).
- Throws at **module load** if `MONGODB_URI` is unset ([mongodb.ts:5-7](src/lib/mongodb.ts#L5-L7)),
  which is why the build requires a database. The error message references `.env.local`, but
  the project actually uses `.env`.

### 6.2 Core commerce models

**`Order`** — [src/models/Order.ts](src/models/Order.ts)

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `productName` | String | ✅ | — | Denormalized string, no ref to `Product` |
| `plan` | String | ✅ | — | Denormalized |
| `amount` | Number | ✅ | — | **Client-supplied. Never validated.** |
| `customerName` | String | ✅ | — | |
| `telegramUsername` | String | ✅ | — | |
| `paymentNumber` | String | ✅ | — | |
| `transactionId` | String | ✅ | — | **`unique: true`** — user-controlled unique key |
| `screenshotUrl` | String | ❌ | — | Arbitrary URL, unvalidated |
| `status` | String enum | ❌ | `'Pending'` | `Pending\|Completed\|Rejected` |
| `couponCode` | String | ❌ | `''` | |
| `discountPercent` | Number | ❌ | `0` | Client-supplied |
| `discountAmount` | Number | ❌ | `0` | Client-supplied |
| `originalAmount` | Number | ❌ | `0` | Client-supplied |

**Indexes:** only the implicit `_id` and the `transactionId` unique index.
**Missing:** `status` (filtered at [analytics/route.ts:24-25,32](src/app/api/admin/analytics/route.ts#L24-L25)),
`createdAt` (sorted at [orders/route.ts:133](src/app/api/orders/route.ts#L133) and
[analytics/route.ts:28](src/app/api/admin/analytics/route.ts#L28)).

> **`transactionId` as a unique constraint is an availability bug.** The value comes straight
> from the buyer's form ([checkout/page.tsx:143](src/app/checkout/page.tsx#L143)). An attacker
> who enumerates or guesses transaction IDs can pre-register them, causing every legitimate
> buyer with that ID to receive a raw MongoDB E11000 duplicate-key error — which
> [orders/route.ts:160](src/app/api/orders/route.ts#L160) reflects verbatim to the client.

**`ProductOrder`** — [src/models/ProductOrder.ts](src/models/ProductOrder.ts) — 27 fields,
parallel to `Order` but for a different flow. `productId` is a proper `ObjectId` ref with an
index; `transactionId` here is `required` but **not** unique (inconsistent with `Order`).
`priceBDT`/`priceUSDT` default `0` and are client-supplied
([product-orders/route.ts:50](src/app/api/product-orders/route.ts#L50)).

**`Product`** — [src/models/Product.ts](src/models/Product.ts) — bilingual content model with
three embedded sub-schemas (`PlanSchema`, `BulletPointSchema`, `FeatureSchema`).
`slug: { required: true, unique: true }` is the only index.
**Missing index on `visible` + `order`**, which is the exact query at
[page.tsx:47](src/app/page.tsx#L47) and [products/route.ts:10](src/app/api/products/route.ts#L10).

### 6.3 VIP membership models

**`VIPMembershipUser`** — [src/models/VIPMembershipUser.ts](src/models/VIPMembershipUser.ts) — 30 fields

| Field | Type | Required | Default | Index / note |
|---|---|---|---|---|
| `userName` | String | ✅ | — | |
| `phoneNumber` | String | ❌ | `''` | ❌ — but **queried** at [checkout:118](src/app/api/vip/checkout/route.ts#L118) |
| `telegramUsername` | String | ❌ | `''` | ❌ — but used as a **login credential** |
| `telegramId` | String | ❌ | `''` | |
| `accessCode` | String | ❌ | `generateAccessCode` | ✅ unique — **this is the login password** |
| `membershipId` | String | ❌ | `generateMembershipId` | ✅ unique |
| `selectedVIPPlanId` | ObjectId → VIPPlan | ✅ | — | ✅ |
| `membershipType` | enum `starter\|premium` | ❌ | `'premium'` | |
| `totalPaid` / `remainingAmount` / `monthly` / `nextDueAmount` — each ×`BDT`+`USDT` (8 fields) | Number | ❌ | `0` | |
| `nextDueDate` | Date | ✅ | — | ❌ — reminder scans would need it |
| `paymentProgress`, `totalPaymentsCount` | Number | ❌ | `0` | |
| `completedPaymentsCount` | Number | ❌ | `0` | **Never written by any code path** |
| `status` | enum | ❌ | `'pending'` | ❌ — counted 4× at [stats:11-15](src/app/api/vip/stats/route.ts#L11-L15) |
| `banned` | Boolean | ❌ | `false` | ❌ — counted and filtered |
| `banReason` / `adminNote` | String | ❌ | `''` | |
| `joinedAt` | Date | ❌ | `Date.now` | ❌ — **sorted on** at [members:27](src/app/api/vip/members/route.ts#L27) |
| `lastPaymentDate` | Date | ❌ | `null` | |
| `dashboardEnabled` | Boolean | ❌ | `true` | **Declared and set, never read anywhere** |
| `couponCode` / `discountPercent` / `discountAmount` | Str/Num/Num | ❌ | `''`/`0`/`0` | |

> **`accessCode` is generated with `Math.random()`** ([VIPMembershipUser.ts:38-45](src/models/VIPMembershipUser.ts#L38-L45)):
> 8 characters from a 36-symbol alphabet. `Math.random()` is not a CSPRNG — V8's xorshift128+
> state is recoverable from a modest number of observed outputs. This value is the sole
> credential protecting a member's dashboard and payment history. It must be
> `crypto.randomBytes`. The same flaw applies to `AffiliateUser.affiliateCode`
> ([AffiliateUser.ts:35-39](src/models/AffiliateUser.ts#L35-L39)) and the coupon code at
> [register/route.ts:56](src/app/api/affiliate/auth/register/route.ts#L56).

**`VIPPlan`** — [src/models/VIPPlan.ts](src/models/VIPPlan.ts) — **203 lines, ~40 top-level
scalar fields plus 5 arrays of embedded documents.** Prices are hardcoded as schema defaults
(`officialPriceBDT: 15000`, `discountPriceBDT: 11199`, …
[VIPPlan.ts:127-150](src/models/VIPPlan.ts#L127-L150)). Business pricing belongs in data, not
in a schema default. **No index on `featured` or `visible`**, despite
`VIPPlan.findOne({ featured: true, visible: true })` being the hot path of every checkout
([vip/checkout/route.ts:123](src/app/api/vip/checkout/route.ts#L123)).

**`VIPMembershipPayment`** — [src/models/VIPMembershipPayment.ts](src/models/VIPMembershipPayment.ts) —
`membershipUserId` indexed. `transactionId` is `required` but **not unique**, so the same
transaction reference can be submitted repeatedly.
**Missing index on `verified`**, which is the filter for all three aggregations at
[stats/route.ts:15-23](src/app/api/vip/stats/route.ts#L15-L23).

**`VIPMembershipNotification`**, **`VIPMembershipReminder`** — both indexed on `userId` only.

### 6.4 Affiliate models (9 models)

| Model | Key fields | Indexes |
|---|---|---|
| `AffiliateUser` | 24 fields incl. `passwordHash`, `paymentInfo{binance,bkash,nagad}`, `ipAddress`, and **four denormalized balance counters** | `email` unique, `affiliateCode` unique+index |
| `AffiliateWallet` | `availableBalance`, `pendingBalance`, `withdrawnBalance`, `lifetimeEarnings`, `lastUpdated` | `affiliateId` unique+index |
| `AffiliateCoupon` | `couponCode` (unique), `discountPercent` (5), `commissionPercent` (20), `usageLimit` (0=∞), `totalUsed`, `active`, `expireDate` | `couponCode`, `affiliateId` |
| `AffiliateReferral` | 22 fields: buyer PII, amounts, `orderStatus`, `commissionStatus`, `ipAddress`, `userAgent` | `affiliateId`, `{affiliateId,commissionStatus}`, `{orderId}` |
| `AffiliateTransaction` | `type`, `amount`, `balanceBefore`, `balanceAfter`, `source{referralId,withdrawalId,note}` | `affiliateId`, `{affiliateId,createdAt}`, `{affiliateId,type}` |
| `AffiliateWithdrawal` | `amount`, `currency`, `paymentMethod` enum, `accountInfo{accountNumber,accountHolder}`, `status` | `affiliateId`, `{affiliateId,status}` |
| `AffiliateNotification` | `type`, `title`, `message`, `read` | `affiliateId`, `{affiliateId,read}`, `{affiliateId,createdAt}` |
| `AffiliateGlobalSettings` | Singleton: commission %, min/max withdrawal, cookie days | **none** |
| `AffiliateAnalytics` | `dailyStats[]`, `monthlyStats[]`, `topProducts[]` | `affiliateId` unique |

The affiliate models are the **best-indexed** part of the schema — compound indexes exist and
match real query shapes. That makes the contrast with the VIP and Order models starker.

### 6.5 CMS models

`Settings` is a **singleton** document with 8 nested sub-schemas (hero, site, navbar, footer,
countdown, trustBadges, globalFeatures, paymentSettings) —
[Settings.ts:114-123](src/models/Settings.ts#L114-L123). Every read is
`Settings.findOne()` with no filter, relying on there being exactly one document. Nothing
enforces that invariant; `POST /api/settings` will happily `create` a second one if the first
read races ([settings/route.ts:29-35](src/app/api/settings/route.ts#L29-L35)).

`FAQ`, `Review`, `FlashOffer`, `CurrencySettings` — all bilingual, all `visible`+`order` sorted,
**none indexed on `visible` or `order`**.

### 6.6 Critical data-layer defects

**No foreign keys, and MongoDB won't add them.** `ObjectId` `ref`s are Mongoose-level hints
only. Nothing prevents an orphaned `AffiliateWallet` after its `AffiliateUser` is deleted, and
`DELETE /api/vip/members/[id]` ([route.ts:22-31](src/app/api/vip/members/[id]/route.ts#L22-L31))
removes a member while leaving every `VIPMembershipPayment`, `VIPMembershipNotification`, and
`VIPMembershipReminder` row pointing at a dangling id. Worse, several relationships are stored
as **plain strings**, defeating even `populate`:
- `AffiliateReferral.orderId: String` holds `member.membershipId` (a `VIP-XXX-YYY` string) in
  the VIP flow ([vip/checkout/route.ts:216](src/app/api/vip/checkout/route.ts#L216)) but an
  `Order._id.toString()` in the product flow
  ([orders/route.ts:154](src/app/api/orders/route.ts#L154)). **The same column holds two
  incompatible key types.** Any future join is impossible.
- `AffiliateUser.referredBy: String` holds a stringified ObjectId.
- `FlashOffer.productId` / `vipPlanId` — `String`, not refs.

**No migrations, and no way to add them.** There is no `migrate` script, no migration
directory, no schema version field. The de-facto strategy is `seedDatabase()`
([seedDatabase.ts:12](src/lib/seedDatabase.ts#L12)) run opportunistically from the homepage,
which only ever *inserts when a collection is empty*. It cannot alter existing documents. Any
schema change to a populated production database has **no defined upgrade path**. Consistency
state: `UNKNOWN — there is nothing to be consistent or inconsistent with.`

**Missing indexes on filtered/sorted/joined columns** (cross-referenced in §10):

| Collection | Missing index | Query site |
|---|---|---|
| `Order` | `status`, `createdAt` | [orders:133](src/app/api/orders/route.ts#L133), [analytics:24-32](src/app/api/admin/analytics/route.ts#L24-L32) |
| `VIPMembershipUser` | `status`, `banned`, `joinedAt`, `phoneNumber` | [stats:11-14](src/app/api/vip/stats/route.ts#L11-L14), [members:27](src/app/api/vip/members/route.ts#L27), [checkout:118](src/app/api/vip/checkout/route.ts#L118) |
| `VIPMembershipPayment` | `verified`, `paymentDate` | [stats:15-23](src/app/api/vip/stats/route.ts#L15-L23), [payments:10](src/app/api/vip/payments/route.ts#L10) |
| `VIPPlan` | `featured`, `visible`, `order` | [checkout:123](src/app/api/vip/checkout/route.ts#L123) — **every checkout** |
| `Product` | `visible`, `order` | [page.tsx:47](src/app/page.tsx#L47) — **every homepage render** |
| `Review` / `FAQ` | `visible`, `order` | [page.tsx:48-49](src/app/page.tsx#L48-L49) |
| `FlashOffer` | `visible`, `expired`, `startDate`, `endDate` | [page.tsx:36-55](src/app/page.tsx#L36-L55) — **every homepage render, twice** |

**Unbounded queries — no pagination, no `LIMIT`, anywhere in the admin surface:**

| Query | Location |
|---|---|
| `Order.find().sort({createdAt:-1})` | [orders/route.ts:133](src/app/api/orders/route.ts#L133) |
| `Order.find({status:'Completed'}, 'amount')` then `.reduce()` in JS | [analytics/route.ts:32-33](src/app/api/admin/analytics/route.ts#L32-L33) |
| `VIPMembershipUser.find().populate(...)` | [vip/members/route.ts:25-28](src/app/api/vip/members/route.ts#L25-L28) |
| `VIPMembershipPayment.find().populate(...)` | [vip/payments/route.ts:8-11](src/app/api/vip/payments/route.ts#L8-L11) |
| `VIPMembershipNotification.find().populate(...)` | [vip/notifications/route.ts:8-11](src/app/api/vip/notifications/route.ts#L8-L11) |
| `VIPMembershipReminder.find().populate(...)` | [vip/reminders/route.ts:8-11](src/app/api/vip/reminders/route.ts#L8-L11) |
| `ProductOrder.find().sort(...)` | [product-orders/route.ts:11](src/app/api/product-orders/route.ts#L11) |
| `Product.find()` / `FAQ.find()` / `Review.find()` | products/faqs/reviews routes |
| `Settings/Product/FAQ/Review.find()` — all four, at once | [admin/backup/route.ts:16-21](src/app/api/admin/backup/route.ts#L16-L21) |
| `Product.find({visible:true})` for sitemap | [sitemap.ts:10](src/app/sitemap.ts#L10) |

**N+1 patterns:** the `.populate()` calls above are Mongoose `$lookup`-free implementations —
each issues a second query per distinct foreign key. `GET /api/vip/payments` populates
`membershipUserId` across the *entire* payment collection. Additionally,
[page.tsx:40-43](src/app/page.tsx#L40-L43) and
[flash-offers/active/route.ts:14-17](src/app/api/flash-offers/active/route.ts#L14-L17) run a
sequential `await offer.save()` **inside a `for` loop** — one round-trip per expired offer, on
a read path. Both should be a single `updateMany`.

---

## 7. API Surface

68 route files, ~120 exported handlers. **No route uses any validation library.** `zod` is
installed and imported zero times (`grep -rn "zod" src` → no results). Input shape is whatever
`await req.json()` returns; output shape is a raw Mongoose document.

Legend: 🔴 = no auth · 🟠 = weak/bypassable auth · 🟢 = auth enforced

### 7.1 Admin

| Method | Path | Auth | Input | Output | Validation |
|---|---|---|---|---|---|
| POST | `/api/admin/login` | 🔴 public | `{email,password}` | `{ok,message}` | ❌ presence only |
| POST | `/api/admin/logout` | 🔴 public | — | `{ok}` | n/a |
| GET | `/api/admin/verify` | 🟢 cookie | — | `{authenticated}` | n/a |
| GET | `/api/admin/analytics` | 🟢 | — | `{stats,recentOrders}` | n/a |
| GET | `/api/admin/backup` | 🟢 | — | **Full DB dump** (settings+products+faqs+reviews) | n/a |
| POST | `/api/admin/backup` | 🟢 | Arbitrary JSON | `{message}` | ❌ **`deleteMany({})` then `insertMany(untrusted)`** |
| GET | `/api/admin/affiliates` | 🟢 | — | Affiliate list | n/a |
| PATCH | `/api/admin/affiliates/[id]` | 🟢 | Arbitrary | Updated doc | ❌ |
| GET | `/api/admin/affiliates/analytics` | 🟢 | — | Aggregates | n/a |
| GET/PATCH | `/api/admin/affiliates/settings` | 🟢 | Arbitrary | Settings | ❌ |
| GET | `/api/admin/affiliates/withdrawals` | 🟢 | — | Withdrawal list | n/a |
| PATCH | `/api/admin/affiliates/withdrawals/[id]` | 🟢 | `{status,adminNote}` | `{success}` | ❌ **`status` not enum-checked** |
| PATCH | `/api/admin/affiliates/commissions/[id]` | 🟢 | Arbitrary | — | ❌ |
| GET/PATCH | `/api/admin/affiliates/coupons/[affiliateId]` | 🟢 | Arbitrary | Coupon | ❌ |

### 7.2 VIP — **the entire admin half of this namespace is unauthenticated**

| Method | Path | Auth | Impact of the gap |
|---|---|---|---|
| GET | `/api/vip/members` | 🔴 **NONE** | **Dumps every member incl. `accessCode` + `phoneNumber`** |
| POST | `/api/vip/members` | 🔴 **NONE** | Create arbitrary members |
| DELETE | `/api/vip/members` | 🟢 | (the only guarded verb on this route) |
| PATCH | `/api/vip/members/[id]` | 🔴 **NONE** | `$set: body` → set `status`, zero out `remainingAmountBDT` |
| DELETE | `/api/vip/members/[id]` | 🔴 **NONE** | Delete any member |
| GET | `/api/vip/plans` | 🔴 NONE | Read (arguably public) |
| POST | `/api/vip/plans` | 🔴 **NONE** | **`upsert: true` — rewrite all pricing** |
| DELETE | `/api/vip/plans/[id]` | 🔴 **NONE** | Delete the plan every checkout depends on |
| GET | `/api/vip/payments` | 🔴 **NONE** | All payments + populated members (→ `accessCode`) |
| POST | `/api/vip/payments` | 🔴 **NONE** | Forge payment records |
| PATCH | `/api/vip/payments/[id]` | 🔴 **NONE** | **Approve payments; credits affiliate wallets** |
| GET/POST | `/api/vip/notifications` | 🔴 NONE | Read/forge notifications |
| PATCH | `/api/vip/notifications/[id]` | 🔴 NONE | |
| GET/POST | `/api/vip/reminders` | 🔴 NONE | |
| GET | `/api/vip/stats` | 🔴 NONE | Revenue and member counts leaked |
| POST | `/api/vip/auth/login` | 🔴 public | 🟠 **NoSQL-injectable** (§9) |
| GET | `/api/vip/auth/me` | 🟠 header | `x-member-id` + `x-access-code` |
| POST | `/api/vip/checkout` | 🔴 public | Server recomputes price ✅ — the one place it does |
| GET | `/api/vip/user/membership` | 🟠 header | |
| GET/PATCH | `/api/vip/user/notifications` | 🟠 header | |
| GET | `/api/vip/user/payments` | 🟠 header | |
| POST | `/api/vip/user/submit-payment` | 🟠 header | `amountBDT` client-supplied, unvalidated |

### 7.3 Affiliate

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/affiliate/auth/register` | 🔴 public | Password min length 6, no complexity, no email format check, **no rate limit** |
| POST | `/api/affiliate/auth/login` | 🔴 public | **No rate limit** → unlimited credential stuffing |
| POST | `/api/affiliate/auth/logout` | 🔴 public | |
| GET | `/api/affiliate/auth/me` | 🟢 JWT | `.select('-passwordHash')` ✅ |
| GET | `/api/affiliate/dashboard` | 🟢 JWT | |
| GET | `/api/affiliate/wallet` | 🟢 JWT | |
| GET | `/api/affiliate/referrals` | 🟢 JWT | |
| GET | `/api/affiliate/coupons` | 🟢 JWT | |
| GET/PATCH | `/api/affiliate/notifications` | 🟢 JWT | |
| PATCH | `/api/affiliate/settings` | 🟢 JWT | **Password change without re-auth** — no current-password check |
| GET/POST | `/api/affiliate/withdrawals` | 🟢 JWT | **Race condition on balance** (§9) |
| GET | `/api/affiliate/coupons/validate` | 🔴 public | Reasonable; but no rate limit → coupon enumeration |
| POST | `/api/affiliate/track-click` | 🔴 public | Validates and returns `affiliateId`; records nothing |
| POST | `/api/affiliate/referrals/create` | 🔴 **NONE** | **Fabricate referrals for any affiliate** |
| POST | `/api/affiliate/commissions/process` | 🔴 **NONE** | **Credit commissions by supplying an `orderId`** |

### 7.4 Commerce & CMS

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/orders` | 🟢 | Unbounded |
| POST | `/api/orders` | 🔴 public | Rate-limited 5/min. **`amount` trusted from client** |
| PATCH | `/api/orders` | 🟢 | Approves order → credits affiliate wallet |
| GET/PATCH/DELETE | `/api/orders/[id]` | GET 🔴 / PATCH,DELETE 🟢 | Factory. **GET exposes full buyer PII by id** |
| GET | `/api/product-orders` | 🟢 | |
| POST | `/api/product-orders` | 🔴 public *(create)* / 🟢 *(update, if `_id` present)* | Price client-supplied |
| DELETE | `/api/product-orders` | 🟢 | Bulk delete by `ids[]` |
| GET/PATCH/DELETE | `/api/product-orders/[id]` | GET 🔴 / rest 🟢 | |
| GET | `/api/products` | 🔴 public | Returns **all** products, incl. `visible: false` drafts |
| POST | `/api/products` | 🟢 | Mass assignment |
| GET/PATCH/DELETE | `/api/products/[id]` | GET 🔴 / rest 🟢 | |
| GET | `/api/reviews` | 🔴 public | Filters `visible: true` ✅ |
| POST | `/api/reviews` | 🟢 | |
| GET/PATCH/DELETE | `/api/reviews/[id]` | GET 🔴 / rest 🟢 | Factory |
| GET/POST | `/api/faqs`, `/api/faqs/[id]` | GET 🔴 / write 🟢 | |
| GET/POST | `/api/flash-offers`, `/[id]` | GET 🔴 / write 🟢 | |
| GET | `/api/flash-offers/active` | 🔴 public | **Writes to DB on a GET** |
| GET/POST | `/api/settings` | GET 🔴 / POST 🟢 | **GET returns the entire settings doc, including `paymentSettings` with live bKash/Nagad account numbers** |
| GET/POST | `/api/{hero,navbar,footer,countdown,trust-badges,global-features,site-settings,payment-settings}` | GET 🔴 / POST 🟢 | 8 routes from `createSettingsSectionRoute` |
| GET | `/api/seed` | 🔴 **NONE** | **Unauthenticated database write** |

### 7.5 Cross-cutting API defects

**Inconsistent error shapes.** Three incompatible conventions coexist:

```ts
// A — leaks the raw Mongoose/driver message to the client:
catch (error: any) { return NextResponse.json({ error: error.message }, { status: 500 }); }
// api-helpers.ts:14, collection-helpers.ts:16, orders/route.ts:136,160,222,
// products/route.ts:13,40, reviews/route.ts:13,40, settings/route.ts:16,41,
// seed/route.ts:9, admin/backup/route.ts:39,74, admin/analytics/route.ts:47,
// product-orders/route.ts:14,30,54, flash-offers/active/route.ts:31

// B — generic string, error discarded entirely:
catch { return NextResponse.json({ error: 'Login failed' }, { status: 500 }); }
// vip/auth/login:37, vip/checkout:230, affiliate/withdrawals:69,155, and ~20 more

// C — different key name for the same concept:
return NextResponse.json({ authenticated: false }, { status: 401 });   // admin/verify:10
return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });  // everywhere else
return NextResponse.json({ error: 'Not authenticated' }, { status: 401 }); // affiliate routes
```

A client cannot write one error handler against this surface.

**Success shapes are equally inconsistent** — `{success: true, ...}`, a bare Mongoose document,
`{message: '...'}`, and `{ok: true}` all appear. Some non-error conditions return HTTP 200 with
a `{noAffiliate: true}` body ([referrals/create:52](src/app/api/affiliate/referrals/create/route.ts#L52),
[commissions/process:21](src/app/api/affiliate/commissions/process/route.ts#L21)).

**No unvalidated input is validated. Zero exceptions.** The strongest check in the codebase is
`if (!userName) return 400` ([vip/checkout:106](src/app/api/vip/checkout/route.ts#L106)).
There is no type checking, no length limit, no format validation, no numeric range check, and
no enum enforcement on any body field, on any route.

---

## 8. Auth & Authorization

**Three mutually incompatible authentication schemes**, none of which shares a session store,
a revocation mechanism, or a middleware chokepoint.

### 8.1 Admin — hand-rolled HMAC token in a cookie

```ts
// src/lib/adminAuth.ts:48-56
export async function createAdminAuthToken(email: string, ttlSeconds = 60 * 60 * 24 * 7) {
  const secret = process.env.JWT_SECRET || 'change_this_super_secret_jwt_key';   // ← L49
  const expiry = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${email}.${expiry}`;
  const sigBytes = await hmacSha256(secret, payload);
  const sig = base64UrlEncode(sigBytes);
  const emailB64 = base64UrlEncode(encoder.encode(email));
  return `${emailB64}.${expiry}.${sig}`;
}
```

Credential check:

```ts
// src/app/api/admin/login/route.ts:18
if (!email || !password || email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
  return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
}
```

| Property | Value | Assessment |
|---|---|---|
| Credential store | `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars | Single shared account. No multi-admin, no audit trail of *who* acted |
| Password hashing | **None.** Plaintext `!==` comparison | ❌ Password sits in plaintext in the environment |
| Comparison | `!==` on a secret | ❌ Non-constant-time; leaks length and prefix via timing |
| `Admin` model | Exists with a bcrypt `pre('save')` hook, is seeded, **is never queried** | Dead code that implies security that isn't there |
| Token TTL | 7 days ([adminAuth.ts:48](src/lib/adminAuth.ts#L48)) | |
| Cookie `maxAge` | **30 days** ([login/route.ts:32](src/app/api/admin/login/route.ts#L32)) | ❌ Mismatch — browser holds a token 23 days past its expiry |
| Revocation | **None** | ❌ Logout only clears the client cookie. A stolen token is valid for its full 7 days |
| Signature verify | Constant-time XOR loop ([adminAuth.ts:79-83](src/lib/adminAuth.ts#L79-L83)) | ✅ The one thing done right |
| Secret fallback | `'change_this_super_secret_jwt_key'` | ❌ **If `JWT_SECRET` is unset, anyone who reads this repo can mint admin tokens** |
| Cookie flags | `httpOnly` ✅, `sameSite: 'lax'`, `secure: NODE_ENV === 'production'` | ⚠️ `.env` sets a non-standard `NODE_ENV`, so `secure` may silently be `false` in production |
| CSRF | `sameSite: 'lax'` only | ❌ `lax` does not protect top-level POST navigations; no CSRF token exists |

### 8.2 Affiliate — JWT in a cookie

```ts
// src/lib/affiliateAuth.ts:5
const JWT_SECRET = process.env.JWT_SECRET || 'affiliate_jwt_secret_change_me';
```

- `jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })` — **algorithm not pinned**
  ([affiliateAuth.ts:15](src/lib/affiliateAuth.ts#L15)); `jwt.verify` likewise omits
  `algorithms: ['HS256']` ([affiliateAuth.ts:20](src/lib/affiliateAuth.ts#L20)).
- bcrypt cost factor 12 ✅ ([affiliateAuth.ts:27](src/lib/affiliateAuth.ts#L27)) — but the
  `Admin` model uses 10 ([Admin.ts:21](src/models/Admin.ts#L21)) and `BCRYPT_SALT_ROUNDS`
  exists in `.env` and is **read by nothing**.
- **The token is returned in the JSON response body as well as the cookie**
  ([login/route.ts:68](src/app/api/affiliate/auth/login/route.ts#L68),
  [register/route.ts:104](src/app/api/affiliate/auth/register/route.ts#L104)), defeating the
  point of `httpOnly`.
- `setAuthCookie()` at [affiliateAuth.ts:47-53](src/lib/affiliateAuth.ts#L47-L53) hardcodes
  `Secure` — but it is **dead code**; the routes build cookies inline instead.
- **The JWT payload is never re-checked against the database.** `verifyAffiliate()` returns
  `{id, email, affiliateCode}` from the token alone. An affiliate banned or suspended *after*
  login keeps full access — including withdrawals — until the 7-day token expires. The login
  route checks `banned`/`status`; no other route does.
- **No rate limiting on login.** Unlimited credential-stuffing.
- Password change requires no current-password confirmation
  ([affiliate/settings/route.ts:20](src/app/api/affiliate/settings/route.ts#L20)).

### 8.3 VIP member — a database field used as a bearer token in `localStorage`

This is the weakest of the three and guards the payment-bearing portal.

```ts
// src/app/api/vip/auth/login/route.ts:8-19  — the entire authentication step
const { credential } = await req.json();
if (!credential) return NextResponse.json({ error: 'Credential is required' }, { status: 400 });

const member = await VIPMembershipUser.findOne({
  $or: [
    { telegramUsername: credential },
    { membershipId: credential },
    { accessCode: credential },
  ],
}).populate('selectedVIPPlanId').lean();
```

```ts
// src/hooks/useVIPAuth.ts:52 & 78-84
localStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));   // includes accessCode
...
return { 'x-member-id': session.memberId, 'x-access-code': session.accessCode };
```

```ts
// src/app/api/vip/auth/me/route.ts:15-18  — the entire authorization step
const member = await VIPMembershipUser.findById(memberId).populate(...).lean();
if (!member || member.accessCode !== accessCode) {
  return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
}
```

Every defect at once:

1. **A public identifier is a valid password.** `telegramUsername` is a username. Anyone who
   knows a member's Telegram handle logs in as them — no second factor, no secret.
2. **NoSQL injection.** `credential` is passed to `findOne` without a type check. A body of
   `{"credential":{"$ne":null}}` matches the first member in the collection. Mongoose casts
   `$ne` as a legitimate query operator against the String path — this is a working
   authentication bypass.
3. **The credential is stored in `localStorage`**, readable by any XSS payload, with no
   expiry, no rotation, and no server-side session record.
4. **It is transmitted as a custom header**, not a cookie, so `httpOnly`, `SameSite`, and
   `Secure` provide no protection at all.
5. **The credential is disclosed by an unauthenticated endpoint** — see below.
6. `accessCode` is `Math.random()`-derived (§6.3).
7. **String comparison** `member.accessCode !== accessCode` is non-constant-time.
8. There is **no logout server-side** — `logout()` is `localStorage.removeItem`
   ([useVIPAuth.ts:60-63](src/hooks/useVIPAuth.ts#L60-L63)).

### 8.4 Authorization — every place the check is missing, weak, or client-side only

**Missing entirely (server-side):**

| Route | Verb(s) | File:line |
|---|---|---|
| `/api/seed` | GET | [seed/route.ts:4](src/app/api/seed/route.ts#L4) |
| `/api/vip/members` | GET, POST | [members/route.ts:22,35](src/app/api/vip/members/route.ts#L22) |
| `/api/vip/members/[id]` | PATCH, DELETE | [route.ts:5,22](src/app/api/vip/members/[id]/route.ts#L5) |
| `/api/vip/plans` | GET, POST | [plans/route.ts:5,15](src/app/api/vip/plans/route.ts#L5) |
| `/api/vip/plans/[id]` | DELETE | [route.ts:5](src/app/api/vip/plans/[id]/route.ts#L5) |
| `/api/vip/payments` | GET, POST | [payments/route.ts:5,18](src/app/api/vip/payments/route.ts#L5) |
| `/api/vip/payments/[id]` | PATCH | [route.ts:110](src/app/api/vip/payments/[id]/route.ts#L110) |
| `/api/vip/notifications` + `/[id]` | GET, POST, PATCH | [route.ts:5,18](src/app/api/vip/notifications/route.ts#L5) |
| `/api/vip/reminders` | GET, POST | [route.ts:5,18](src/app/api/vip/reminders/route.ts#L5) |
| `/api/vip/stats` | GET | [stats/route.ts:6](src/app/api/vip/stats/route.ts#L6) |
| `/api/affiliate/referrals/create` | POST | [route.ts:8](src/app/api/affiliate/referrals/create/route.ts#L8) |
| `/api/affiliate/commissions/process` | POST | [route.ts:9](src/app/api/affiliate/commissions/process/route.ts#L9) |
| `/api/products` | GET (returns drafts) | [products/route.ts:7-11](src/app/api/products/route.ts#L7-L11) |
| `/api/settings` | GET (returns payment account numbers) | [settings/route.ts:7-14](src/app/api/settings/route.ts#L7-L14) |
| `/api/orders/[id]`, `/api/product-orders/[id]` | GET (buyer PII by id) | [collection-helpers.ts:8-18](src/lib/collection-helpers.ts#L8-L18) |

**Client-side only — no server enforcement:**

- **`/admin/dashboard`.** [page.tsx:41-56](src/app/admin/dashboard/page.tsx#L41-L56) is a
  `"use client"` component with `useState`/`useEffect` for layout and **no auth check of any
  kind** — no `verify` fetch, no redirect, no server guard. There is no `middleware.ts`. The
  page renders for anyone. Its VIP/plans/payments tabs then call the unauthenticated
  `/api/vip/*` endpoints above and work perfectly.
  ([`/admin` — the *login* page — does check, at [admin/page.tsx:16-30](src/app/admin/page.tsx#L16-L30) — but only to redirect an already-authenticated user *forward*.])
- **`/dashboard/*`** — guarded by a `useEffect` redirect on a `localStorage` value
  ([dashboard/layout.tsx:33-37](src/app/dashboard/layout.tsx#L33-L37)). Trivially bypassed;
  the underlying APIs re-check the header credential, so the impact is limited to UI.
- **`/affiliate/*`** — same client-side pattern ([affiliate/layout.tsx](src/app/affiliate/layout.tsx)).
- **`useStore.isAdmin`** — a persisted, user-editable `localStorage` boolean
  ([useStore.ts:22-23,29](src/store/useStore.ts#L22-L23)). Currently gates nothing, which is the
  only reason it isn't a vulnerability.

**No role model exists.** `Admin.role` is declared as `'Admin' | 'SuperAdmin'`
([Admin.ts:15](src/models/Admin.ts#L15)) and is never read. Authorization is binary:
`verifyAdmin()` returns true or false.

**No ownership checks beyond the affiliate routes.** The affiliate routes correctly scope
queries by `payload.id` (e.g. [withdrawals/route.ts:20-22](src/app/api/affiliate/withdrawals/route.ts#L20-L22)) —
that part is right. The VIP user routes scope by the header-supplied `memberId` after verifying
`accessCode`, which is correct *given* the credential model, but the credential model is broken.

---

## 9. Security Audit

### 9.1 Injection

**NoSQL injection — CONFIRMED, authentication bypass.**

```ts
// src/app/api/vip/auth/login/route.ts:8-19
const { credential } = await req.json();
if (!credential) return ...;
const member = await VIPMembershipUser.findOne({
  $or: [ { telegramUsername: credential }, { membershipId: credential }, { accessCode: credential } ],
})
```

`credential` is used as a query value with no `typeof` guard. `POST` a body of
`{"credential": {"$ne": null}}` and the `$or` matches the first document in the collection —
the response then hands back that member's `accessCode`
([route.ts:29-36](src/app/api/vip/auth/login/route.ts#L29-L36)), which is a full session.

The affiliate login is accidentally protected: `email.toLowerCase()`
([affiliate/auth/login/route.ts:16](src/app/api/affiliate/auth/login/route.ts#L16)) throws on a
non-string, so the injection fails. That is luck, not design — and `password` reaches
`bcrypt.compare` unvalidated.

**Prototype pollution via `$set: body` + vulnerable Mongoose.** `pnpm audit` reports
*"Mongoose: Prototype pollution in mongoose update casting via `__proto__`-prefixed dotted path"*,
vulnerable `>=9.0.0 <9.7.2`; installed **9.6.2**. The codebase feeds unvalidated request bodies
straight into update casting in exactly the shape the advisory describes:

- [vip/members/[id]/route.ts:10-14](src/app/api/vip/members/[id]/route.ts#L10-L14) — `{ $set: body }`, **unauthenticated**
- [vip/plans/route.ts:34-38](src/app/api/vip/plans/route.ts#L34-L38) — `{ $set: body }`, **unauthenticated**, `upsert: true`
- [vip/payments/[id]/route.ts:120-124](src/app/api/vip/payments/[id]/route.ts#L120-L124) — `{ $set: {...updateData} }`, **unauthenticated**
- [collection-helpers.ts:30](src/lib/collection-helpers.ts#L30), [orders/route.ts:175](src/app/api/orders/route.ts#L175), [products/route.ts:29](src/app/api/products/route.ts#L29), [reviews/route.ts:29](src/app/api/reviews/route.ts#L29), [settings/route.ts:32](src/app/api/settings/route.ts#L32), [product-orders/route.ts:45](src/app/api/product-orders/route.ts#L45)

**Mass assignment** is the same set of call sites viewed differently: an authenticated admin —
or, for the three VIP routes, *anyone* — can set **any** schema field, including
`totalPaidBDT`, `remainingAmountBDT`, `status`, `banned`, `verified`, `commissionAmount`, and
`availableBalance`. No route uses a field allowlist.

**SQL injection:** N/A — no SQL.
**Command injection:** none — `grep -rn "eval(\|child_process\|exec("` over `src/` returns
no results. ✅
**Template injection:** none — no server-side template engine.

### 9.2 XSS

Two `dangerouslySetInnerHTML` sites:

- [page.tsx:103-119](src/app/page.tsx#L103-L119) — JSON-LD. The payload includes
  `data.settings?.site?.telegramLink`, which is **admin-editable CMS content**, passed through
  `JSON.stringify` into a `<script type="application/ld+json">`. `JSON.stringify` does **not**
  escape `</script>`. A `telegramLink` value containing `</script><script>…` breaks out of the
  block. Requires admin (or an unauthenticated `POST /api/site-settings`… which *is* guarded —
  but see the CMS GET/POST audit in §7.4). Low-privilege escalation path; still must be fixed
  by escaping `<`, `>`, `&` before injection.
- [GoogleAnalytics.tsx:17](src/components/GoogleAnalytics.tsx#L17) — GA snippet with an env-var
  id. Low risk.

**No CSP header exists** ([next.config.ts:12-25](next.config.ts#L12-L25)), so there is no
defense-in-depth behind either. Given that a VIP session credential lives in `localStorage`,
any XSS is an immediate account-takeover primitive.

### 9.3 CSRF

**No CSRF protection anywhere.** No token, no origin check, no `SameSite: strict`.

Both cookie-authenticated schemes use `sameSite: 'lax'`
([admin/login/route.ts:30](src/app/api/admin/login/route.ts#L30),
[affiliate/auth/login/route.ts:74](src/app/api/affiliate/auth/login/route.ts#L74)), which does
not cover cross-site top-level form POSTs. Every state-changing admin endpoint — including
`POST /api/admin/backup`, which does `deleteMany({})` on four collections — is reachable by a
cross-origin form submission if an admin visits a hostile page while logged in.

### 9.4 SSRF

No server-side outbound HTTP exists in application code (`axios` is imported only by the dead
`services/api.ts`). ✅

**But:** `next@16.2.6` is subject to two SSRF advisories reported by `pnpm audit` —
*"Server-Side Request Forgery in rewrites"* (high) and *"Server-Side Request Forgery in Server
Actions"* (high). Additionally `next.config.ts:6-10` allowlists three remote image hosts;
`res.cloudinary.com` is a **user-content host**, and the image optimizer will fetch arbitrary
paths under it. Combined with the *"Denial of Service in the Image Optimization"* advisory,
this is a live exposure.

### 9.5 Secrets

**In the working tree:**

| Secret | Location | Severity |
|---|---|---|
| `pro_access_23` — admin access key, plaintext | [AdminAccess.tsx:29](src/components/AdminAccess.tsx#L29) — **a client component, would be bundled to the browser** | 🔴 Critical |
| `pro_access_23` — seeded admin password | [seedDatabase.ts:19-24](src/lib/seedDatabase.ts#L19-L24) | 🔴 Critical |
| `admin@proaccess.com` / `pro_access_23` — **published in the README** | [README.md:52](README.md#L52) | 🔴 Critical |
| `'change_this_super_secret_jwt_key'` — JWT fallback | [adminAuth.ts:49,73](src/lib/adminAuth.ts#L49) | 🔴 Critical |
| `'affiliate_jwt_secret_change_me'` — JWT fallback | [affiliateAuth.ts:5](src/lib/affiliateAuth.ts#L5) | 🔴 Critical |

The two hardcoded fallbacks mean that **if `JWT_SECRET` is missing or misspelled in the
deployment environment, the application silently falls back to a secret that is published in
this repository** — and anyone can forge both admin cookies and affiliate JWTs. A missing
required secret must be a fatal startup error, never a default.

**In `.env`** — the file exists on disk with 21 variables and **is** covered by `.gitignore:33`.
Names only, all values `<redacted>` (§14). It notably contains `ADMIN_PASSWORD`, `JWT_SECRET`,
and `MONGODB_URI` — a full database connection string including credentials.

**In git history:** `UNKNOWN — this directory is not a git repository (`git status` →
`fatal: not a git repository`), so there is no history to scan.` The absence of version control
is itself a finding (§17).

**No `.env.example`** exists, so there is no safe template and no way to know which variables
are required.

### 9.6 Dependency vulnerabilities

```
$ pnpm audit
41 vulnerabilities found
Severity: 1 low | 21 moderate | 19 high
```

High-severity advisories (from the audit output; 19 total, ×3 duplicate `brace-expansion` paths):

```
high   Next.js: Server-Side Request Forgery in rewrites via ...
high   Next.js: Server-Side Request Forgery in Server Actions
high   Next.js: Middleware / Proxy bypass in App Router
high   Next.js: Denial of Service in App Router using Server ...
high   Serialize JavaScript is Vulnerable to RCE via ...
high   PostCSS: Path Traversal in Previous Source Map
high   PostCSS: Arbitrary file read and information ...
high   sharp inherited vulnerabilities in libvips
high   protobufjs: Denial of service through unbounded Any
high   js-yaml: YAML merge-key chains can force quadratic CPU
high   form-data: CRLF injection in form-data via unescaped ...
high   fast-uri vulnerable to host confusion via literal / via failed IDN  (×2)
high   brace-expansion: DoS via unbounded expansion length / exponential-time  (×4)
high   ws: Memory exhaustion DoS from tiny fragments and data
high   Axios Node HTTP adapter can use an inherited proxy
```

Notable moderates: **`Mongoose: Prototype pollution in mongoose update casting`** (directly
exploitable here — §9.1), `Next.js: Cache confusion of response bodies` (×2), `Next.js:
Unauthenticated disclosure of internal Server ...`, `Next.js: Unbounded Server Action payload
in Edge`, `PostCSS has XSS via Unescaped </style>`, and **11 separate `axios` advisories** —
for a package whose only importer is dead code.

Two structural observations:

1. **Four `next` advisories are fixed by a patch upgrade** — installed `16.2.6`, latest
   `16.2.12`. This is the same upgrade that may fix the build (§4). Highest-leverage single
   change available.
2. **A large share of the remaining advisories reach the tree only through `next-pwa@5.6.0`** —
   `serialize-javascript`, `@babel/core`, `js-yaml`, `brace-expansion`, `terser-webpack-plugin`,
   `workbox-*`. That package is **imported by zero files**. Deleting it is a pure win.

### 9.7 Rate limiting, security headers, CORS

**Rate limiting — one endpoint, and the implementation is broken:**

```ts
// src/lib/rate-limit.ts:3-23
const rateLimitMap = new Map();
export function rateLimit(ip: string, limit = 60, windowMs = 60 * 1000) {
  const now = Date.now();
  const userData = rateLimitMap.get(ip) || { count: 0, startTime: now };
  if (now - userData.startTime > windowMs) { userData.count = 1; userData.startTime = now; }
  else { userData.count++; }
  rateLimitMap.set(ip, userData);
  return userData.count <= limit;
}
```

- Applied to exactly **one** handler: `POST /api/orders`
  ([orders/route.ts:142-145](src/app/api/orders/route.ts#L142-L145)). Not on admin login, not
  on affiliate login or register, not on VIP login, not on checkout, not on coupon validation.
- **`rateLimitMap` is never pruned** — one entry per distinct IP, forever. A memory leak that
  doubles as a DoS vector (§10).
- **Keyed on `x-forwarded-for`**, taken raw and unparsed. Trivially spoofed; also picks up the
  entire comma-separated chain when behind multiple proxies, so the key varies per hop.
- **Per-process state.** On Vercel/serverless each instance has its own `Map`, so the effective
  limit is `5 × instance_count` and resets on every cold start. This provides essentially no
  protection in the intended deployment target.
- All requests without the header collapse to the shared key `'anonymous'`
  ([orders/route.ts:142](src/app/api/orders/route.ts#L142)) — one attacker can lock out all of
  them.
- `RATE_LIMIT_MAX` exists in `.env` and **is read by nothing** — the limits are hardcoded.

**Security headers** ([next.config.ts:12-25](next.config.ts#L12-L25)) — five present:
`X-Content-Type-Options: nosniff` ✅, `X-Frame-Options: DENY` ✅,
`X-XSS-Protection: 1; mode=block` (obsolete; ignored by modern browsers, and can itself
introduce bugs), `Referrer-Policy: strict-origin-when-cross-origin` ✅,
`Permissions-Policy: camera=(), microphone=(), geolocation=()` ✅.

**Missing:** `Content-Security-Policy` 🔴, `Strict-Transport-Security` 🔴,
`Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`. Also
`ENABLE_SECURITY_HEADERS` is in `.env` and is **read by nothing** — the headers are
unconditional, which is fine, but the variable is a lie.

**CORS:** not configured. Next.js defaults to same-origin for API routes, which is the correct
posture — this is a pass by default, not by design.

### 9.8 File uploads, path traversal, deserialization

- **No file upload handling exists.** Screenshots are submitted as URL *strings*
  (`Order.screenshotUrl`, `VIPMembershipPayment.screenshot`) that are stored unvalidated and
  later rendered. An attacker can store a `javascript:` or `data:` URI, or point at arbitrary
  external content. No scheme allowlist, no host allowlist, no length limit.
- **No path traversal surface** — no `fs` usage in application code. ✅
- **Unsafe deserialization:** `JSON.parse` on `localStorage`
  ([useVIPAuth.ts:24](src/hooks/useVIPAuth.ts#L24)) is wrapped in try/catch ✅. The real
  deserialization risk is `POST /api/admin/backup`
  ([backup/route.ts:54-69](src/app/api/admin/backup/route.ts#L54-L69)), which does
  `deleteMany({})` then `insertMany(untrustedArray)` for four collections with **zero
  validation** — a single malformed request destroys all CMS content irrecoverably (there is no
  backup of the backup).

### 9.9 Sensitive data in logs and error responses

**In responses:**
- 🔴 `GET /api/vip/members` returns **every member's `accessCode` and `phoneNumber`**,
  unauthenticated ([members/route.ts:25-29](src/app/api/vip/members/route.ts#L25-L29)).
- 🔴 `GET /api/vip/payments` returns all payments with `.populate('membershipUserId')`,
  therefore also every `accessCode` ([payments/route.ts:8-11](src/app/api/vip/payments/route.ts#L8-L11)).
- 🔴 `POST /api/vip/auth/login` and `GET /api/vip/auth/me` return `accessCode` in the body by
  design ([login:31](src/app/api/vip/auth/login/route.ts#L31)).
- 🟠 `GET /api/settings` (public) returns `paymentSettings`, which holds live bKash/Nagad
  account numbers ([Settings.ts:87-112](src/models/Settings.ts#L87-L112)).
- 🟠 `GET /api/orders/[id]` and `/api/product-orders/[id]` (public via the factory) return full
  buyer PII — name, Telegram handle, payment number, transaction id.
- 🟠 ~19 handlers return `error.message` verbatim (§7.5), leaking Mongoose validation details,
  collection names, and duplicate-key values.

**In logs:** 23 `console.error` calls, no structured logging, no redaction.
[adminAuth.ts:87](src/lib/adminAuth.ts#L87) logs the raw verification error;
[orders/route.ts:159](src/app/api/orders/route.ts#L159) logs on a path where the request body
(containing customer PII) may be attached to the error.

### 9.10 Overly permissive IAM / DB / bucket / CORS

- **Database:** `UNKNOWN — the MongoDB user's role and the cluster's network allowlist cannot
  be determined from the repo.` The application performs `deleteMany`, `insertMany`, and
  `findByIdAndDelete`, so the credential must be at least `readWrite`. Verify it is **not**
  `dbAdmin`/`atlasAdmin` and that IP access is not `0.0.0.0/0`.
- **Buckets:** none. Cloudinary is referenced only as an image host; `NEXT_PUBLIC_CLOUDINARY_FOLDER`
  is in `.env` and read by nothing.
- **IAM:** no cloud IAM in the repo. `UNKNOWN`.
- **CORS:** default (same-origin). ✅

### 9.11 Financial integrity defects

These are security findings, not merely bugs, because they let a user extract money.

**A. Price is taken from the client.**
```ts
// src/app/api/orders/route.ts:148-151
const data = await req.json().catch(() => null);
if (!data) return ...;
const order = await Order.create(data);          // `amount` comes straight from the browser
```
The browser computes it at [checkout/page.tsx:110-113](src/app/checkout/page.tsx#L110-L113) and
posts it at [checkout/page.tsx:137-139](src/app/checkout/page.tsx#L137-L139). Set `amount: 1`
and the order is created for ৳1. Identical issue at
[product-orders/route.ts:50](src/app/api/product-orders/route.ts#L50).
*(By contrast, `/api/vip/checkout` correctly re-derives price from the `VIPPlan` document at
[route.ts:130-135](src/app/api/vip/checkout/route.ts#L130-L135) — proving the team knows the
right pattern and simply didn't apply it consistently.)*

**B. Withdrawal balance check is a TOCTOU race with no transaction.**
```ts
// src/app/api/affiliate/withdrawals/route.ts:100-125
const wallet = await AffiliateWallet.findOne({ affiliateId });
if (!wallet || wallet.availableBalance < amount) {          // ← check
  return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
}
...
const withdrawal = await AffiliateWithdrawal.create({ ... });
wallet.availableBalance -= amount;                          // ← act, many statements later
wallet.withdrawnBalance += amount;
await wallet.save();
```
N concurrent requests all read the same balance, all pass the check, and all succeed. There is
no `findOneAndUpdate` with a `$gte` guard, no optimistic-concurrency version check, and **no
MongoDB session/transaction anywhere in the codebase** (`grep` for `startSession` → 0 hits).
The same wallet is also mutated by
[orders/route.ts:187-193](src/app/api/orders/route.ts#L187-L193),
[vip/payments/[id]/route.ts:66-78](src/app/api/vip/payments/[id]/route.ts#L66-L78), and
[admin/affiliates/withdrawals/[id]/route.ts:30-47](src/app/api/admin/affiliates/withdrawals/[id]/route.ts#L30-L47),
so lost updates are likely even without an attacker.

**C. Double-entry ledger is written with wrong values.** `AffiliateTransaction.balanceBefore` /
`balanceAfter` are computed *after* the wallet has already been mutated:
```ts
// src/app/api/orders/route.ts:187-205
wallet.availableBalance += referral.commissionAmount;
await wallet.save();
...
balanceBefore: wallet ? wallet.availableBalance - referral.commissionAmount : 0,
balanceAfter:  wallet ? wallet.availableBalance : 0,
```
The subtraction happens to reconstruct the right number here, but the same pattern at
[withdrawals/route.ts:131-132](src/app/api/affiliate/withdrawals/route.ts#L131-L132) and
[vip/payments/[id]/route.ts:92-93](src/app/api/vip/payments/[id]/route.ts#L92-L93) is fragile,
and at [orders/route.ts:111](src/app/api/orders/route.ts#L111) the wallet may have been created
moments earlier with different fields. The audit trail cannot be trusted.

**D. Balances are denormalized into two places that drift.** `AffiliateUser` carries
`availableBalance`, `pendingBalance`, `withdrawnBalance`, `lifetimeEarnings`
([AffiliateUser.ts:52-55](src/models/AffiliateUser.ts#L52-L55)) **and** `AffiliateWallet`
carries the same four fields ([AffiliateWallet.ts:14-17](src/models/AffiliateWallet.ts#L14-L17)).
They are updated by separate, non-atomic statements — e.g.
[orders/route.ts:187-197](src/app/api/orders/route.ts#L187-L197) updates the wallet with
`.save()` and the user with `$inc` in two different round-trips. Reads are inconsistent:
`/api/affiliate/wallet` reads the wallet, `/api/affiliate/auth/me` reads the user
([auth/me/route.ts:34-37](src/app/api/affiliate/auth/me/route.ts#L34-L37)). **These will
disagree.** There must be exactly one source of truth.

**E. `withdrawnBalance` is incremented at request time, before payout.**
[withdrawals/route.ts:123](src/app/api/affiliate/withdrawals/route.ts#L123) increments it when
the request is *created*; the rejection path then decrements it
([admin/.../withdrawals/[id]/route.ts:33](src/app/api/admin/affiliates/withdrawals/[id]/route.ts#L33)).
Pending withdrawals are therefore reported as already withdrawn.

**F. Unauthenticated commission crediting.**
`POST /api/affiliate/commissions/process` ([route.ts:9-11](src/app/api/affiliate/commissions/process/route.ts#L9-L11))
accepts `{orderId, orderStatus: 'completed', orderAmount}` from anyone and credits the linked
affiliate's `pendingBalance`. `POST /api/affiliate/referrals/create`
([route.ts:8](src/app/api/affiliate/referrals/create/route.ts#L8)) lets anyone fabricate the
referral record in the first place. Chained with the unauthenticated
`PATCH /api/vip/payments/[id]` (which moves commissions to `availableBalance`), an attacker can
self-fund an affiliate wallet and withdraw real money.

**G. Self-referral prevention is string matching.**
[orders/route.ts:49-50](src/app/api/orders/route.ts#L49-L50) compares `telegramUsername` and
lowercased `fullName`. Changing one character defeats it. It also throws if
`aff.telegramUsername` is `undefined` — `.replace` on undefined — inside a path with no
per-statement error isolation.

---

## 10. Performance Audit

### 10.1 Blocking work on the render path

**Every homepage request runs an unbounded write loop:**
```ts
// src/app/page.tsx:36-43
const expiredFlashOffers = await FlashOffer.find({ expired: false, endDate: { $lt: now } });
for (const offer of expiredFlashOffers) {
  offer.expired = true;
  await offer.save();               // ← sequential round-trip per document, on a GET render
}
```
Duplicated at [flash-offers/active/route.ts:9-19](src/app/api/flash-offers/active/route.ts#L9-L19).
Should be one `updateMany({expired:false, endDate:{$lt:now}}, {$set:{expired:true}})`, and it
belongs in a scheduled job, not a render.

**Every request runs a seed check.** `Settings.countDocuments()` on both
[layout.tsx:62](src/app/layout.tsx#L62) and [page.tsx:24](src/app/page.tsx#L24), plus a
`VIPPlan.findOne({featured:true})` at [page.tsx:28](src/app/page.tsx#L28). Three wasted queries
per render, forever, to guard a one-time initialization. Worse, `seedDatabase()` can fire
**concurrently from multiple requests** on a cold database — there is no lock — producing
duplicate `Settings` documents and breaking the `findOne()` singleton assumption everywhere.

**Nothing is cached.** No `revalidate` export, no `unstable_cache`, no `fetch` cache options,
no CDN directives. The only caching-related export in the entire project is
`export const dynamic = 'force-dynamic'` at
[checkout/layout.tsx:1](src/app/checkout/layout.tsx#L1), which *disables* caching. The homepage
is fully dynamic and hits MongoDB 8+ times per view. `revalidatePath('/')` is called on CMS
writes ([reviews:31](src/app/api/reviews/route.ts#L31), [products:31](src/app/api/products/route.ts#L31),
[settings:37](src/app/api/settings/route.ts#L37), [collection-helpers:32,49](src/lib/collection-helpers.ts#L32)),
which is the right instinct — but with no ISR configured there is nothing to revalidate.

**Serialization overhead.** `JSON.parse(JSON.stringify(x))` is applied to five result sets per
homepage render ([page.tsx:59-63](src/app/page.tsx#L59-L63)) and once more in
[layout.tsx:68](src/app/layout.tsx#L68). A full serialize/deserialize round-trip of the entire
CMS payload on every request. `.lean()` is already used, so most of this is unnecessary.

### 10.2 Unbounded queries and in-memory aggregation

Full list in §6.6. The worst offender:

```ts
// src/app/api/admin/analytics/route.ts:32-33
const completedOrdersData = await Order.find({ status: 'Completed' }, 'amount');
const totalRevenue = completedOrdersData.reduce((sum, o) => sum + (o.amount || 0), 0);
```
Loads every completed order into process memory to compute a sum that MongoDB will do in the
database. Grows linearly with lifetime order count. Should be
`Order.aggregate([{$match:{status:'Completed'}},{$group:{_id:null,total:{$sum:'$amount'}}}])` —
a pattern the codebase already uses correctly at
[vip/stats/route.ts:16-23](src/app/api/vip/stats/route.ts#L16-L23).

`GET /api/admin/backup` ([route.ts:16-21](src/app/api/admin/backup/route.ts#L16-L21)) loads four
entire collections into memory and serializes them into one response with no streaming.

### 10.3 Memory-leak risks

1. **`rateLimitMap` grows without bound** ([rate-limit.ts:3](src/lib/rate-limit.ts#L3)) — one
   entry per unique `x-forwarded-for` value, never evicted. Since the header is attacker-
   controlled, this is a remote memory-exhaustion primitive: send N requests with N distinct
   spoofed values and the map grows to N. There is no TTL sweep and no max size.
2. **`cached.promise` is never cleared on rejection** ([mongodb.ts:30](src/lib/mongodb.ts#L30)) —
   not a leak, but a permanent poison-pill (§6.1).

### 10.4 Missing indexes

Cross-referenced from §6.6. The two that matter most on the hot path:

- `VIPPlan { featured: 1, visible: 1 }` — a **collection scan on every checkout**
  ([vip/checkout/route.ts:123](src/app/api/vip/checkout/route.ts#L123)).
- `Product { visible: 1, order: 1 }`, `Review { visible: 1, order: 1 }`,
  `FAQ { visible: 1, order: 1 }`, `FlashOffer { visible: 1, expired: 1, startDate: 1, endDate: 1 }` —
  **four collection scans on every homepage render** ([page.tsx:45-56](src/app/page.tsx#L45-L56)).

### 10.5 Connection pool

No pool configuration at all ([mongodb.ts:26-28](src/lib/mongodb.ts#L26-L28)) — see §6.1.

### 10.6 Frontend

- **`next/image` is used zero times** across 190 files, while **9 raw `<img>` tags** exist
  (9 × `@next/next/no-img-element`). `next.config.ts:5-11` configures `remotePatterns` for three
  image CDNs that no optimized image ever uses. Every product image, avatar, and screenshot
  ships unoptimized, unsized (→ layout shift), and non-lazy.
- **Missing assets → guaranteed 404s:** `layout.tsx:33,46,50` reference `/og-image.png` and
  `/apple-touch-icon.png`; `page.tsx:113` references `/logo.png`; `manifest.ts` references
  `/icon-192x192.png` and `/icon-512x512.png`. `public/` contains **only** the five stock
  Next.js SVGs. Every social preview and PWA icon is broken.
- **No code splitting.** Zero `next/dynamic` or `React.lazy`. The admin dashboard eagerly
  imports all 10 tab components at
  [admin/dashboard/page.tsx:30-39](src/app/admin/dashboard/page.tsx#L30-L39) — **5,655 lines**
  of client component delivered in one bundle to anyone who loads the page.
- **Five always-mounted global widgets** on every page
  ([RootProviders.tsx:25-30](src/providers/RootProviders.tsx#L25-L30)), plus a **second**
  `CommandPalette` import in `layout.tsx:71` that is never rendered.
- **Re-render problems: 24 × `react-hooks/set-state-in-effect`** (e.g.
  [admin/dashboard/page.tsx:51-57](src/app/admin/dashboard/page.tsx#L51-L57),
  [VIPPlansTab.tsx:688-690](src/app/admin/dashboard/tabs/VIPPlansTab.tsx#L688)) — each a
  guaranteed double render — plus 4 × `react-hooks/purity` and 1 × `exhaustive-deps`.
- **`framer-motion` is imported in 55 of 190 files**, including static content.
- `QueryClient` has no `staleTime`, so every mount refetches ([QueryProvider.tsx:7](src/providers/QueryProvider.tsx#L7)).
- **Bundle size:** `UNKNOWN — the build fails, so no bundle report could be produced.`

---

## 11. Reliability & Observability

### 11.1 Error handling consistency

120 `catch` blocks across `src/`. Three incompatible conventions (§7.5). Concretely:

**Swallowed errors — caught and entirely discarded:**

| Location | Code | Consequence |
|---|---|---|
| [ReferralTracker.tsx:31](src/components/ReferralTracker.tsx#L31) | `} catch {}` | The only truly empty catch block. Referral attribution can fail silently — directly costing affiliates money |
| [ReferralTracker.tsx:28](src/components/ReferralTracker.tsx#L28) | `.catch(() => {})` | Click-tracking failure invisible |
| [VIPSection.tsx:667](src/sections/VIPSection.tsx#L667) | `.catch(() => {})` | Payment-method fetch failure → checkout renders with no payment options and no error shown |
| [useVIPAuth.ts:26-28](src/hooks/useVIPAuth.ts#L26-L28) | `catch { localStorage.removeItem(...) }` | Acceptable (recovery), but silent |

**Error discarded, generic message returned** — ~25 handlers use bare `catch {`, including
[vip/auth/login:37](src/app/api/vip/auth/login/route.ts#L37),
[vip/checkout:230](src/app/api/vip/checkout/route.ts#L230),
[affiliate/withdrawals:69,155](src/app/api/affiliate/withdrawals/route.ts#L69),
[affiliate/settings:30](src/app/api/affiliate/settings/route.ts#L30),
[vip/members:17,30,41](src/app/api/vip/members/route.ts#L17), and all of `vip/plans`,
`vip/payments`, `vip/stats`. **A failed VIP checkout produces `{error:'Checkout failed'}` and
leaves zero diagnostic trace on the server.** For a payment flow this is disqualifying.

**Deliberately suppressed within a money path:**
```ts
// src/app/api/vip/payments/[id]/route.ts:105-107
} catch (err) {
  console.error('Commission processing error:', err);
}
```
`processCommissionForVIPPayment` swallows every failure. The payment is marked approved and the
member's balance is updated, but if commission processing throws partway through — after
crediting the wallet but before writing the `AffiliateTransaction`, say — the caller never knows
and the ledger is silently corrupt.

**No error boundary hierarchy.** One file, [error.tsx](src/app/error.tsx), and it is written
against the wrong contract (§12). No `not-found.tsx`, no route-segment error boundaries, no
`loading.tsx` anywhere.

### 11.2 Logging

- **`console.*` only** — 31 calls total, 23 of them `console.error`. No logging library, no log
  levels, no structured/JSON output, no correlation or request IDs, no sampling.
- `console.log` is used for **seed progress in production code paths**
  ([seedDatabase.ts:18,30,46,53,60,67](src/lib/seedDatabase.ts#L18)) — which run on the
  homepage render path.
- No redaction. [adminAuth.ts:87,104](src/lib/adminAuth.ts#L87) and
  [orders/route.ts:159,221](src/app/api/orders/route.ts#L159) log raw error objects that may
  carry request payloads containing customer PII.
- Logging is **inconsistent by design**: the routes that most need diagnostics (VIP checkout,
  withdrawals, commission processing) are precisely the ones using bare `catch {` with no log.

### 11.3 Monitoring, metrics, tracing, alerting, health checks

| Capability | Status |
|---|---|
| APM / error tracking (Sentry, etc.) | ❌ None |
| Metrics (Prometheus, StatsD, OTel) | ❌ None. `@opentelemetry/api` is an *optional peer* of Next and is not installed |
| Distributed tracing | ❌ None |
| Alerting | ❌ None |
| **Health check endpoint** | ❌ **None.** No `/api/health`, no readiness or liveness probe. There is no way for a load balancer or orchestrator to know whether the app can reach MongoDB |
| Uptime monitoring | `UNKNOWN — external to the repo` |
| Analytics | Google Analytics + Facebook Pixel, client-side only — product analytics, not operational |

### 11.4 Timeouts, retries, idempotency, shutdown, transactions

| Concern | Status |
|---|---|
| **DB timeouts** | ❌ None (§6.1) |
| **HTTP timeouts** | N/A server-side; client `fetch` calls have no `AbortSignal.timeout` anywhere |
| **Retries** | ❌ None. TanStack Query's default (3 retries) applies to client reads only, and is unconfigured |
| **Idempotency** | ⚠️ Partial and accidental. `Order.transactionId` is `unique`, giving accidental dedupe on product orders — but `VIPMembershipPayment.transactionId` is **not** unique, so the same VIP payment can be submitted repeatedly. `POST /api/vip/user/submit-payment` has no dedupe. No idempotency-key header is supported anywhere |
| **Graceful shutdown** | ❌ None. No `SIGTERM` handler, no connection drain. In-flight multi-document money mutations will be torn in half on deploy |
| **Transaction boundaries** | ❌ **None. `grep` for `startSession` / `withTransaction` returns zero results.** Every money operation spans 3–6 independent writes (§9.11). Any failure mid-sequence leaves permanently inconsistent state — e.g. [vip/payments/[id]/route.ts:145-160](src/app/api/vip/payments/[id]/route.ts#L145-L160) updates the member, then processes commissions; a crash between them means the member is credited and the affiliate is not |
| **Circuit breakers / bulkheads** | ❌ None |
| **Backups** | ⚠️ A manual `GET /api/admin/backup` that dumps 4 of 24 collections. **`Order`, `ProductOrder`, and all 9 affiliate models and all 5 VIP models are not backed up** ([backup/route.ts:16-21](src/app/api/admin/backup/route.ts#L16-L21)). No scheduling, no offsite copy, no restore test |

---

## 12. Code Quality

### 12.1 Size

```
$ find src -type f \( -name '*.ts' -o -name '*.tsx' -o -name '*.css' \) | xargs wc -l
  22342 total
```

| Language | LOC | Files |
|---|---|---|
| TypeScript (`.tsx`) | 15,441 | ~110 |
| TypeScript (`.ts`) | 6,768 | ~80 |
| CSS | 133 | 1 |
| **Total (`src/`)** | **22,342** | **190** |

68 of 190 files (36%) are `"use client"`.

### 12.2 Ten largest files

| # | File | Lines |
|---|---|---|
| 1 | [src/sections/VIPSection.tsx](src/sections/VIPSection.tsx) | 1,051 |
| 2 | [src/app/admin/dashboard/tabs/AffiliatesTab.tsx](src/app/admin/dashboard/tabs/AffiliatesTab.tsx) | 997 |
| 3 | [src/app/admin/dashboard/tabs/ProductsTab.tsx](src/app/admin/dashboard/tabs/ProductsTab.tsx) | 962 |
| 4 | [src/app/admin/dashboard/tabs/VIPPlansTab.tsx](src/app/admin/dashboard/tabs/VIPPlansTab.tsx) | 863 |
| 5 | [src/app/admin/dashboard/tabs/VIPMembersTab.tsx](src/app/admin/dashboard/tabs/VIPMembersTab.tsx) | 769 |
| 6 | [src/app/admin/dashboard/tabs/OrdersTab.tsx](src/app/admin/dashboard/tabs/OrdersTab.tsx) | 731 |
| 7 | [src/app/admin/dashboard/tabs/SettingsTab.tsx](src/app/admin/dashboard/tabs/SettingsTab.tsx) | 607 |
| 8 | [src/app/checkout/page.tsx](src/app/checkout/page.tsx) | 527 |
| 9 | [src/sections/ProductShowcase.tsx](src/sections/ProductShowcase.tsx) | 449 |
| 10 | [src/app/admin/dashboard/tabs/FlashOffersTab.tsx](src/app/admin/dashboard/tabs/FlashOffersTab.tsx) | 413 |

`VIPSection.tsx` is a 1,051-line client component containing the VIP marketing section, a
pricing comparison, a multi-step checkout modal, coupon validation, payment-method selection,
`localStorage` session writing, and a redirect countdown — at least six responsibilities in one
file. It is the single biggest liability in the codebase after the auth layer (see §16).

### 12.3 Lint results

```
$ pnpm lint
✖ 683 problems (555 errors, 128 warnings)
[ELIFECYCLE] Command failed with exit code 1.
```

| Rule | Count |
|---|---|
| `@typescript-eslint/no-explicit-any` | **516** |
| `@typescript-eslint/no-unused-vars` | 117 |
| `react-hooks/set-state-in-effect` | 24 |
| `@next/next/no-img-element` | 9 |
| `react/no-unescaped-entities` | 4 |
| `react-hooks/purity` | 4 |
| `prefer-rest-params` | 2 |
| `prefer-spread`, `prefer-const`, `react-hooks/exhaustive-deps`, `no-unused-expressions`, `no-require-imports`, `no-unsafe-function-type`, `no-html-link-for-pages` | 1 each |

The lint script is `"lint": "eslint"` with no path argument and no `--max-warnings`. It has
clearly never been run to green.

### 12.4 Type-safety gaps

`tsc --noEmit` exits 0, which is misleading. `strict: true` is set
([tsconfig.json:9](tsconfig.json#L9)) and then defeated:

- **485 occurrences of `: any`** (`grep -rn ": any" src | wc -l`), 516 by ESLint's count
  including inferred positions.
- Every single API handler catches as `catch (error: any)` and then accesses `.message`.
- `(global as any).mongoose` ([mongodb.ts:14,17](src/lib/mongodb.ts#L14)).
- `createCollectionItemRoute(Model: any)` ([collection-helpers.ts:6](src/lib/collection-helpers.ts#L6))
  and `withRateLimit(handler: Function, ...)` ([rate-limit.ts:25](src/lib/rate-limit.ts#L25)) —
  the two shared abstractions are both untyped.
- `const rateLimitMap = new Map();` ([rate-limit.ts:3](src/lib/rate-limit.ts#L3)) — `Map<any,any>`.
- `useStore` persists `selectedOrderContext: any | null`
  ([useStore.ts:13](src/store/useStore.ts#L13)) — the checkout's entire product/plan context is
  untyped, which is how a client-computed price reaches the server unchecked.
- Unchecked casts on lean documents: `.lean() as any` at
  [withdrawals/route.ts:32-33](src/app/api/affiliate/withdrawals/route.ts#L32-L33),
  [orders/route.ts:87](src/app/api/orders/route.ts#L87), and elsewhere.
- `require('crypto')` inside an ESM module ([adminAuth.ts:43](src/lib/adminAuth.ts#L43)) —
  flagged by `no-require-imports`; will throw in an Edge runtime.
- **Not one API request body is typed or validated.** `await req.json()` returns `any` and it
  flows directly into Mongoose.

### 12.5 Duplicated logic

**Affiliate attribution — three near-identical implementations that disagree:**

| Implementation | Lines | Divergence |
|---|---|---|
| `processProductReferral` [orders/route.ts:14-125](src/app/api/orders/route.ts#L14-L125) | 111 | Ignores coupon `expireDate` and `usageLimit`; applies a `referralSignupReward` bonus |
| `processAffiliateReferral` [vip/checkout/route.ts:23-98](src/app/api/vip/checkout/route.ts#L23-L98) | 75 | Also ignores expiry/limit; no signup reward; different self-referral checks |
| `POST /api/affiliate/referrals/create` [route.ts:8-111](src/app/api/affiliate/referrals/create/route.ts#L8-L111) | 103 | **No self-referral check at all**; unauthenticated |

Only [vip/checkout/route.ts:144](src/app/api/vip/checkout/route.ts#L144) checks `expireDate` and
`usageLimit` — and it does so in the *pricing* block, not the attribution block, so a coupon can
be expired for discount purposes yet still earn commission.

**Commission crediting — four copies** of the same wallet-update + `AffiliateUser.$inc` +
`AffiliateTransaction.create` + `AffiliateNotification.create` sequence:
[orders/route.ts:187-215](src/app/api/orders/route.ts#L187-L215),
[vip/payments/[id]/route.ts:66-104](src/app/api/vip/payments/[id]/route.ts#L66-L104),
[commissions/process/route.ts:45-84](src/app/api/affiliate/commissions/process/route.ts#L45-L84),
[admin/affiliates/withdrawals/[id]/route.ts:30-47](src/app/api/admin/affiliates/withdrawals/[id]/route.ts#L30-L47).
Each writes `balanceBefore`/`balanceAfter` slightly differently (§9.11C).

**Other duplication:** `generateAccessCode()` verbatim in
[VIPMembershipUser.ts:38-45](src/models/VIPMembershipUser.ts#L38-L45) and
[vip/checkout/route.ts:14-21](src/app/api/vip/checkout/route.ts#L14-L21). The affiliate-ref
cookie/localStorage regex is copy-pasted three times:
[VIPSection.tsx:676](src/sections/VIPSection.tsx#L676),
[checkout/page.tsx:133](src/app/checkout/page.tsx#L133),
[affiliate/register/page.tsx:56](src/app/affiliate/register/page.tsx#L56). Auto-seed logic is
duplicated between [layout.tsx:62-65](src/app/layout.tsx#L62-L65) and
[page.tsx:24-32](src/app/page.tsx#L24-L32).

### 12.6 Circular dependencies

None detected by inspection. The dependency graph is shallow (`app/` → `lib/` → `models/`) and
`lib/` never imports from `app/`. ✅ (No tooling was run; this is a manual read.)

### 12.7 TODO / FIXME / HACK / XXX

`grep -rnE "TODO|FIXME|HACK|XXX" src` returns **six matches, all false positives** — they are
`XXX` placeholder digits inside phone-number strings:

- [seed/defaultData.ts:98](src/seed/defaultData.ts#L98) — `"number": "017XXXXXXXX"`
- [seed/defaultData.ts:99](src/seed/defaultData.ts#L99) — `"number": "018XXXXXXXX"`
- [dashboard/login/page.tsx:68-69](src/app/dashboard/login/page.tsx#L68-L69) — `'VIP-XXX'`, `'XXXXXXXX'` UI hints
- [affiliate/withdrawals/page.tsx:15-16](src/app/affiliate/withdrawals/page.tsx#L15-L16) — `'01XXXXXXXXX'` placeholders

**There are zero genuine TODO/FIXME markers.** Read carefully, this is not a good sign: a
codebase with 555 lint errors, no tests, and unauthenticated payment endpoints has plenty that
*should* be marked. The absence of markers reflects an absence of review, not an absence of
known problems.

### 12.8 Commented-out code and no-ops

- [next.config.ts:5](next.config.ts#L5) — `/* config options here */` scaffold comment.
- [AuthProvider.tsx:5](src/providers/AuthProvider.tsx#L5) — *"SessionProvider removed. Admin
  auth is now handled with a secure cookie and middleware."* — **there is no middleware.** The
  comment documents an architecture that does not exist.
- [admin/dashboard/tabs/CurrencyTab.tsx:18](src/app/admin/dashboard/tabs/CurrencyTab.tsx#L18) —
  *"For now, we update the global Zustand store which persists to localStorage"* — currency
  rates are client-local, so different admins see different prices.
- [admin/backup/route.ts:53](src/app/admin/backup/route.ts#L53) — `// WARNING: This replaces
  current data` — an acknowledged destructive operation with no confirmation and no validation.
- **[admin/affiliates/withdrawals/[id]/route.ts:66](src/app/api/admin/affiliates/withdrawals/[id]/route.ts#L66)** —
  `withdrawal.amount = withdrawal.amount;` — a self-assignment no-op. Almost certainly a
  half-finished edit in a money path.
- [layout.tsx:71](src/app/layout.tsx#L71) — `CommandPalette` imported and never used (it is
  already rendered by `RootProviders`).
- [affiliateAuth.ts:47-53](src/lib/affiliateAuth.ts#L47-L53) — `setAuthCookie()` exported,
  never called.
- [rate-limit.ts:25-33](src/lib/rate-limit.ts#L25-L33) — `withRateLimit()` exported, never called.
- [adminAuth.ts:4-5](src/lib/adminAuth.ts#L4-L5) — `decoder` declared, used only in an
  unreachable non-Node branch.

### 12.9 Naming and structural inconsistencies

- **Import placement:** `layout.tsx` puts imports at lines 1-8, **then again at 54-56**, and
  **again at line 71** — interleaved with the `metadata` export and a function definition.
- **Update semantics differ per route:** some use `POST` with an optional `_id` to mean
  "upsert" ([products:28](src/app/api/products/route.ts#L28),
  [reviews:28](src/app/api/reviews/route.ts#L28),
  [product-orders:42](src/app/api/product-orders/route.ts#L42)); others use `PATCH`
  ([orders:164](src/app/api/orders/route.ts#L164)); the `[id]` factories use `PATCH`. Three
  conventions for one operation.
- **Auth-check naming:** `verifyAdmin()` returns `{valid, email}`, `verifyAffiliate()` returns
  `{valid, payload}`, VIP checks are inline. Three shapes.
- **Model field naming:** `AffiliateWallet` has `lifetimeEarnings`, but
  [orders/route.ts:97](src/app/api/orders/route.ts#L97) creates one with `totalEarned: 0` and
  [withdrawals/route.ts:40](src/app/api/affiliate/withdrawals/route.ts#L40) reads
  `wallet.totalEarned` — **a field that does not exist in the schema.** It silently reads
  `undefined` and reports `0`.
- **Naming collision:** `src/app/error.tsx` exports a component named `GlobalError` that
  renders `<html>`/`<body>` — the `global-error.tsx` contract, per
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md:163`:
  *"Global error UI must define its own `<html>` and `<body>` tags… This file replaces the root
  layout."* As `error.tsx` it nests a second `<html>` inside the root layout's. (Renaming it
  does **not** fix the build failure — verified in §4 — but it is still wrong.)
- **Language mixing:** `AffiliateNotification.message` templates hardcode `৳` in some places and
  `$` in others for the same value ([orders:84](src/app/api/orders/route.ts#L84) uses `$`,
  [orders:214](src/app/api/orders/route.ts#L214) uses `৳`) — a currency-display bug in
  user-facing text.

---

## 13. Testing

**There are no tests.**

```
$ find . -path ./node_modules -prune -o \( -name '*.test.*' -o -name '*.spec.*' \
    -o -name 'jest.config*' -o -name 'vitest.config*' -o -name 'playwright.config*' \) -print
(no output)
```

| Item | Status |
|---|---|
| Test framework | ❌ None installed (no jest, vitest, playwright, cypress, testing-library) |
| Test files | **0** |
| Test script | ❌ Absent from `package.json` |
| Coverage | **0%** — `.gitignore:70` optimistically ignores `coverage/`, `playwright-report/`, `test-results/`, `cypress/videos/`, `cypress/screenshots/`. The intent existed; the tests never did |
| Type-level safety as a substitute | Weak — 516 `any` escapes (§12.4) |

### Highest-risk untested code paths, ranked

1. **`processCommissionForVIPPayment`** ([vip/payments/[id]/route.ts:11-108](src/app/api/vip/payments/[id]/route.ts#L11-L108)) —
   98 lines of money movement across 5 collections, with a top-level catch that swallows every
   failure. Branches on `isFirstPayment` vs installment, creates or mutates wallets, and writes
   a ledger. Zero tests. **This code decides how much real money is owed.**
2. **`POST /api/affiliate/withdrawals`** ([route.ts:74-157](src/app/api/affiliate/withdrawals/route.ts#L74-L157)) —
   the payout path, with a known race (§9.11B).
3. **`processProductReferral`** ([orders/route.ts:14-125](src/app/api/orders/route.ts#L14-L125)) —
   111 lines, 6 collections, silent early-returns at lines 46, 49, 50, 57.
4. **`POST /api/vip/checkout`** ([route.ts:100-232](src/app/api/vip/checkout/route.ts#L100-L232)) —
   133 lines: pricing, coupon application, member creation, payment creation, notification,
   affiliate attribution. One `catch { }` for all of it.
5. **`verifyAdminAuthToken`** ([adminAuth.ts:58-90](src/lib/adminAuth.ts#L58-L90)) —
   hand-rolled crypto. Untested hand-rolled crypto is a contradiction in terms.
6. **`PATCH /api/orders`** ([route.ts:164-224](src/app/api/orders/route.ts#L164-L224)) — the
   status transition that releases commissions; the guard at line 179 compares against three
   different casings of "completed", which suggests prior bugs.
7. **`seedDatabase`** ([seedDatabase.ts:12-189](src/lib/seedDatabase.ts#L12-L189)) — runs on the
   public homepage render path with no concurrency guard.
8. **Currency conversion** — `usdtRate` defaults to `125` ([CurrencySettings.ts:10](src/models/CurrencySettings.ts#L10))
   and is hardcoded again as `Math.round(amountBDT / 125)` at
   [vip/user/submit-payment/route.ts:32](src/app/api/vip/user/submit-payment/route.ts#L32).
   Two sources of truth for an exchange rate, neither tested.

---

## 14. Build, CI/CD & Config

### 14.1 Build tooling

- **Next.js 16 with Turbopack** (the build output confirms `▲ Next.js 16.2.6 (Turbopack)`).
- No custom webpack config, no bundle analyzer, no source-map upload.
- `next.config.ts` is 27 lines: image remote patterns + 5 headers. Nothing else.
- **`next-pwa` is a declared dependency and is never wired into `next.config.ts`.** There is a
  `manifest.ts` producing a PWA manifest that references icons which do not exist. The PWA
  feature is half-built and non-functional.
- **`babel-plugin-react-compiler@1.0.0`** is installed but `reactCompiler` is not enabled in
  `next.config.ts` — a dependency (and a build-time cost, via the resolution key
  `next@16.2.6_..._babel-plugin-react-compiler@1.0.0_...`) for a disabled feature.
- **Bundle output size: `UNKNOWN — the build fails before emitting a report` (§4).**

### 14.2 Docker

**None.** No `Dockerfile`, no `docker-compose.yml`, no `.dockerignore`. If containerization is
planned, note that `.dockerignore` is missing and `.env` is present in the working tree — a
naive `COPY . .` would bake production secrets into an image layer.

### 14.3 CI/CD

**None.** No `.github/`, no `.gitlab-ci.yml`, no `Jenkinsfile`, no `vercel.json`.

- Pipeline stages: none.
- Deploy process: `UNKNOWN — not defined anywhere in the repo.` `.gitignore:38` ignores
  `.vercel/`, implying Vercel, but nothing confirms it.
- Rollback capability: `UNKNOWN`. **Since the project is not under version control (§17),
  there is no commit to roll back to.** This is the practical situation: rollback is
  impossible.

### 14.4 Required environment variables

Extracted from `.env` (21 variables). **NAMES ONLY — every value is `<redacted>`.**

| Variable | Consumed at | Validated? | Safe default? |
|---|---|---|---|
| `NODE_ENV` | Next.js internals; gates cookie `secure` in 5 places | ❌ | ⚠️ **Should not be set manually** — Next warns about it at build time (§4) |
| `NEXT_PUBLIC_SITE_URL` | [AffiliateUser.ts:75](src/models/AffiliateUser.ts#L75), [register/route.ts:32](src/app/api/affiliate/auth/register/route.ts#L32) | ❌ | ⚠️ Falls back to a hardcoded domain |
| `NEXT_PUBLIC_APP_NAME` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_APP_DESCRIPTION` | **Read by nothing** | ❌ | dead |
| `MONGODB_URI` | [mongodb.ts:3](src/lib/mongodb.ts#L3) | ✅ throws if empty — the **only** validated variable | ❌ no default (correct) |
| `JWT_SECRET` | [adminAuth.ts:49,73](src/lib/adminAuth.ts#L49), [affiliateAuth.ts:5](src/lib/affiliateAuth.ts#L5) | ❌ | 🔴 **Falls back to a hardcoded secret published in this repo** |
| `JWT_EXPIRES_IN` | **Read by nothing** — TTLs are hardcoded (`'7d'`, `60*60*24*7`) | ❌ | dead |
| `BCRYPT_SALT_ROUNDS` | **Read by nothing** — hardcoded 12 and 10 | ❌ | dead |
| `ADMIN_EMAIL` | [admin/login/route.ts:10](src/app/api/admin/login/route.ts#L10) | ⚠️ presence-checked at request time, not startup | ❌ |
| `ADMIN_PASSWORD` | [admin/login/route.ts:11](src/app/api/admin/login/route.ts#L11) | ⚠️ same | 🔴 stored and compared in plaintext |
| `NEXT_PUBLIC_TELEGRAM_LINK` | **Read by nothing** (links come from CMS `Settings`) | ❌ | dead |
| `NEXT_PUBLIC_TELEGRAM_USERNAME` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_ENABLE_FACEBOOK_PIXEL` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_CLOUDINARY_FOLDER` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_DEFAULT_CURRENCY` | **Read by nothing** (default lives in `CurrencySettings`) | ❌ | dead |
| `RATE_LIMIT_MAX` | **Read by nothing** — limits hardcoded | ❌ | dead |
| `ENABLE_SECURITY_HEADERS` | **Read by nothing** — headers unconditional | ❌ | dead |
| `NEXT_PUBLIC_ENABLE_ANALYTICS` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_ENABLE_COUNTDOWN` | **Read by nothing** | ❌ | dead |
| `NEXT_PUBLIC_ENABLE_REVIEWS` | **Read by nothing** | ❌ | dead |

**Additionally referenced in code but ABSENT from `.env`:**

| Variable | Used at | Effect of absence |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | [layout.tsx:23](src/app/layout.tsx#L23), [page.tsx:111,113](src/app/page.tsx#L111), [robots.ts:4](src/app/robots.ts#L4), [sitemap.ts:6](src/app/sitemap.ts#L6) | Silently falls back to a hardcoded domain — **`sitemap.xml` and `robots.txt` will advertise the wrong host** |
| `NEXT_PUBLIC_GA_ID` | [RootProviders.tsx:24](src/providers/RootProviders.tsx#L24) | GA renders with an empty id |
| `NEXT_PUBLIC_API_URL` | [services/api.ts:4](src/services/api.ts#L4) | Dead code — falls back to `localhost:5000` |

**Summary: of 21 declared variables, 14 are read by nothing, 2 have hardcoded secret
fallbacks, and 3 variables the code actually needs are not declared at all.** Exactly one
(`MONGODB_URI`) is validated. There is no startup validation step; a misconfigured deployment
fails at request time, per-route, with a generic 500 — or worse, silently succeeds using a
published fallback secret.

### 14.5 Missing files

| File | Status | Consequence |
|---|---|---|
| `.env.example` | ❌ **Missing** | No one can configure this project without reading every `process.env` reference. The README's list is wrong (§4) |
| `.dockerignore` | ❌ Missing | Only matters once Docker exists — but see §14.2 |
| `.gitignore` | ✅ Present, 100+ lines, well-organized. Correctly ignores `.env*`, `*.pem`, `.vercel/` | Good — but see §17: **there is no git repository for it to apply to** |
| `Dockerfile` / `docker-compose.yml` | ❌ Missing | |
| CI config | ❌ Missing | |
| `middleware.ts` | ❌ Missing | The root cause of §8's auth sprawl |
| `LICENSE` | ❌ Missing | `package.json` declares `"private": true`, so no license is strictly required, but the field is also absent |
| `CONTRIBUTING.md` / `SECURITY.md` | ❌ Missing | |

---

## 15. Dependencies

### 15.1 Counts

| Metric | Value |
|---|---|
| Direct `dependencies` | **24** |
| Direct `devDependencies` | **13** |
| **Total direct** | **37** |
| Total resolved packages (lockfile `resolution:` entries) | **774** |
| **Transitive ratio** | **~21×** |
| Lockfile version | `9.0` (pnpm 11.17.0) |

### 15.2 Outdated majors and notable lags

From `pnpm outdated`:

| Package | Installed | Latest | Gap |
|---|---|---|---|
| `next` | 16.2.6 | **16.2.12** | 6 patches — includes ≥4 security fixes |
| `eslint-config-next` | 16.2.6 | 16.2.12 | must move with `next` |
| `react` / `react-dom` | 19.2.4 | 19.2.8 | 4 patches |
| `mongoose` | 9.6.2 | **9.8.0** | below the `9.7.2` prototype-pollution patch line |
| `@types/node` | 20.19.40 | **26.1.1** | **6 majors** |
| `eslint` | 9.39.4 | **10.8.0** | **1 major** |
| `@types/bcryptjs` | 2.4.6 | 3.0.0 (**deprecated**) | should be removed entirely |
| `axios` | 1.16.0 | 1.18.1 | 11 open advisories — and the package is unused |
| `@google/genai` | 2.0.1 | 2.13.0 | 13 minors — and the package is unused |
| `lucide-react` | 1.14.0 | 1.27.0 | 13 minors |
| `framer-motion` / `motion` | 12.38.0 | 12.42.2 | |
| `@tanstack/react-query` | 5.100.9 | 5.101.4 | |
| `tailwindcss` / `@tailwindcss/postcss` | 4.3.0 | 4.3.3 | |
| `zustand` | 5.0.13 | 5.0.14 | |

### 15.3 Unused packages — verified by import count

`grep -rl "from ['\"]<pkg>" src | wc -l`:

| Package | Files importing | Verdict |
|---|---|---|
| **`zod`** | **0** | 🔴 Installed for validation; **validation was never written**. This is the single most telling dependency in the manifest |
| **`next-pwa`** | **0** | 🔴 Unmaintained since 2022. Drags in `workbox-*@6`, `babel-loader@8`, `@babel/core`, `serialize-javascript`, `js-yaml` — a large share of the 41 advisories. **Remove** |
| **`@google/genai`** | **0** | 🔴 A Gemini SDK in a landing page. Pulls `protobufjs` (3 advisories) and `ws` (2 advisories). Also allowlisted for postinstall scripts in `pnpm-workspace.yaml`. **Remove** |
| **`lodash`** + `@types/lodash` | **0** | 🔴 Remove |
| **`motion`** | **0** | 🔴 Duplicate of `framer-motion` (§15.4) |
| **`axios`** | 5 — but **all 5 are the dead `services/` tree** | 🔴 Effectively unused. 11 advisories. Native `fetch` is used everywhere real. **Remove with `services/`** |
| `@types/bcryptjs` | n/a | 🔴 Redundant — `bcryptjs@3` ships types; successor is deprecated |
| `babel-plugin-react-compiler` | n/a | 🟠 Installed, feature not enabled in `next.config.ts` |
| `@types/json-schema` | 0 | 🟠 No direct use found |
| `jsonwebtoken` + `@types/jsonwebtoken` | 1 | ✅ Used (affiliate auth) |
| `bcryptjs` | 2 | ✅ Used |
| `@dnd-kit/*` (3 packages) | 3 | ✅ Used (admin sortable lists) |
| `sonner` | 31 | ✅ Heavily used |
| `framer-motion` | 55 | ✅ Heavily used |
| `@tanstack/react-query` | 8 | ✅ Used |
| `zustand` | 2 | ✅ Used |
| `clsx` + `tailwind-merge` | 1 (`lib/utils.ts`) | ✅ Used, correctly |
| `lucide-react` | many | ✅ Used |

**Removing `next-pwa`, `@google/genai`, `axios`, `lodash`, `motion`, `zod`(*), and
`@types/*` for the removed packages would eliminate a large fraction of the 774-package tree and
a large fraction of the 41 advisories, with zero behavioural change.**
(*) — `zod` should be **kept and actually used**, not removed. It is listed here only to show
that validation was planned and abandoned.

### 15.4 Duplicated functionality across packages

| Overlap | Packages | Note |
|---|---|---|
| Animation | **`framer-motion@12.38.0` AND `motion@12.38.0`** | `motion` is the renamed successor of `framer-motion` — **the same library, both installed at the same version**. `motion` has 0 imports. Pure duplication |
| HTTP client | `axios` + native `fetch` | `fetch` is used in all live code; `axios` only in dead code |
| Password hashing | `bcryptjs` (used) + `@types/bcryptjs` (redundant) | |
| Token signing | `jsonwebtoken` (affiliate) + **hand-rolled Web Crypto HMAC** (admin, [adminAuth.ts:30-46](src/lib/adminAuth.ts#L30-L46)) | Two token implementations for the same job. The hand-rolled one exists presumably for Edge compatibility — but there is no middleware, so no Edge runtime is in play. **Consolidate on `jose` or `jsonwebtoken`** |
| Bundling | Turbopack (Next 16 default) + webpack (via unused `next-pwa`) | |

### 15.5 Unmaintained / deprecated

- **`next-pwa@5.6.0`** — last release 2022. Unmaintained. Not imported. 🔴
- **`@types/bcryptjs`** — successor version 3.0.0 marked **deprecated** by `pnpm outdated`. 🔴
- `workbox-*@6`, `babel-loader@8`, `clean-webpack-plugin` — all transitive through `next-pwa`,
  all generations behind current.

### 15.6 Licenses

`UNKNOWN — no license scan was run and no license policy exists in the repo.` The direct
dependency set (Next, React, Mongoose, Tailwind, Zustand, TanStack Query, Framer Motion, lucide,
sonner, dnd-kit, bcryptjs, jsonwebtoken, zod, axios, lodash) is conventionally MIT/Apache-2.0
and unlikely to pose a problem, but **this has not been verified across 774 transitive
packages.** `package.json` itself declares no `license` field. Recommend running
`pnpm licenses list` before shipping.

---

## 16. Key Code Excerpts

### 16.1 Main entry point — `src/app/layout.tsx`

The root layout performs database I/O and conditional seeding on every render.

```tsx
// src/app/layout.tsx:54-93 (trimmed)
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";
import { seedDatabase } from "@/lib/seedDatabase";

async function getGlobalSettings() {
  await connectDB();

  // Auto-seed if empty
  const settingsCount = await Settings.countDocuments();
  if (settingsCount === 0) {
    await seedDatabase();                       // ← WRITE on a GET render, no lock
  }

  const settings = await Settings.findOne().lean();
  return JSON.parse(JSON.stringify(settings));  // ← full serialize round-trip
}

import { CommandPalette } from "@/components/CommandPalette";   // ← imported, never used

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getGlobalSettings();
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${inter.className} bg-bg-dark text-text-primary antialiased`}>
        <RootProviders settings={settings}>
          <Header data={settings} />
          <main className="pb-16 lg:pb-0">{children}</main>
          <Footer data={settings} />
        </RootProviders>
      </body>
    </html>
  );
}
```

### 16.2 App configuration and "middleware chain"

`next.config.ts` (27 lines, quoted in full in §9.7) is the **entire** cross-cutting
configuration: three image `remotePatterns` and five response headers. There is no
`middleware.ts`, no CSP, and no HSTS — so that file is the complete list of things applied
to every request.

The closest thing to a middleware chain is this factory, which backs 9 CMS endpoints and is the
only place auth is applied consistently:

```ts
// src/lib/collection-helpers.ts:6-38 (trimmed)
export function createCollectionItemRoute(Model: any) {          // ← `any`
  return {
    async GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
      const { id } = await params;
      await connectDB();
      const item = await Model.findById(id);                     // ← NO auth on GET
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      return NextResponse.json(item);                            // ← raw doc, no field allowlist
    },

    async PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
      const { valid } = await verifyAdmin();
      if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      const { id } = await params;
      await connectDB();
      const data = await req.json().catch(() => null);           // ← NO validation
      if (!data) return NextResponse.json({ error: 'Invalid or missing data' }, { status: 400 });
      const item = await Model.findByIdAndUpdate(id, data, { new: true });  // ← MASS ASSIGNMENT
      ...
    },
  };
}
```

### 16.3 A representative route, end-to-end — `POST /api/orders`

Browser → server, showing where trust is misplaced.

```tsx
// STEP 1 — src/app/checkout/page.tsx:110-158 (trimmed)
// Price is computed IN THE BROWSER:
const originalPrice     = plan.priceTk;
const couponDiscountPct = couponValid?.discountPercent || 0;
const discountBDT       = Math.round(originalPrice * couponDiscountPct / 100);
const finalPriceBDT     = originalPrice - discountBDT;

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formData.name || !formData.telegram || !formData.transactionId) {
    toast.error('Please fill in all required fields'); return;    // ← the only validation
  }
  const payload: any = {
    productName: product.titleEn,
    plan:        plan.nameEn,
    amount:      couponValid ? finalPriceBDT : plan.priceTk,      // ← CLIENT-DECIDED PRICE
    originalAmount: plan.priceTk,
    customerName: formData.name,
    transactionId: formData.transactionId,
    couponCode: formData.couponCode || '',
    affiliateCode: affiliateRef || '',
    /* …plus telegramUsername, paymentNumber, screenshotUrl, status, source */
  };
  const res = await fetch('/api/orders', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  ...
};
```

```ts
// STEP 2 — src/app/api/orders/route.ts:140-162 (complete handler)
export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'anonymous';   // ← spoofable
    if (!rateLimit(ip, 5)) {
      return NextResponse.json({ error: 'Too many order attempts...' }, { status: 429 });
    }

    await connectDB();
    const data = await req.json().catch(() => null);
    if (!data) return NextResponse.json({ error: 'Invalid or missing data' }, { status: 400 });

    const order = await Order.create(data);        // ← WHOLE CLIENT BODY, NO VALIDATION,
                                                   //   NO PRICE RECOMPUTATION
    if (data.couponCode || data.affiliateCode) {
      await processProductReferral(data, order._id.toString());   // ← no transaction
    }

    return NextResponse.json(order);
  } catch (error: any) {
    console.error('POST /api/orders Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });  // ← leaks internals
  }
}
```

**Every defense fails at once:** rate limit is spoofable, there is no auth (correct — it's a
public checkout), there is no validation, the price is taken from the client, the whole body is
mass-assigned into the model, referral processing has no transaction, and the error path leaks
the raw Mongoose message.

### 16.4 Core data model definitions

```ts
// src/models/VIPMembershipUser.ts:38-60 (trimmed) — the credential generator + key fields
function generateAccessCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));  // ← NOT a CSPRNG
  }
  return code;                                                        //   and this IS the password
}

const VIPMembershipUserSchema = new Schema<IVIPMembershipUser>({
  userName:          { type: String, required: true },
  telegramUsername:  { type: String, default: '' },        // ← also accepted as a login credential
  accessCode:        { type: String, default: generateAccessCode, unique: true, index: true },
  selectedVIPPlanId: { type: Schema.Types.ObjectId, ref: 'VIPPlan', required: true, index: true },
  ...
  status:  { type: String, enum: ['active','pending','overdue','banned','completed'], default: 'pending' },
  banned:  { type: Boolean, default: false },              // ← queried constantly, NOT indexed
}, { timestamps: true });
```

```ts
// src/models/AffiliateWallet.ts:12-19 — one of TWO places balances live
const AffiliateWalletSchema = new Schema<IAffiliateWallet>({
  affiliateId:      { type: Schema.Types.ObjectId, ref: 'AffiliateUser', required: true, unique: true, index: true },
  availableBalance: { type: Number, default: 0 },
  pendingBalance:   { type: Number, default: 0 },
  withdrawnBalance: { type: Number, default: 0 },
  lifetimeEarnings: { type: Number, default: 0 },   // ← code elsewhere reads `totalEarned`, which
  lastUpdated:      { type: Date,   default: Date.now },  //  does not exist on this schema
}, { timestamps: true });

// src/models/AffiliateUser.ts:52-55 — THE OTHER place the SAME balances live
  totalCommission:  { type: Number, default: 0 },
  availableBalance: { type: Number, default: 0 },   // ← duplicated, updated non-atomically
  pendingBalance:   { type: Number, default: 0 },
  withdrawnBalance: { type: Number, default: 0 },
  lifetimeEarnings: { type: Number, default: 0 },
```

### 16.5 The auth "middleware"

There is no middleware. This function, called manually at the top of each handler, is the whole
admin authorization system:

```ts
// src/lib/adminAuth.ts:58-107 (trimmed)
export async function verifyAdminAuthToken(token: string): Promise<{ valid: boolean; email: string | null }> {
  if (!token) return { valid: false, email: null };
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { valid: false, email: null };

    const [emailB64, expiryStr, sig] = parts;
    const email  = base64UrlDecodeToString(emailB64);
    const expiry = parseInt(expiryStr, 10);
    if (isNaN(expiry) || Math.floor(Date.now() / 1000) > expiry) {
      return { valid: false, email: null };
    }

    const secret = process.env.JWT_SECRET || 'change_this_super_secret_jwt_key';  // 🔴 L73
    const expectedSig = base64UrlEncode(await hmacSha256(secret, `${email}.${expiry}`));

    // Constant time comparison
    if (expectedSig.length !== sig.length) return { valid: false, email: null };
    let result = 0;
    for (let i = 0; i < expectedSig.length; i++) {
      result |= expectedSig.charCodeAt(i) ^ sig.charCodeAt(i);
    }
    return { valid: result === 0, email: result === 0 ? email : null };
  } catch (err) {
    console.error('Admin Auth Verification Error:', err);
    return { valid: false, email: null };
  }
}

// verifyAdmin() (L95-107) simply reads the `admin-auth` cookie and delegates to the above.
```

The constant-time comparison is correct. Everything around it — the published fallback secret,
the absence of revocation, the plaintext password comparison at the login route, and the fact
that this must be remembered at the top of **~120 separate handlers** (and was forgotten in
14 of them) — is not.

### 16.6 The single biggest liability in this codebase

**`src/app/api/vip/payments/[id]/route.ts` — 168 lines, unauthenticated, moves money.**

This one file combines every category of defect in this audit: no authentication, no
validation, mass assignment, no transaction, a swallowed catch, duplicated ledger logic, and
direct financial consequence. It is the highest-value target in the application.

```ts
// src/app/api/vip/payments/[id]/route.ts:110-167 (trimmed)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectDB();
    // 🔴 NO verifyAdmin(). NO auth of ANY kind. This handler is fully public.
    const body = await req.json();                                    // 🔴 no validation
    const isApproved = body.status === 'approved' || body.verified;   // 🔴 attacker-controlled
    const updateData: any = { ...body };
    if (isApproved) updateData.verified = true;

    const payment = await VIPMembershipPayment.findByIdAndUpdate(
      id,
      { $set: { ...updateData, verifiedAt: isApproved ? new Date() : null } },  // 🔴 mass assignment
      { new: true }                                                   // 🔴 no runValidators
    );
    if (!payment) return NextResponse.json({ error: 'Payment not found' }, { status: 404 });

    if (isApproved) {
      const member = await VIPMembershipUser.findById(payment.membershipUserId);
      if (member) {
        ... // recompute totalPaid / remainingAmount / progress, then:
        await VIPMembershipUser.findByIdAndUpdate(payment.membershipUserId, {
          $set: { totalPaidBDT: newPaidBDT, remainingAmountBDT: newRemainingBDT,
                  status: newRemainingBDT <= 0 ? 'completed' : 'active', ... },
        });                                                     // 🔴 no transaction with the above
        await processCommissionForVIPPayment(payment, member);  // 🔴 credits affiliate wallets
      }
    }
    return NextResponse.json(payment);
  } catch {
    return NextResponse.json({ error: 'Failed to update payment' }, { status: 500 });  // 🔴 no log
  }
}

// ...and the commission engine it calls (L11-108) swallows every error:
//   } catch (err) { console.error('Commission processing error:', err); }
// 90 lines mutating AffiliateWallet, AffiliateUser, AffiliateTransaction and
// AffiliateNotification across 5 collections, with no transaction and no propagation.
```

**Full exploit chain, no authentication required at any step:**

1. `GET /api/vip/members` → every member's `_id`, `accessCode`, and `phoneNumber`.
2. `POST /api/affiliate/auth/register` → create an affiliate; note the auto-generated coupon.
3. `POST /api/vip/checkout` with that coupon → creates a member and a pending payment, and
   registers an `AffiliateReferral` with a pending commission.
4. `PATCH /api/vip/payments/{paymentId}` `{"status":"approved"}` → **this file** marks the
   payment verified, zeroes the member's remaining balance, and moves the commission into the
   affiliate's `availableBalance`.
5. `POST /api/affiliate/withdrawals` (authenticated as the attacker's own affiliate) → request
   a real cash payout.

Steps 1, 3, and 4 require no credentials whatsoever.

---

## 17. Git & Project State

**This directory is not a git repository.**

```
$ git status
fatal: not a git repository (or any of the parent directories): .git
```

| Item | Value |
|---|---|
| Current branch | **N/A — no repository** |
| Commit count | **N/A — no repository** |
| Contributor count | **N/A — no repository** |
| Last commit date | **N/A — no repository** |
| Uncommitted files | **Everything.** All 190 source files + configs exist only as working-tree files |
| Untracked files | **All of them** |
| Large files in history | **N/A — no history to scan** |
| Secrets in history | **UNKNOWN — no history to scan.** Note that `.env` currently exists in the working tree with `MONGODB_URI`, `JWT_SECRET`, and `ADMIN_PASSWORD`. `.gitignore:33` would exclude it *if* a repository were initialized now — **initialize git before doing anything else, and verify `.env` is excluded in the very first commit** |
| Branch hygiene | **N/A** |

The `.gitignore` is present, thorough (100+ lines, well-sectioned), and correctly covers
`.env*`, `*.pem`, `.vercel/`, `node_modules/`, and build output. It has simply never been used.

**Consequences, stated plainly:**

- There is **no rollback capability**. A bad deploy cannot be reverted to a known-good state.
- There is **no code review possible** — no diffs, no PRs, no blame.
- There is **no audit trail** of who changed what, or when.
- A single `rm -rf` or a bad editor save destroys work irrecoverably.
- CI/CD cannot be introduced at all until this is fixed.

**This is the first thing to fix — before any of the security work.** `git init`, verify
`git status --ignored` shows `.env` as ignored, then commit. Every remediation below depends on
having a baseline to diff against.

Other project-state observations:

- `metadata.json` and `project_data_package.md` are artifacts of a previous, pre-database
  architecture (the latter explicitly describes migrating "from `localStorage` to a permanent
  database"). Both are stale.
- `pnpm-lock.yaml` is present and current (`pnpm install` reports *"Lockfile is up to date"*),
  so dependency state is at least reproducible.

---

## 18. Gap List for Production Readiness

Effort estimates assume one experienced full-stack engineer. **S** ≤ 1 day, **M** = 2–5 days,
**L** = 1–2 weeks, **XL** > 2 weeks.

| Area | Current State | Required for Production | Severity | Est. Effort |
|---|---|---|---|---|
| **Version control** | Not a git repository at all (§17) | `git init`, verify `.env` ignored, commit baseline, add a remote, adopt branch + PR flow | **Critical** | S |
| **Build** | `pnpm build` fails on `/_global-error`; reproduces on a minimal app with this dep tree (§4) | A green build. Start by upgrading `next` 16.2.6 → 16.2.12 and `react` → 19.2.8 (hypothesis, unverified) | **Critical** | S–M |
| **Security: auth gaps** | 14 handlers with zero auth, incl. 12 across `/api/vip/*` and `/api/seed` (§8.4) | Every non-public handler behind an enforced check; delete or gate `/api/seed` | **Critical** | M |
| **Security: credential disclosure** | `GET /api/vip/members` and `/api/vip/payments` return every member's `accessCode` unauthenticated (§9.9) | Auth on both; field allowlist on every response; `accessCode` never serialized | **Critical** | S |
| **Security: NoSQL injection** | `POST /api/vip/auth/login` authenticates on `{"credential":{"$ne":null}}` (§9.1) | Type-guard every query input; validate all bodies with zod | **Critical** | S |
| **Security: VIP session model** | `Math.random()` credential, stored in `localStorage`, sent as a custom header, no expiry, username accepted as password (§8.3) | Replace with a real password (bcrypt) + httpOnly signed session cookie, CSPRNG codes, server-side session store, expiry + rotation | **Critical** | L |
| **Security: secrets** | Admin password hardcoded in source, in the README, and in the seed; two published JWT fallback secrets (§9.5) | Purge all hardcoded secrets; fail fast at startup when `JWT_SECRET`/`ADMIN_PASSWORD` are unset; rotate everything; bcrypt the admin password; move to a secrets manager | **Critical** | S–M |
| **Security: authorization** | `/admin/dashboard` has no guard; no `middleware.ts`; no roles (§8.4) | `middleware.ts` enforcing auth on `/admin/*`, `/dashboard/*`, `/affiliate/*`; server-side gate on the dashboard; a real role model | **Critical** | M |
| **Data integrity: money** | No transactions anywhere; TOCTOU race on withdrawals; balances duplicated across two collections; ledger `balanceBefore/After` computed after mutation (§9.11) | One source of truth for balances; `withTransaction` around every multi-document money op; atomic `findOneAndUpdate` with a `$gte` guard on withdrawals; a correct append-only ledger | **Critical** | L |
| **Data integrity: pricing** | `POST /api/orders` and `/api/product-orders` trust the client-supplied price (§9.11A) | Server-side price derivation for every order type (the VIP checkout already does this — copy it) | **Critical** | M |
| **Input validation** | Zero. `zod` installed, zero imports (§7.5) | A zod schema for every request body and query; a shared `validate()` wrapper; field allowlists replacing `$set: body` | **Critical** | L |
| **Dependencies** | 41 advisories (19 high); `mongoose` below its prototype-pollution patch; 6 unused packages incl. unmaintained `next-pwa` (§15) | Remove `next-pwa`, `@google/genai`, `axios`, `lodash`, `motion`, `@types/bcryptjs`; upgrade `next`, `react`, `mongoose`; get `pnpm audit` to zero high | **Critical** | M |
| **Testing** | Zero tests, zero framework, 0% coverage (§13) | Vitest + Testing Library + Playwright; ≥80% on the money paths listed in §13; contract tests for every API route | **High** | XL |
| **CI/CD** | None. No pipeline, no deploy definition, no rollback (§14.3) | Pipeline running typecheck + lint + test + build + `pnpm audit` on every PR; documented deploy; verified rollback | **High** | M |
| **Rate limiting** | One endpoint; in-memory unbounded `Map`; spoofable IP key; useless on serverless (§9.7) | Distributed limiter (Upstash/Redis); applied to all auth, checkout, and coupon endpoints; trusted client-IP derivation | **High** | M |
| **Observability** | `console.*` only; no metrics, tracing, alerting, or health check (§11.3) | Structured logging with request IDs and PII redaction; Sentry; `/api/health` with a DB ping; alerts on error rate and payment failures | **High** | M |
| **Error handling** | Three incompatible conventions; ~19 handlers leak `error.message`; commission engine swallows all errors (§11.1) | One error envelope; a single error-handling wrapper; never leak internals; never swallow in a money path | **High** | M |
| **DB indexes** | Missing on every filtered/sorted column outside the affiliate models (§6.6, §10.4) | Add the 7 index groups in §6.6; verify with `explain()` | **High** | S |
| **Pagination** | None. 10+ admin endpoints return entire collections (§6.6) | Cursor pagination on every list endpoint; hard `limit` caps | **High** | M |
| **Connection pooling** | No pool size, no timeouts, poisoned promise cache on first failure (§6.1) | Configure `maxPoolSize` and all three timeouts; reset `cached.promise` on rejection | **High** | S |
| **Render-path DB writes** | Homepage runs an unbounded write loop and a seed check on every request (§10.1) | Move expiry to a scheduled `updateMany`; move seeding to an explicit, idempotent, locked CLI step | **High** | S–M |
| **Backups** | Manual endpoint covering 4 of 24 collections; restore does `deleteMany` + unvalidated `insertMany` (§11.4) | Automated, scheduled, offsite, all collections, PITR, **tested restores**; validate restore payloads | **High** | M |
| **Migrations** | No tooling, no strategy, no schema version (§6.6) | `migrate-mongo` or equivalent; versioned, reversible migrations in CI | **High** | M |
| **Type safety** | 516 `any`; 555 lint errors; `tsc` passes only because types were opted out of (§12.4) | `no-explicit-any` as an error and driven to zero; typed request/response contracts; lint green in CI | **Medium** | L |
| **CSP / HSTS** | Neither header present (§9.7) | Add CSP (no `unsafe-inline`; nonce the JSON-LD) and HSTS with preload | **Medium** | S |
| **CSRF** | No protection; `SameSite=lax` only (§9.3) | Double-submit or origin-check on every state-changing request | **Medium** | S–M |
| **Frontend performance** | 0 `next/image`, 9 raw `<img>`, no code splitting, 5,655-line admin bundle, 24 set-state-in-effect (§10.6) | `next/image` throughout; `next/dynamic` for admin tabs; fix the effect violations; measure with a bundle analyzer | **Medium** | M |
| **Missing assets** | `og-image.png`, `apple-touch-icon.png`, `logo.png`, `icon-192/512.png` all 404 (§10.6) | Produce and commit them | **Medium** | S |
| **Config validation** | 1 of 21 env vars validated; 14 read by nothing; 3 needed vars undeclared; 2 have published fallbacks (§14.4) | zod-validated env module loaded at startup; delete dead vars; add the missing ones; write `.env.example` | **Medium** | S |
| **Dead code** | `services/` tree, `AdminAccess.tsx`, `FlashSaleBar.tsx`, `Admin` model, `withRateLimit`, `setAuthCookie`, `metadata.json`, `project_data_package.md` (§3) | Delete. `AdminAccess.tsx` first — it holds a plaintext key | **Medium** | S |
| **Code duplication** | Affiliate attribution triplicated; commission crediting quadruplicated (§12.5) | One `AffiliateLedger` service; one attribution function | **Medium** | L |
| **Documentation** | README is wrong about auth, env vars, and credentials; no API docs, no runbook, no ADRs (§4) | Accurate README; OpenAPI spec; incident runbook; architecture notes | **Medium** | M |
| **Scalability** | No caching, no CDN strategy, no ISR, 8+ DB queries per homepage view, `usdtRate` in client `localStorage` (§10) | ISR/`unstable_cache` for CMS reads; Redis; move currency config server-side; load-test to a declared target | **Medium** | L |
| **Compliance** | Privacy/terms/refund pages exist; the *system* stores phone numbers, Telegram handles, payment account numbers, and IPs with no retention policy, no deletion path, no consent record, no encryption at rest (§6.4) | Determine applicable regime (Bangladesh DPA and/or GDPR if EU traffic); data map, retention, deletion, DSAR handling, encryption at rest; audit-log all admin access to PII | **Medium** | L |
| **Licenses** | No scan, no policy, no `license` field (§15.6) | `pnpm licenses list` in CI with an allowlist | **Low** | S |

---

## 19. Open Questions

These cannot be answered from the code and require a human decision before hardening begins.

### Scale, budget, infrastructure

1. **Expected traffic and data volume?** Nothing in the code is sized for anything. The
   difference between "200 members" and "200,000" changes whether the missing pagination (§6.6)
   is a papercut or an outage.
2. **What is the deploy target?** `.gitignore` hints at Vercel, but nothing declares it. This
   determines whether the in-memory rate limiter (§9.7) is merely weak or completely inert, and
   whether MongoDB connection pooling (§6.1) needs a serverless-specific strategy.
3. **Which MongoDB tier, and what are the current DB user's privileges and network allowlist?**
   (§9.10 — could not be determined from the repo.)
4. **Is there a budget for Redis, an APM (Sentry), and managed backups?** Several §18 items
   assume these.

### Security decisions

5. **Was `/api/seed` (§7.4) left public deliberately for a bootstrap flow, or is it an
   oversight?** It writes to the database with no auth.
6. **Was `/api/vip/*` intended to be admin-only?** The admin dashboard's VIP tabs call it, and
   `DELETE /api/vip/members` *is* guarded while GET/POST on the same file are not
   ([members/route.ts:6-44](src/app/api/vip/members/route.ts#L6-L44)) — which reads like an
   incomplete edit rather than a design choice. Confirm before adding checks.
7. **Is `telegramUsername` intended to be a valid login credential?** (§8.3) If VIP members
   genuinely have no password, the entire portal auth model must be redesigned, not patched.
8. **Have the credentials in `.env` ever been used in a live environment?** If so, `JWT_SECRET`,
   `ADMIN_PASSWORD`, and the MongoDB credentials must all be rotated — and every issued
   `admin-auth` and `affiliate-auth` token invalidated.
9. **Is there more than one administrator?** The current model is a single shared env-var
   account with no audit trail (§8.1). Multi-admin requires a real user table (the `Admin` model
   exists but is unused) and per-actor logging.

### Business rules that look ambiguous or wrong

10. **`AffiliateReferral.orderId` holds an `Order._id` in one flow and a `membershipId` string
    in the other** ([orders:154](src/app/api/orders/route.ts#L154) vs
    [vip/checkout:216](src/app/api/vip/checkout/route.ts#L216)). Intentional, or a bug that has
    already corrupted referral data?
11. **Should coupon `expireDate` and `usageLimit` be enforced for commission attribution?**
    Currently only the VIP *pricing* path checks them (§12.5); the attribution paths do not, so
    an expired coupon still earns commission.
12. **Commission on installments:** [vip/payments/[id]/route.ts:38](src/app/api/vip/payments/[id]/route.ts#L38)
    pays the affiliate a percentage of **every** monthly installment, indefinitely. Is that the
    intended commercial model, or should commission be one-time on the first payment?
13. **`withdrawnBalance` is incremented when a withdrawal is *requested*, not paid**
    ([withdrawals:123](src/app/api/affiliate/withdrawals/route.ts#L123)). Deliberate reservation
    semantics, or an accounting bug?
14. **Which balance is authoritative — `AffiliateUser.*Balance` or `AffiliateWallet.*Balance`?**
    (§9.11D) They are updated separately and already disagree in at least one read path. Also:
    `wallet.totalEarned` is read at [withdrawals:40](src/app/api/affiliate/withdrawals/route.ts#L40)
    but does not exist on the schema — what should it return?
15. **`usdtRate` is hardcoded as 125 in two places** ([CurrencySettings.ts:10](src/models/CurrencySettings.ts#L10),
    [submit-payment:32](src/app/api/vip/user/submit-payment/route.ts#L32)) and admin edits to it
    persist only to the editing admin's `localStorage`
    ([CurrencyTab.tsx:18](src/app/admin/dashboard/tabs/CurrencyTab.tsx#L18)). Should the rate be
    live, server-managed, or fixed?
16. **Self-referral prevention is name/handle string matching**
    ([orders:49-50](src/app/api/orders/route.ts#L49-L50)). What is the actual fraud policy —
    same IP? Same payment number? Manual review?
17. **`completedPaymentsCount` and `dashboardEnabled` are declared on `VIPMembershipUser` and
    never read or never written** (§6.3). Abandoned features, or unimplemented ones?

### Intentional-vs-accidental design

18. **Is `next-pwa` a planned feature?** It is installed, has a `manifest.ts`, and is wired
    into nothing (§14.1). Complete it or remove it.
19. **Why is `@google/genai` a dependency?** Zero imports. Was an AI feature planned?
20. **`zod` is installed with zero usage.** Was validation started and reverted, or never begun?
    This determines how much of §18's validation work is new versus recoverable.
21. **`src/services/*` is a complete, unused data-access layer pointing at
    `http://localhost:5000/api`** (§3). Vestige of a separate Express backend? Is that backend
    coming back, or is this safe to delete?
22. **`AuthProvider.tsx:5` says admin auth is "handled with a secure cookie and middleware" —
    but no middleware exists.** Was it deleted, or never written?

### Compliance

23. **Which jurisdiction's data protection law applies?** The product targets Bangladesh
    (§1) but is served on the public internet. The system stores phone numbers, Telegram
    handles, payment account numbers, IP addresses, and payment screenshots with **no retention
    policy, no deletion mechanism, and no encryption at rest**.
24. **Are there PCI-adjacent obligations?** No card data is handled — payments are manual bKash/
    Nagad/Binance transfers — but bKash/Nagad account numbers and transaction references *are*
    stored in plaintext and exposed by public endpoints (§9.9).
25. **What is the required data retention period for financial records?** This determines
    whether the hard `deleteMany` operations in `/api/vip/members`,
    `/api/product-orders`, and `/api/admin/backup` are legally permissible at all.

---

*End of audit.*
