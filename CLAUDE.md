# CLAUDE.md

This file guides Claude Code (and any other AI assistant) when working in this repository.

---

## 1. Project Summary

**Tindaventory** is a multi-tenant Inventory & Point-of-Sale (POS) system.

- **Mobile app:** React Native — camera barcode scanning, stock-in, POS/checkout.
- **Web app:** Next.js — dashboard, reporting, management. **This repo follows Clean Architecture (see Section 3).**
- **Database:** PostgreSQL — shared schema, `tenant_id` scoping + Row-Level Security (RLS).

Each signed-up business is a **tenant**. All tenant-scoped tables carry a `tenant_id`, and RLS enforces isolation at the DB level in addition to app-level checks.

### Roles (RBAC)

| Role | Inventory | Sales/POS | Notes |
|---|---|---|---|
| Manager | Full | Full | Manages users, reports, settings |
| Staff | Full | Full | No user/tenant management |
| Inventory Personnel | Full | None | Stock-in, product registration |
| Cashier | None | Full | Checkout / stock-out only |

RBAC must be enforced in the **Application layer** (use cases), not just hidden in the UI.

### Core Modules
- **Inventory (stock-in):** register products, barcode lookup, adjust stock, low-stock alerts (future).
- **POS (stock-out):** cart, optional customer selection (blank = anonymous), **split payments** (cash/wallet/card, any combination summing to 100%), auto stock decrement, receipt generation.

### Data Model (draft — source of truth, keep in sync with `entities`)
`tenants`, `users`, `products`, `stock_movements`, `customers`, `sales`, `sale_items`, `sale_payments`.
Full column definitions live in `/docs/tindaventory-spec.md` (import the original spec doc there) — don't duplicate them here; keep this file about *how to work in the repo*, not the schema itself.

### Open Questions (unresolved — ask before assuming)
- Auth strategy (NextAuth / Supabase Auth / custom JWT)
- Overlap of Inventory Personnel / Cashier permissions
- Refunds/returns and their effect on stock + split payments
- Reporting requirements
- Offline sync for mobile
- Shared REST/GraphQL API vs. separate backends for mobile + web

---

## 2. Tech Stack & Commands

| Layer | Tech |
|---|---|
| Web | Next.js (App Router), TypeScript |
| Mobile | React Native |
| DB | PostgreSQL + Drizzle ORM (recommended, matches reference architecture) |
| Multi-tenancy | Shared DB, `tenant_id` + RLS |
| DI | `ioctopus` (lightweight IoC container, no `reflect-metadata`, works on all runtimes incl. edge) |
| Package manager | pnpm |

```bash
pnpm install
pnpm dev              # start Next.js dev server
pnpm db:generate       # generate Drizzle migrations
pnpm db:migrate        # run migrations
pnpm test              # unit tests (Vitest recommended)
pnpm lint              # eslint, incl. boundaries plugin (see Section 5)
```

> Fill in real scripts once `package.json` is finalized — keep this table accurate, it's what Claude will run.

---

## 3. Architecture: Clean Architecture for Next.js

This project strictly follows **Clean Architecture** (Uncle Bob), adapted for Next.js per the reference implementation: https://github.com/nikolovlazar/nextjs-clean-architecture

**Why:** separates business logic (inventory rules, POS rules, RBAC, split-payment validation) from Next.js, from the DB, and from any specific framework — making the core testable and portable to the mobile app's backend needs too.

### 3.1 The Dependency Rule

> Layers may only depend on layers **below** them. Nothing below may know about anything above.

```
app/  (Frameworks & Drivers)
   ↓ uses Controllers, Models, Errors only
interface-adapters/  (Controllers, Presenters)
   ↓ orchestrates
application/  (Use Cases, Repository & Service interfaces)
   ↓ depends on
entities/  (Models, Enterprise business rules, Errors)

infrastructure/  (Repository & Service implementations)
   → implements interfaces defined in application/, injected via di/
```

### 3.2 Directory Layout

```
app/                          # Frameworks & Drivers — Next.js only
  (dashboard)/                # route groups
  api/                        # route handlers (thin — call controllers only)
  actions/                    # server actions (thin — call controllers only)

src/
  entities/
    models/                   # Product, Sale, SalePayment, StockMovement, Customer, User, Tenant
    errors/                   # e.g. InsufficientStockError, InvalidSplitPaymentError, UnauthorizedError

  application/
    use-cases/
      inventory/              # RegisterProduct, AdjustStock, ...
      pos/                    # CreateSale, ApplySplitPayment, ...
      users/                  # InviteUser, AssignRole, ...
    repositories/             # interfaces only, e.g. IProductRepository
    services/                 # interfaces only, e.g. IAuthService, IReceiptService

  interface-adapters/
    controllers/              # auth check + input validation + orchestrate use cases
    presenters/                # shape data for the UI, strip sensitive fields

  infrastructure/
    repositories/             # Drizzle-backed implementations of application/repositories
    services/                 # AuthService, EmailService, etc.

di/                           # ioctopus container: bind interfaces -> implementations

drizzle/                      # schema, migrations, client init

tests/unit/                   # mirrors src/ structure
```

### 3.3 Layer Rules (enforced, not optional)

- **`entities`** — plain TS models + custom errors only. No Next.js, no DB driver, no `fetch`. Enterprise rules live here (e.g., a `SalePayments` model enforces "sum of amounts === sale total" as an invariant of the model itself, not scattered validation).
- **`application`** — use cases = one operation each (`CreateSaleUseCase`, `AdjustStockUseCase`). Accept **pre-validated** input from controllers, perform **authorization** checks (role-based: is this user allowed to do this on this tenant?), call repository/service **interfaces** only. **Use cases never call other use cases** — if you need that, split into a new use case or push shared logic into `entities`.
- **`interface-adapters`** — controllers do auth + input validation, call one or more use cases, catch bubbled errors, use presenters to shape output before returning to `app/`. This is the only layer `app/` is allowed to import business logic from.
- **`infrastructure`** — Drizzle repository implementations (`DrizzleProductRepository implements IProductRepository`), external services (payment/receipt/email). Catches Drizzle/library errors and rethrows as `entities/errors`.
- **`app`** — Next.js route handlers, server actions, pages, components. Imports **only** controllers, models, and errors. Never imports use cases, repositories, or services directly.
- **`di`** — binds interfaces to implementations with `ioctopus`; resolved wherever controllers need concrete repositories/services.

### 3.4 Multi-Tenancy & RBAC in this Architecture

- `tenant_id` scoping is enforced at **two layers**: Postgres RLS (infrastructure-level safety net) and explicit `tenant_id` filters inside repository implementations (defense in depth).
- RBAC checks belong in **use cases** (e.g., `AdjustStockUseCase` rejects a `cashier` role before touching any repository), not just in controllers or UI. Controllers may do a coarse-grained check; use cases do the authoritative one.
- Split-payment validation (sum of `sale_payments.amount` === `sales.total_amount`) is an entity-level invariant — validate it in the `Sale`/`SalePayment` model construction, not ad hoc in a use case.

### 3.5 What NOT to do

- Don't import Drizzle, `fetch`, or any Next.js API inside `entities/` or `application/`.
- Don't put business logic in `app/actions` or `app/api` route handlers — they should be a few lines that call a controller.
- Don't let a use case call another use case — refactor instead.
- Don't return raw DB rows to the UI — always go through a presenter.
- Don't duplicate the schema definition between `entities/models` and `drizzle/schema` by hand — Drizzle schema is the persistence shape; entity models are the domain shape. They can differ (e.g., entity model omits internal DB-only fields).

---

## 4. Conventions

- **Language:** TypeScript everywhere, strict mode on.
- **Naming:** Use cases are verbs (`CreateSaleUseCase`), repositories are nouns prefixed `I` for interfaces (`IProductRepository`), implementations prefixed by tech (`DrizzleProductRepository`).
- **Errors:** always throw typed errors from `entities/errors`; never let a raw Drizzle/Postgres error escape `infrastructure/`.
- **IDs:** UUIDs everywhere, per the spec's data model.
- **Money:** store as `numeric` in Postgres; avoid floats in domain logic.
- **Testing:** unit tests target `application/use-cases` and `entities` primarily (pure logic, fast, no DB). Repository/infra tests can be integration-style against a test DB.

---

## 5. Enforcing the Architecture

Add `eslint-plugin-boundaries` (as in the reference repo) so that layer violations fail lint/CI, not just code review — e.g. `app/` cannot import from `application/` or `infrastructure/` directly. Configure boundaries once the layer folders above exist, and treat any boundary violation as a build-breaking error, not a warning.

---

## 6. When Implementing a New Feature (checklist for Claude)

1. Define/extend the **model** in `entities/models` (and its invariants).
2. Define the **use case** in `application/use-cases`, plus any new repository/service **interface** it needs in `application/repositories` or `application/services`.
3. Implement the interface in `infrastructure/` (Drizzle repository or service).
4. Bind it in `di/`.
5. Add/extend a **controller** in `interface-adapters/controllers` that does auth + validation + calls the use case, plus a **presenter** for the response shape.
6. Wire it up from `app/` (route handler, server action, or page) — thin glue only.
7. Write unit tests for the use case and model logic.

If a request would violate the dependency rule (e.g., "just query the DB directly in the page component"), flag it and propose the compliant alternative instead of silently doing it the quick-and-dirty way.

---

## 7. Visual Design System

The UI (marketing landing page in `app/_components/landing/` and the `app/dashboard/` app) follows one consistent, modern SaaS look — built with Tailwind CSS v4 (`app/globals.css`) and `lucide-react` icons. Match this system for any new page or component instead of inventing new colors/shapes.

**Aesthetic:** Clean, light, fintech/SaaS-style (Stripe/Linear-adjacent) but warmed up with amber instead of cool blue/violet, to read as approachable for small retail/sari-sari store owners rather than corporate. Generous whitespace, soft blurred color blobs instead of stock photography, fake browser/phone chrome mockups instead of real screenshots, and small hover/motion cues that suggest a "live, syncing" product without being flashy or busy.

### Color palette
- **Brand/primary accent — amber** (`amber-500/600/700`): primary CTAs, links on hover, active sidebar nav state, the "ventory" half of the "Tinda**ventory**" wordmark, low-stock warnings.
- **Neutral base — slate** (`slate-50`…`slate-900`): page backgrounds, borders (`border-slate-200` is the default divider, not heavy shadows), body/heading text, and dark UI chrome (browser-mockup frame, phone frame, dark nav buttons use `slate-900`).
- **Semantic accents** (dashboard stat cards, status badges): `emerald` = positive/success/synced, `rose` = negative/decline, `sky` = informational, `amber` = default/attention. These four are the only accent colors — don't introduce new ones (e.g. purple, teal) without reason.
- **Gradient:** `from-amber-500 to-orange-600` on `bg-clip-text`, used sparingly for one emphasized phrase in the hero headline — not a general-purpose gradient.
- **Background texture:** soft `amber-200/40` and `sky-100/50` blobs with `blur-3xl`, plus a faint `opacity-[0.03]` grid, behind hero content for depth without noise.
- Dark mode: `--background`/`--foreground` CSS variables flip under `prefers-color-scheme: dark` in `globals.css`, but components are not yet explicitly dark-mode styled beyond that token — treat the product as light-mode-first today.

### Typography
- **Geist Sans** for UI text, **Geist Mono** for numeric/code contexts — loaded via `next/font/google` in `app/layout.tsx` as CSS variables (`--font-geist-sans`, `--font-geist-mono`), wired through Tailwind's `@theme inline` in `globals.css`.
- Headings: `font-semibold`, tight tracking (`tracking-tight`), large scale on the landing hero (`text-5xl` up to `text-7xl` on `lg`).
- Body copy: `text-slate-600` at `text-base`/`text-lg`, generous `leading-8` line height.

### Shape & elevation
- Rounded corners everywhere — `rounded-lg`/`xl`/`2xl`/`full`. No sharp corners.
- Cards: white background, `border-slate-200`, subtle `shadow-sm` that deepens to `shadow-md` on hover (e.g. dashboard `StatCard`, pricing cards).
- Buttons: `rounded-xl` or `rounded-full`, with a colored shadow that matches the button color (`shadow-amber-600/25`) and a slight `hover:-translate-y-0.5` lift plus shadow intensification on hover — this hover pattern is the standard for all primary CTAs.

### Motion
- Two custom keyframes in `globals.css`: `animate-float` (gentle 6s vertical bob — used on floating mockup elements like the phone and toast) and `animate-fade-up` (opacity + translateY entrance, 0.8s — used on hero content, staggered per element with inline `[animation-delay:Xms]`).
- `Reveal` component (`app/_components/landing/reveal.tsx`) wraps landing sections for scroll-triggered fade/slide-in; use it for new landing sections instead of a bespoke observer.
- Landing page uses CSS scroll-snap (`snap-y snap-proximity` on `<html>` in `app/layout.tsx`, `snap-start` + `min-h-screen` per `<section>`) so each landing section (Hero, Benefits, Pricing, etc.) snaps to fill the viewport as the user scrolls.

### Iconography
- `lucide-react` exclusively, sized `h-4 w-4` / `h-5 w-5`, tinted to match surrounding context (`text-amber-600`, `text-slate-500`, etc.) rather than left default-colored.

---

## 8. References

- Clean Architecture reference implementation (Next.js): https://github.com/nikolovlazar/nextjs-clean-architecture
- Original Clean Architecture article (Uncle Bob): https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html