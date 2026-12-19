# Tripistry Goa — Static Next.js Implementation Plan

## Overview
Modernize and build **Tripistry** (`tripistry.in`) as a **purely static, frontend-only Next.js App Router** website centered on **Goa tourism and local experiences**. The site strictly follows [design.md](design.md) (v2.0) design tokens, brand identity (`#056CB9` primary, `#FAF9F5` secondary, `Inter` typography, `1280px` container), homepage section order, and rich interactive client-side flows—with **zero backend, database, API routes, or external auth/payment services**.

## Project Type
**WEB (Static Frontend)** — Next.js App Router (`output: 'export'`) + TypeScript + Pure Tailwind CSS v4 + Typed Local Datasets + Client-Side `localStorage` State

## Success Criteria
- **Zero Backend Architecture**: 100% static build (`next build` with `output: 'export'`, `images: { unoptimized: true }`). No database, no Prisma, no API routes, no Server Actions, no external auth/payment SDKs.
- **Design Fidelity**: Exact alignment with `design.md` color tokens (`#056CB9`, `#FAF9F5`, `#171717`, `#666666`, `#929292`, `#E8E7E2`, `#EAF4FB`, `#034F88`, `#23865A`, `#D64545`), typography scale, `4px–80px` spacing, `14–16px` card radii, `150–250ms` micro-animations with `prefers-reduced-motion`, and zero purple/violet accents.
- **Complete Goa Content & Sections**: All 11 homepage sections, full navigation hierarchy, and authentic Goa inventory (luxury villas, hotels, beaches/water sports, dining/nightlife, sightseeing tours/packages, bikes/cars/yachts, hidden gems/culture, Tripistry Store, hosts, blog, and legal/support pages).
- **Interactive Client Experience**: Working search, multi-facet filtering, wishlist/favorites, unified cart & booking estimator, simulated checkout confirmation, interactive host registration preview, and demo traveler account dashboard persisted in `localStorage`.
- **Responsive & Accessible**: Zero horizontal overflow across `320px–1440px+`, WCAG AA contrast, semantic HTML, keyboard-accessible menus/drawers, and passing lint/typecheck/build/UX audits.

## Tech Stack
| Layer | Choice | Rationale |
| --- | --- | --- |
| **Framework** | Next.js (App Router, Static Export) + TypeScript (Strict) | Fast static generation (`generateStaticParams` for `[slug]` pages), SEO Metadata API, zero runtime server dependency. |
| **Styling & UI** | Pure Tailwind CSS v4 (`@theme` tokens in `globals.css`) | Zero extra styling overrides or component library bloat; 100% faithful to `design.md` tokens. |
| **Icons & Motion** | Lucide React + Subtle CSS Transitions / Framer Motion (`150–250ms`) | Consistent icon stroke width and `prefers-reduced-motion` compliant micro-interactions. |
| **Data Layer** | Typed Static TypeScript Modules (`src/data/*`) | Rich, curated Goa listings (stays, experiences, rentals, store, hosts, blog) bundled at build time. |
| **Interactive State** | React Context + `localStorage` (`src/context/*`) | Client-side persistence for cart, favorites, demo bookings, demo account profile, and host application previews. |

## File Structure
```text
src/
├── app/
│   ├── globals.css                  # design.md CSS variables + Tailwind v4 @theme + reduced-motion rules
│   ├── layout.tsx                   # Inter font, Metadata, StoreProvider (Cart/Favorites/Bookings/DemoUser/Toast), Header, Footer
│   ├── page.tsx                     # 11-section Goa Homepage (exact design.md hierarchy)
│   ├── not-found.tsx                # Custom branded 404 page
│   ├── stays/                       # Luxury villas, boutique hotels, cottages (list + [slug] via generateStaticParams)
│   ├── experiences/                 # Beaches, water sports, nightlife/dining, tours, hidden gems (list + [slug])
│   ├── rentals/                     # Bikes, scooters, self-drive cars, cabs, private yachts (list + [slug])
│   ├── store/                       # Tripistry Store (Goan artisanal, wellness, souvenirs + [slug])
│   ├── blog/                        # Goa guides (Activities, Itinerary, Yacht, Stays + [slug])
│   ├── hosts/                       # Host directory, [slug] host profiles, /become-a-host registration preview
│   ├── cart/                        # Unified cart (bookings + store items) & /checkout client confirmation
│   ├── account/                     # Client-side demo account: saved favorites, bookings, profile, delete-account preview
│   ├── login/ & register/           # Static demo sign-in / sign-up UI (switches active local demo traveler state)
│   └── (legal)/                     # /about, /contact, /privacy-policy, /terms, /refund-policy, /disclaimer
├── components/
│   ├── ui/                          # Pure Tailwind primitives: Button, Input, Badge, Card, Skeleton, Toast, Modal, Drawer
│   ├── layout/                      # Header (Desktop dropdowns + Mobile drawer), Footer, Container
│   ├── home/                        # HeroSearch, CategoryStrip, Collections, VillaShowcase, ExperienceGrid, HowItWorks, MeetHosts, BlogPreview, DiscoveryCTA, HostCTA
│   ├── listings/                    # PropertyCard, ExperienceCard, RentalCard, StoreCard, FilterBar, Gallery, BookingWidget
│   └── forms/                       # SearchPanel, BookingEstimatorForm, HostOnboardingForm, DemoAuthForm, ContactForm
├── context/
│   └── TripistryProvider.tsx        # Cart, Favorites, Demo Bookings, Demo Profile, and Toast state (localStorage backed)
├── data/
│   ├── stays.ts                     # Anjuna, Vagator, Assagao, Candolim, Morjim, Palolem villas & hotels
│   ├── experiences.ts               # Water sports, Grand Island scuba, Dudhsagar, nightlife/dining, tours, hidden gems
│   ├── rentals.ts                   # Royal Enfields, scooters, Thars/SUVs, airport cabs, Mandovi/Chapora yachts
│   ├── store.ts                     # Goan feni/cashew hampers, artisanal ceramics, wellness, resort wear
│   ├── hosts.ts                     # Verified local Goa hosts & experience creators
│   ├── blog.ts                      # Goa itineraries, yacht guides, stay spotlights
│   └── navigation.ts                # Header dropdowns, footer columns, Goa office & helpline metadata
├── hooks/                           # useCart, useFavorites, useFilteredListings, useToast
├── lib/
│   └── utils.ts                     # Currency (INR) formatting, date-range nights calculation, class merging
└── types/
    └── index.ts                     # Strict TypeScript interfaces for all verticals
```

## Task Breakdown

### Task 1: Static Next.js Scaffold, Design Tokens & Pure Tailwind UI Primitives
- **Agent**: `frontend-specialist` | **Skills**: `app-builder`, `design-spec`, `tailwind-patterns`
- **Priority**: P0 | **Dependencies**: None
- **INPUT**: `design.md` color palette, typography scale, spacing tokens, button/input/badge/card specs, static export config (`output: 'export'`, `images: { unoptimized: true }`).
- **OUTPUT**: Next.js App Router TypeScript project (`next.config.ts`, `src/app/globals.css` with exact `:root` & `@theme` tokens, `Inter` via `next/font/google`, and pure Tailwind primitives in `src/components/ui/*` + Lucide icons).
- **VERIFY**: `npm run lint && npx tsc --noEmit` passes; UI components match `design.md` tokens with `prefers-reduced-motion` support.

### Task 2: Authentic Goa Static Datasets & Client State Provider
- **Agent**: `frontend-specialist` | **Skills**: `frontend-architecture`, `clean-code`
- **Priority**: P0 | **Dependencies**: Task 1
- **INPUT**: Goa tourism verticals from user prompt and `tripistry.in` structure.
- **OUTPUT**: Strict TypeScript models (`src/types/index.ts`), curated Goa datasets (`src/data/*.ts`), and `TripistryProvider` (`src/context/TripistryProvider.tsx`) persisting cart items, favorites, demo bookings, and demo traveler profile in `localStorage`.
- **VERIFY**: TypeScript compilation succeeds with zero `any`; all slugs are unique and cover every required Goa category.

### Task 3: Navigation Shell (Header, Dropdowns, Mobile Drawer & Footer)
- **Agent**: `frontend-specialist` | **Skills**: `frontend-design`, `web-design-guidelines`, `frontend-architecture`
- **Priority**: P1 | **Dependencies**: Task 1, Task 2
- **INPUT**: `design.md` Sections 6 & 7.11 and `tripistry.in` links.
- **OUTPUT**: Responsive `Header.tsx` (logo left, centered dropdown menus, right Cart badge + Account + Host CTA; slide-in mobile drawer with expandable nested menus) and `Footer.tsx` (Anjuna Goa office, `+91 92724-90578`, `info@tripistry.in`, Explore, Blog categories, legal links, socials).
- **VERIFY**: Zero horizontal overflow at `320px`, `375px`, `768px`, `1024px`, `1440px`; keyboard Tab/Escape closes/navigates menus.

### Task 4: 11-Section Goa Homepage Modernization
- **Agent**: `frontend-specialist` | **Skills**: `frontend-design`, `nextjs-react-expert`, `seo-fundamentals`
- **Priority**: P1 | **Dependencies**: Task 2, Task 3
- **INPUT**: `design.md` Sections 7.1–7.10 and `src/data/*`.
- **OUTPUT**: `src/app/page.tsx` and `src/components/home/*` in exact order: (1) Hero + Search Panel, (2) Experience Categories (horizontal scroll on mobile), (3) Curated Collections (`Services & Experiences`, `Tripistry Store`, `Vehicles & Cabs`), (4) Exclusive Luxury Villas, (5) Curated Experiences, (6) How It Works (`#FAF9F5` + `#056CB9`), (7) Meet Our Hosts, (8) Blog Section, (9) Discovery CTA, (10) Host Recruitment CTA.
- **VERIFY**: Search panel navigates to filtered listing pages via query parameters; hover/scroll transitions stay within `150–250ms`.

### Task 5: Static Catalog Pages & `[slug]` Detail Experiences
- **Agent**: `frontend-specialist` | **Skills**: `frontend-architecture`, `nextjs-react-expert`
- **Priority**: P1 | **Dependencies**: Task 2, Task 3
- **INPUT**: Goa stays, experiences, rentals/yachts, and Tripistry Store catalogs.
- **OUTPUT**:
  - `/stays` & `/stays/[slug]`: Filters by Goa region, property type, price, amenities; gallery, host card, and interactive date-range price estimator + Add to Cart / Reserve Demo.
  - `/experiences` & `/experiences/[slug]`: Filters for Beaches & Water Sports, Adventure, Dining & Nightlife, Sightseeing & Tours, and Culture & Hidden Gems; time-slot selector & instant cart booking.
  - `/rentals` & `/rentals/[slug]`: Bikes/scooters, self-drive cars, chauffeur cabs, and private yachts with hourly/daily toggles.
  - `/store` & `/store/[slug]`: Goan curated store with category tabs and Add-to-Cart.
- **VERIFY**: `generateStaticParams` pre-renders all `[slug]` routes; client filters update cleanly without layout shift.

### Task 6: Client-Side Cart, Checkout, Host Onboarding & Demo Account
- **Agent**: `frontend-specialist` | **Skills**: `frontend-design`, `clean-code`, `verify-changes`
- **Priority**: P1 | **Dependencies**: Task 2, Task 5
- **INPUT**: `design.md` §11 interactive requirements (implemented purely client-side).
- **OUTPUT**:
  - `/cart` & `/checkout`: Quantity/date adjustments, price breakdown (INR), validated checkout form, and instant booking confirmation saved to `localStorage`.
  - `/hosts`, `/hosts/[slug]`, `/become-a-host`: Host showcase profiles and multi-step validated host application form with instant submission preview.
  - `/account`, `/login`, `/register`: Demo traveler sign-in, saved wishlist/favorites, booking history, profile editor, and account reset/delete modal.
- **VERIFY**: Adding a villa + yacht + store product to cart persists across page reloads, completes simulated checkout, and appears under `/account` Bookings.

### Task 7: Blog Hub & Corporate / Support Pages
- **Agent**: `frontend-specialist` | **Skills**: `seo-fundamentals`, `frontend-design`
- **Priority**: P2 | **Dependencies**: Task 2, Task 3
- **INPUT**: Blog categories (`Activities`, `Itinerary`, `Yacht`, `Stays`) and footer corporate/legal links.
- **OUTPUT**: `/blog` + `/blog/[slug]` with category filtering, plus `/about`, `/contact` (client-validated inquiry confirmation), `/privacy-policy`, `/terms`, `/refund-policy`, `/disclaimer`.
- **VERIFY**: Every link in Header and Footer resolves with zero 404s; static export includes all routes cleanly.

### Task 8: Phase X — Verification, Audits & Static Build Gate
- **Agent**: `test-engineer` + `performance-optimizer` | **Skills**: `lint-and-validate`, `verify-changes`, `webapp-testing`
- **Priority**: P0 (Final Gate) | **Dependencies**: Tasks 1–7
- **INPUT**: Complete static Next.js codebase.
- **OUTPUT**: Verified static production bundle (`out/`) and passing quality audits.
- **VERIFY**:
  - `npm run lint && npx tsc --noEmit && npm run build` (must emit static `out/` cleanly with zero errors)
  - `python .agents/scripts/checklist.py .` (or `.agents/scripts/verify_all.py . --url http://localhost:3000`)
  - Responsive verification across `375px` mobile and `1440px` desktop for all interactive flows.

## Phase X: Final Verification Checklist
- [x] Zero backend dependencies (`prisma`, DB, API routes, server auth) present
- [x] All 11 homepage sections match `design.md` hierarchy and `#056CB9` / `#FAF9F5` palette
- [x] Zero purple/violet hues anywhere in Tailwind/CSS
- [x] `npm run lint && npx tsc --noEmit && npm run build` succeeds with static export (`55/55` static routes in `out/`)
- [ ] `python .agents/scripts/checklist.py .` (Python is not installed on this Windows host; lint, strict TypeScript, static export, and color-compliance checks verified directly)
- [ ] Browser visual walkthrough across `375px` mobile and `1440px` desktop (ready for `npm run dev` or `npx serve out`)
