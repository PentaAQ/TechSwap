# TechSwap

> A specialized second-hand hardware marketplace tailored for software developers — fully interactive frontend prototype.

TechSwap is a developer-first marketplace SPA that lets devs buy and sell pre-owned hardware (laptops, GPUs, CPUs, RAM, SSDs) with verified diagnostic evidence, transparent lifecycle data, protected escrow, and a built-in community.

## Tech Stack

- **React 19** + **TypeScript** (strict)
- **Vite 8** (dev server + bundler)
- **Tailwind CSS v4** (CSS-first config via `@import "tailwindcss"`)
- **Lucide React** (icons)
- **pnpm** (package manager)

All data is mocked in `src/data/mockData.ts` — the app is 100% client-side and reactive via `useState`.

## Quickstart

```bash
pnpm install
pnpm dev
```

Open the printed local URL (default `http://localhost:5173/`).

### Other scripts

```bash
pnpm build      # type-check + production bundle to dist/
pnpm preview    # serve the production build locally
pnpm lint       # run ESLint
```

## Project Structure

```
src/
├── App.tsx                       SPA state machine + view router
├── main.tsx
├── index.css                     Tailwind v4 entrypoint + base styles
├── types/index.ts                All TS interfaces (Product, User, ...)
├── data/mockData.ts              Products, users, threads, requests, transactions, demand
├── utils/techTags.ts             Auto-tag logic + product filter
├── components/
│   ├── layout/Navbar.tsx
│   ├── ui/                       Badge, Button, Card, Modal, Input, BrandIcons
│   ├── marketplace/              ProductCard, FilterSidebar, ComparisonTray, ComparisonModal
│   └── product/                  TechSpecsBlock, DiagnosticViewer, HardwareTimeline, ReviewsSection
└── views/
    ├── MarketplaceView.tsx       Grid + progressive Hick's Law filters
    ├── ProductDetailView.tsx     Gestalt-grouped specs, evidence, timeline, escrow checkout
    ├── AuthView.tsx              Login / signup + GitHub & LinkedIn connect
    ├── ProfileView.tsx           Trust badges + advanced reputation
    ├── CreateListingView.tsx     4-step wizard with category-driven specs
    ├── MyListingsView.tsx        Edit / deactivate / delete dashboard
    ├── ForumView.tsx             Discussions + Hardware Requests bulletin board
    ├── DemandView.tsx            Trending demand bar chart
    └── TransactionView.tsx       Escrow pipeline stepper
```

## Modules implemented

| # | Module | Key views |
|---|--------|----------|
| 1 | Global layout & navigation | `Navbar` with global search, compare tray, view-switcher |
| 2 | Auth & profile | `AuthView`, `ProfileView` (trust badges, fulfillment / cancellation / trust score) |
| 3 | Mock data | `mockData.ts` — 12+ products with nested specs, diagnostics, lifecycle, reviews |
| 4 | Marketplace & filters | `MarketplaceView` + `FilterSidebar` with progressive disclosure |
| 5 | Product detail & comparator | `ProductDetailView` + `ComparisonModal` (superior values highlighted) |
| 6 | Listing wizard | `CreateListingView` (4 steps) + `MyListingsView` |
| 7 | Community & requests | `ForumView` — discussion threads + hardware-request board |
| 8 | Demand & tracking | `DemandView` (bar charts) + `TransactionView` (escrow pipeline) |

## Design principles applied

- **Progressive disclosure / Hick's Law** — the filter sidebar reveals technical sub-filters only after a category is chosen.
- **Gestalt proximity** — product detail separates *Performance Specs* and *Physical Condition* into distinct visual blocks.
- **Cognitive-load reduction** — every listing surfaces 2-4 automated technical tags (e.g. "Ideal for Docker", "LLM Inference Ready", "Fast Compilation") so buyers scan instead of reading.
- **Single accent strategy** — emerald for value/positive, cyan for technical/info, violet for community/auth, amber for escrow/caution.

## Notes

- This prototype uses **mock state** — no backend, no persistence. Reloading resets the data.
- Diagnostic screenshots are placeholder images; in production they would be uploaded by sellers.
- GitHub / LinkedIn brand icons are inline SVGs because Lucide removed brand icons from v1.x.
