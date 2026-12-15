# Multi-Tenant Shop Management System — Master Blueprint & Context

> **For AI Assistants (New Session / Fresh Account):**
> Read this entire document first before suggesting or writing code. The user created this file specifically so any fresh session can immediately pick up from the exact current state and complete all remaining phases without re-explaining anything.
>
> **Important Technical Rules Observed in This Repo:**
> 1. **Next.js `16.5.1` (`cacheComponents: true`):**
>    - `middleware.ts` is replaced by **`proxy.ts`** (exporting `export async function proxy(request: NextRequest)`). Do NOT create `middleware.ts`.
>    - Any Server Component reading `cookies()`, `headers()`, `searchParams`, or uncached DB data MUST be wrapped inside `<Suspense>` so `npm run build` succeeds.
> 2. **Prisma `6.19.3` + Neon PostgreSQL:** `.env` is already configured and live-connected to Neon. Never write secret passwords/URLs into Markdown or Git-tracked files.
> 3. **Dual-UX Rule (Non-Negotiable):**
>    - `SUPER_ADMIN` (`/admin/*`) gets a full modern SaaS Admin Panel with sidebar.
>    - `SHOP_OWNER` (`/shop`) gets **ONLY** the isolated, zero-sidebar bilingual register screen matching the approved `Abbasi Tuck Shop` design.
> 4. **Strict Tenant Isolation (`shopId`):** Every shop-scoped table (`Product`, `DailyPurchase`, `DailySale`, `DailyExpense`) and every API query/mutation MUST resolve `shopId` from the verified server JWT session for `SHOP_OWNER` (never trust client-supplied `shopId`).

---

## 1. Project Overview & Core Vision

- **Project Path:** `E:\GitHub all porject\Multi-Tenant Shop Management System`
- **Framework:** Next.js `16.5.1` (App Router, TypeScript, Tailwind CSS v4)
- **Target Market:** Pakistani local retail shops (Tuck Shops, Kiryana Stores, General Stores, Mini-Marts, etc.)
- **Language Support:** **Bilingual (English + Urdu)** on the shopkeeper interface using `Geist` + `Noto_Sans_Arabic` (`font-urdu`).

---

## 2. Shopkeeper Interface (`/shop`) — Implemented Design & Features

Based on the approved `Abbasi Tuck Shop — Daily Hisab - Stock & Sales Register` UI:

- **Top Navy Header Bar:** Shop Icon + Dynamic Shop Name + Subtitle + Interactive Date Picker + `Print`, `Settings`, `Home`, `Logout` buttons.
- **Top 4 Bilingual KPI Cards:**
  1. `Today Purchase (آج کی خریداری)` + product count
  2. `Today Sale (آج کی فروخت)`
  3. `Today Profit (آج کا منافع)` + Margin %
  4. `Total Stock Value (موجودہ اسٹاک کی قیمت)`
- **Quick Action Toolbar (Modals on same screen — NO sidebar):**
  - `Search Product...` (live filter)
  - `Products (سامان)` -> full shop inventory modal (search, restock purchase, edit, delete product)
  - `Sales (فروخت)` -> quick sale entry modal (auto-deducts stock atomically)
  - `Reports (رپورٹس)` -> date-range summary + CSV export modal
  - `+ Add Item (نیا سامان شامل کریں)` -> add product + today's purchase/sale/opening stock
- **Main 12-Column Bilingual Register Table:**
  - `#`, `Date (تاریخ)`, `Product Name (سامان کا نام)`, `Quantity (مقدار)`, `Purchase Rate (خریداری ریٹ)`, `Selling Rate (سیلنگ ریٹ)`, `Total Cost (کل قیمت)`, `Total Selling (کل فروخت قیمت)`, `Profit (منافع)`, green `Margin % (منافع کا تناسب)`, `Current Stock (موجودہ اسٹاک)`, `Action (کارروائی - Edit / Delete)` + `Total:` footer row.
- **Bottom 4 Summary Panels:**
  1. `Total Stock Summary (کل اسٹاک کا خلاصہ)` — SVG Donut chart + Purchase Value, Current Stock Value, Total Profit, Profit Margin %.
  2. `Weekly Summary (ہفتہ وار خلاصہ)` — 5-day Purchase vs Sale grouped bar chart.
  3. `Today's Details (آج کی تفصیلات)` — Purchase Cost, Sales Amount, Gross Profit, editable `Other Expenses (دیگر اخراجات)`, and `Net Profit (آج کا خالص منافع)`.
  4. `Low Stock Alert (کم اسٹاک کی اطلاع)` + green highlighted `Stock After Today's Sale (آج کی فروخت کے بعد اسٹاک)` card.

---

## 3. Super Admin Panel (`/admin`) — Target Control Center Modules

When `SUPER_ADMIN` logs in, they see a full SaaS admin sidebar with:
1. **Master Overview Dashboard (`/admin`):** Total Shops (`Active`, `Trial`, `Suspended`), Monthly Subscription Revenue, Pending/Due Payments, Expiring Soon alerts, Platform Activity.
2. **Shops / Tenants Management (`/admin/shops`):**
   - Create new shop (Shop Name, Owner Name, Phone/WhatsApp, City, Shop Category, Custom Subtitle)
   - Auto-create `SHOP_OWNER` credentials (Username/Phone + Password) with a 1-click copy card for WhatsApp
   - Reset shopkeeper password
   - Toggle status: `ACTIVE` / `TRIAL` / `SUSPENDED` (Suspended/expired shops redirect to `/suspended`)
   - One-click **"Load Starter Product Pack"** into a shop
   - Per-shop feature flags (`bilingualMode`, `lowStockThreshold`, `showOtherExpenses`, `printFormat`)
   - **"Open as Shop" Support Mode:** link to `/shop?supportShopId=<shopId>`
3. **Plans & Billing / Subscriptions (`/admin/billing`):**
   - CRUD for Plans (7-Day Trial, Monthly, Yearly)
   - Record Subscription Payments (`CASH`, `EASYPAISA`, `JAZZCASH`, `BANK_TRANSFER`) + auto-extend `shop.planExpiresAt`
4. **Starter Product Templates (`/admin/templates`):**
   - CRUD for master product packs (`StarterTemplate` & `StarterTemplateItem`)
5. **Announcements (`/admin/announcements`):**
   - Create/toggle active broadcast banners displayed on shopkeepers' `/shop` screen
6. **Audit Logs (`/admin/logs`):**
   - Inspect login, shop creation, suspension, payment, and support-access logs

---

## 4. Multi-Tenancy, Auth & Security Architecture

- **Single Login Route (`/login`):** Phone/Username + Password.
- **Role-Based Redirect:**
  - `SUPER_ADMIN` -> `/admin`
  - `SHOP_OWNER` -> `/shop` (or `/suspended` if `status === 'SUSPENDED'` or `planExpiresAt < now`)
- **Proxy (`proxy.ts`):**
  - Unauthenticated users -> `/login`
  - `SHOP_OWNER` blocked from `/admin/*` -> `/shop`
  - `SUPER_ADMIN` accessing `/shop` without `?supportShopId=...` -> `/admin`
- **API Isolation (`lib/shop-context.ts`):**
  - `SHOP_OWNER` API calls always use `session.shopId`; `PATCH`/`DELETE` always verify `where: { id, shopId }`.

---

## 5. Tech Stack, Neon DB & Local Dev Commands

- **Frontend / Fullstack:** Next.js `16.5.1` (App Router, TypeScript, Tailwind CSS v4)
- **Database & ORM:** **Neon PostgreSQL + Prisma `6.19.3`**
  - **Neon Cloud Project Name:** `Multi-Tenant Shop Management System`
  - **Neon Project ID:** `broad-queen-26023070`
  - **Neon Organization ID:** `org-ancient-butterfly-88563128`
  - `.env` is already populated locally (gitignored).
- **Seeded Test Credentials (`prisma/seed.ts`):**
  - **Super Admin:** `admin` / `Admin@12345`
  - **Tenant 1 — Abbasi Tuck Shop:** `03001234567` / `Shop@12345`
  - **Tenant 2 — Al-Madina Kiryana Store:** `03111234567` / `Shop@12345`
- **Useful Commands (run inside `E:\GitHub all porject\Multi-Tenant Shop Management System`):**
  - `npm run dev` — start local server (`http://localhost:3000`)
  - `npx tsc --noEmit` — type check
  - `npm run build` — production build verification
  - `npx prisma db push` — sync schema changes to Neon
  - `npm run db:seed` — run seed script
  - `npx prisma studio` — visual DB viewer in browser

---

## 6. Completed Work Inventory (Already Built & Verified)

- [x] **Phase 0:** Neon PostgreSQL DB created (`broad-queen-26023070`)
- [x] **Phase 1 (Complete):**
  - `prisma/schema.prisma` (all 11 models pushed to Neon)
  - `prisma/seed.ts` (Super Admin, 3 plans, `Tuck Shop Starter Pack`, `Abbasi Tuck Shop` + 10 items + 5-day history + expense, `Al-Madina Kiryana Store` + 4 items, 2 subscription payments, 1 active announcement)
  - `lib/prisma.ts`, `lib/auth.ts`, `lib/password.ts`, `proxy.ts`
  - `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `app/api/auth/me/route.ts`
  - `app/page.tsx`, `app/login/page.tsx`, `app/suspended/page.tsx` (dynamic Super Admin phone from DB), `components/LogoutButton.tsx`
  - Live `app/admin/page.tsx` (live KPIs, Revenue Collected, Registered Shops table with "Open as Shop", Recent Audit Logs — Phase 2 adds full CRUD sub-pages)
- [x] **Phase 2 (Partial — Users & Tenants Module Complete):**
  - `lib/admin-context.ts` (`requireSuperAdmin()` guard)
  - `components/admin/AdminSidebarLayout.tsx` (shared responsive sidebar)
  - `app/api/admin/users/route.ts` & `app/api/admin/users/[userId]/route.ts` (create `SUPER_ADMIN` or `SHOP_OWNER` with atomic new isolated `Shop` + optional `StarterTemplate` import, edit, role/status toggle, password reset, delete, and `AuditLog`)
  - `app/admin/users/page.tsx` & `components/admin/UsersClient.tsx` (Users & Tenants management UI with WhatsApp credentials copy banner & "Open as Shop" support links)
- [x] **Phase 3 (Complete):**
  - `lib/shop-context.ts` & `lib/shop-register-service.ts`
  - `app/api/shop/register/route.ts`
  - `app/api/shop/items/route.ts` & `app/api/shop/items/[productId]/route.ts`
  - `app/api/shop/sales/route.ts` & `app/api/shop/purchases/route.ts`
  - `app/api/shop/expenses/route.ts` & `app/api/shop/expenses/[expenseId]/route.ts`
  - `app/api/shop/reports/route.ts` & `app/api/shop/settings/route.ts`
  - `components/shop/types.ts`, `components/shop/ShopModals.tsx`, `components/shop/ShopRegisterClient.tsx`, `app/shop/page.tsx`
  - `app/layout.tsx` (with `Noto_Sans_Arabic` Urdu font) & `app/globals.css` (with `@media print`)

---

## 7. Remaining Work Checklist (Build Next in Order!)

### Phase 2: Remaining Super Admin Modules (`/admin/*`) — NEXT UP
1. **Admin Auth Helper (`lib/admin-context.ts`):**
   - [x] Implemented `requireSuperAdmin()`.
2. **Admin Backend API Routes (`app/api/admin/*`):**
   - [x] `GET, POST /api/admin/users` & `PATCH, DELETE /api/admin/users/[userId]` — Users & Tenants CRUD + password reset + atomic new Shop + Starter Pack creation.
   - [ ] `GET /api/admin/overview` — Total/Active/Trial/Suspended counts, current month collected revenue (`SubscriptionPayment` sum), pending/expiring shops (next 7 days), recent `AuditLog` items.
   - [ ] `GET, POST /api/admin/shops` & `PATCH, DELETE /api/admin/shops/[shopId]` — Standalone Shops management, toggle `status` (`ACTIVE`/`TRIAL`/`SUSPENDED`), `planId`/`planExpiresAt`, feature flags (`bilingualMode`, `lowStockThreshold`, `showOtherExpenses`, `printFormat`).
   - [ ] `GET, POST /api/admin/plans` & `PATCH, DELETE /api/admin/plans/[planId]` — Manage pricing plans.
   - [ ] `GET, POST /api/admin/payments` — Record `SubscriptionPayment` for a shop (`CASH`/`EASYPAISA`/`JAZZCASH`/`BANK_TRANSFER`), automatically extend `shop.planExpiresAt`, set `shop.status = 'ACTIVE'`, and write `AuditLog`.
   - [ ] `GET, POST /api/admin/templates` & `PATCH, DELETE /api/admin/templates/[templateId]` & `POST /api/admin/templates/[templateId]/apply` — Create/edit starter product packs and apply them to any existing shop (skipping duplicate `nameEn`).
   - [ ] `GET, POST /api/admin/announcements` & `PATCH, DELETE /api/admin/announcements/[id]` — Manage broadcast banners.
   - [ ] `GET /api/admin/logs` — Paginated/filterable `AuditLog` list.
3. **Admin UI Pages & Shared Sidebar Layout:**
   - [x] `components/admin/AdminSidebarLayout.tsx` & `app/admin/page.tsx` & `app/admin/users/page.tsx` implemented.
   - [ ] Create `app/admin/shops/page.tsx` -> Dedicated Shops & Feature Flags management page.
   - [ ] Create `app/admin/billing/page.tsx` -> Plans manager + Record Payment modal + Payment history table + Expiring Soon tab.
   - [ ] Create `app/admin/templates/page.tsx` -> Starter Product Templates builder & 1-click "Apply to Shop" modal.
   - [ ] Create `app/admin/announcements/page.tsx` -> Create/toggle broadcast notices.
   - [ ] Create `app/admin/logs/page.tsx` -> Audit log viewer.

### Phase 4: Polish, Remaining Integrations & Production Deployment
- [x] **Broadcast Announcement Banner on `/shop`:** Implemented in `lib/shop-register-service.ts` & `ShopRegisterClient.tsx` (fetches active DB `Announcement`).
- [ ] **Respect Per-Shop Feature Flags on `/shop`:**
  - Honor `shop.bilingualMode` (hide/show Urdu sub-labels when toggled OFF by Super Admin).
  - Honor `shop.showOtherExpenses` (hide/show Other Expenses row in `Today's Details`).
  - Support `shop.printFormat` (`A4` vs `80mm Thermal` receipt layout).
- [ ] **Shopkeeper Register Row Edit Enhancement:** Allow the Pencil Edit modal on `/shop` to also edit today's `purchasedQty` / `soldQty` directly if the shopkeeper wants to adjust today's row quantity inline (with atomic stock recalculation).
- [ ] **Multi-Tenant Isolation Verification & Deployment:**
  - Verify complete isolation between `Abbasi Tuck Shop` (`03001234567`) and `Al-Madina Kiryana Store` (`03111234567`) across view, add, edit, delete, reports, and expenses.
  - Deploy to Vercel (`DATABASE_URL` & `AUTH_SECRET` configured in Vercel Project Environment Variables) and run final smoke tests.

---

## 8. Decisions & Progress Log

- **2026-12-13 (1):** Initial blueprint created. Dual-UX model locked (Sidebar SaaS panel for Super Admin, isolated zero-sidebar bilingual register for Shopkeepers).
- **2026-12-13 (2):** Database locked to **Neon PostgreSQL + Prisma ORM** (Neon Project ID: `broad-queen-26023070`, Org ID: `org-ancient-butterfly-88563128`).
- **2026-12-13 (3):** Phase 1 scaffolded and verified (`npx prisma generate`, `npx tsc --noEmit`, `npm run build` all pass on Next.js 16.5.1 using `proxy.ts` and `<Suspense>` boundaries).
- **2026-12-13 (4):** Connected `.env` to Neon PostgreSQL, ran `npx prisma db push`, and seeded DB (`admin` + `Abbasi Tuck Shop`).
- **2026-12-13 (5):** Built complete exact bilingual Tenant Shopkeeper Register (`/shop`) matching the `Abbasi Tuck Shop` reference image with strict `shopId` isolation across all DB tables and add/edit/delete/view API routes; verified with `tsc --noEmit` and `npm run build`.
- **2026-12-13 (6):** Upgraded `PROJECT_BLUEPRINT.md` with complete completed-file inventory, Next.js 16 rules, and detailed Phase 2 & Phase 4 execution checklists for seamless continuation in future sessions.
- **2026-12-13 (7):** Removed remaining static fallbacks (`donutSum === 0` ring, `/suspended` phone, `/admin` placeholder card, stale date state bug), wired live DB `Announcement` banner on `/shop`, and seeded 2nd isolated tenant (`Al-Madina Kiryana Store`), daily expenses, subscription payments, and announcement in Neon DB.
- **2026-12-13 (8):** Built Super Admin Users & Tenants module (`/admin/users`, `/api/admin/users`, `/api/admin/users/[userId]`, `lib/admin-context.ts`, `AdminSidebarLayout.tsx`) allowing creation/editing/blocking/password-reset of both `SUPER_ADMIN` and isolated `SHOP_OWNER` accounts (with atomic new `Shop` + optional `StarterTemplate` import). Verified with `tsc --noEmit` and `npm run build`.
- **2026-12-14 (9):** Fixed Client Router Cache cross-tenant UI bleed across sequential logins/multi-tabs: replaced client `router.push` on login/logout with full-page `window.location.assign`, added `Cache-Control: no-store` in `proxy.ts`, keyed `<ShopRegisterClient key={shop.id} />`, and enforced `x-expected-shop-id` multi-tab mismatch protection (`409` auto-reload) via `lib/shop-context.ts` and `lib/shop-client-fetch.ts`.
- **2026-12-14 (10):** Fixed `QuickSaleModal` (`ShopModals.tsx`): removed `products[0]` (`Sugar`) auto-selection (now requires explicit `-- Select Product --`), grouped Today's Register Items separately from other shop stock, added live `Remaining After Sale` stock preview, displayed `Sold` qty under `Quantity` in `ShopRegisterClient.tsx`, and updated `DELETE /api/shop/items/[productId]` (`scope=day`) to auto-remove orphan products that have zero remaining purchases/sales across all dates.
- **2026-12-14 (11):** Removed `Sold Today` and `Opening Stock` fields from `AddItemModal` (now only `Purchased Qty *` + `Low Stock Alert`), simplified `QuickSaleModal` dropdown to show only this shop's real saved products with stock > 0, and removed pre-seeded demo items from `Abbasi Tuck Shop` so only user-added products (`cheeni`, `milk packe`) remain.
