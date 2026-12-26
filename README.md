# RYZORA — Complete E-commerce Platform

**RYZORA · Smart Choice** — *Make every choice a better one.*

A production-ready storefront and admin panel for RYZORA (Bangladesh), built with Next.js App Router, TypeScript, Tailwind CSS and your existing Supabase project.

**Live preview:** https://ryzora-19brxb-preview.freebuff.site (Freebuff Sites, preview environment only)

---

## 1. What is in this repository

| Path | Purpose |
| --- | --- |
| `src/app/(store)/` | Customer website: home, catalogue, product, cart, checkout, tracking, account, wishlist, content pages, blog |
| `src/app/admin/` | Admin panel (separate login, role-based access) |
| `src/app/actions/` | Server actions: auth, checkout, reviews, tracking, and all admin writes |
| `src/app/api/` | Coupon validation, admin image upload, SSLCommerz callback, auth callback |
| `src/lib/` | Supabase clients, validation (zod), pricing, settings, data access, audit log, rate limit, SSLCommerz, email |
| `supabase/migrations/20261225000001_ryzora_ecommerce.sql` | Additive, idempotent database migration |
| `public/brand/ryzora-logo.svg` | Logo file. **Replace with your official logo file (same path)** |
| `index.html` | Your original POS app, kept unchanged at the repository root |
| `.env.example` | All environment variables with notes |

The original single-file POS (`index.html`) is **not modified**. It still uses the same `ryzora_*` tables with its own login.

---

## 2. Database protection

Project reference: `snirtqayojlyqrtwlpbf` (used through `NEXT_PUBLIC_SUPABASE_URL`).

The migration `supabase/migrations/20261225000001_ryzora_ecommerce.sql`:

- contains **no** `DROP`, `TRUNCATE` or `DELETE` statement;
- **keeps** every existing table, row, relationship and user;
- only **adds** nullable columns to `ryzora_products` and `ryzora_categories` (slug, description, images, offer_price, subcategory_id, featured, is_active, badge, warranty, SEO, weight) and backfills slugs on the new column only;
- reuses `ryzora_products`, `ryzora_categories`, `ryzora_settings` (key/value) and `ryzora_stock_logs`;
- creates new `ryzora_*` tables for orders, order items, history, profiles, addresses, wishlist, reviews, coupons, banners, posts, pages, newsletter, contact messages, districts, upazilas, payment methods, payments, refunds, admin members, activity logs, subcategories and variants;
- seeds the 64 districts, payment methods (only Cash on Delivery enabled at first), delivery defaults (Dhaka ৳100, outside ৳130, free from ৳1,000) and the `ryzora-products` public storage bucket with `ON CONFLICT DO NOTHING`;
- is safe to run more than once.

**RLS note:** RLS is enabled on all *new* tables with read-own / read-public policies. RLS is **not** enabled on the legacy POS tables (`ryzora_products`, `ryzora_categories`, `ryzora_sales`, `ryzora_users`, …). The old `index.html` writes to them with the anon key and has no Auth session, so restrictive RLS would break it. Admin writes use the service-role key on the server only. When you retire the old POS, enable RLS on those tables and move the POS to Supabase Auth.

---

## 3. Setup

### 3.1 Install

```bash
npm install
```

### 3.2 Environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to get it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL (`https://snirtqayojlyqrtwlpbf.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role key. **Server-only. Never prefix with NEXT_PUBLIC.** |
| `NEXT_PUBLIC_SITE_URL` | `https://ryzorabd.com` in production |
| `ADMIN_EMAIL` | Your email for the first owner login |
| `EMAIL_API_KEY`, `EMAIL_FROM` | Optional. Resend-compatible HTTP email API |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_MODE` | Optional. Card / internet banking |
| `NEXT_PUBLIC_META_PIXEL_ID` | `995589793050198` (default) |

### 3.3 Database migration

Supabase Dashboard → SQL Editor → paste and run `supabase/migrations/20261225000001_ryzora_ecommerce.sql`.

### 3.4 First admin

1. Supabase → Authentication → Users → **Add user** (email + password, confirm email).
2. Set `ADMIN_EMAIL` to that email.
3. Sign in at `/admin/login`. When no active admin member exists, that account becomes `owner`.
4. Add the rest of the team in **Staff & roles** (creates Auth logins and shows a one-time password for new emails).

### 3.5 Run

```bash
npm run dev      # development
npm run build    # production build
npm run start    # production server
npm run typecheck
```

---

## 4. What works (and how it is protected)

### Storefront
- **Home**: announcement bar, header with official logo + search + category nav, hero slider (admin banners or brand default), featured categories, flash sale with countdown, just arrived, best sellers, featured, promo banners, special offers, recommended, recently viewed, reviews, brand intro, newsletter, ash-grey footer.
- **Catalogue** `/products`, `/category/[slug]`: search, category, subcategory, brand, price range, in-stock, on-sale filters, sorting, pagination.
- **Product** `/product/[slug]`: multi-image gallery with hover zoom and lightbox, regular/offer price, discount %, variants, quantity, Add to Cart, Buy Now, wishlist, specifications, reviews + review form (signed-in), related products, share buttons, structured data (Product + Breadcrumb).
- **Cart**: add/remove/quantity, stock-aware limits, coupon apply/remove, free-delivery note. Coupon preview calls `/api/coupon`.
- **Checkout**: guest or signed-in, name, phone, email, division, district, upazila/thana, address, notes, payment method (only enabled methods), wallet TrxID, server-side order creation.
- **Tracking** `/track`: needs **both** order number and phone number; shows masked customer, items and status history only. Rate limited.
- **Account**: register, login, logout, password reset, profile, password change, saved addresses, order history and order details (owned orders only).
- **Mobile**: compact sticky header that hides on scroll down and returns on scroll up, search overlay, drawer menu, bottom navigation (Home, Track Order, Cart, Wishlist, Account) with cart badge. No duplicate cart icon in the mobile header.

### Checkout and pricing rules (all enforced on the server in the `ryzora_place_order` RPC)
- Prices are read from `ryzora_products` (`offer_price` only when lower than `sale_price`); client prices are ignored.
- Variants add `price_delta` from the database.
- Coupon: active, date window, usage limit, minimum order, percent/fixed, max discount cap; usage counter increments once.
- Delivery: Dhaka ৳100, outside Dhaka ৳130, **free when the amount after discount is ৳1,000 or more** (values read from `ryzora_settings`).
- Stock: product rows are locked with `FOR UPDATE`; insufficient stock fails the whole order; stock is deducted once and logged to `ryzora_stock_logs`.
- Order number: `RYZ-YYMMDD-XXXXXX`.
- Wallet payments create a `pending` transaction in `ryzora_payments`.

### Order status engine (`ryzora_admin_order_status` RPC)
- Allowed transitions only: `pending → confirmed → processing → shipped → delivered → refunded`, with cancel allowed before delivery.
- Same-status change is rejected (`NO_CHANGE`) → no duplicate confirmation and no duplicate stock deduction.
- Cancel / refund restores stock **once** (guarded by `stock_deducted`).
- COD orders become `paid` when delivered; refund creates a `ryzora_refunds` row.
- Every change writes `ryzora_order_status_history` and `ryzora_activity_logs`.

### Admin panel (separate login at `/admin/login`)
Dashboard · Products (create/edit/delete with order-history safeguard, bulk actions, images upload to Supabase Storage, variants, pricing, stock, SEO, featured) · Categories & subcategories · Orders (search, status filter, confirm/process/ship/deliver/cancel/refund, tracking, payment verification, history, printable invoice `/invoice/[orderNo]`, shipping label `/shipping-label/[orderNo]`) · Customers & profile · Inventory (in/out/set stock with optimistic concurrency + stock logs) · Coupons · Website content (hero/promo banners, blog posts, static pages, review moderation, contact messages) · Payments (method settings, transactions, approve/reject, refunds) · Delivery (charges, districts, upazilas, shipments) · Settings (business info, SEO defaults, flash-sale end, profile, password, integration status) · Staff & roles · Activity logs · Setup guide.

Roles: `owner` and `admin` (everything), `manager` (no settings/staff/activity), `staff` (orders, products, inventory, customers, delivery). Role checks run in the admin layout and again in **every** server action.

### Security
- Supabase Auth for customers and admins; httpOnly session cookies via `@supabase/ssr`; middleware refreshes sessions and blocks `/admin` and `/account` for signed-out users.
- Admin membership in `ryzora_admin_members`; inactive or unknown users are rejected and signed out.
- Service-role key used only in server-only modules and API routes.
- zod validation on every server action; HTML stripped of `<script>`; image URLs restricted to http(s) or site-relative paths.
- Upload API checks admin role, 5 MB limit, MIME type **and** magic bytes.
- In-memory rate limits on login, register, reset, checkout, reviews, tracking, contact and newsletter.
- Audit log for sensitive admin actions (products, orders, payments, coupons, banners, posts, pages, settings, staff).
- Security headers in `next.config.ts`; `robots.txt` blocks admin, account, cart, checkout, order, invoice and API routes.

### SEO
Per-page titles/descriptions, canonicals, Open Graph, product + breadcrumb + article JSON-LD, `sitemap.xml` (products, categories, posts, pages), `robots.txt`, optimized `next/image`, lazy loading, clean URLs.

---

## 5. Testing notes (honest status)

Done in this workspace:
- Migration applied, re-applied (idempotent), and exercised in PGlite (PostgreSQL WASM) with stub legacy tables: order placement with coupon (10% capped at ৳150 on ৳2,800 → ৳2,650), free delivery ≥ ৳1,000, stock deduction 5 → 3, insufficient-stock rejection, status transition, cancel restoring stock to 5, duplicate cancel rejected, bKash payment row created.
- `tsc --noEmit` clean.
- `next build` succeeds (all routes).
- Production server started; `/`, `/products`, `/cart`, `/checkout`, `/wishlist`, `/track`, `/about`, `/faq`, `/privacy-policy`, `/blog`, `/login`, `/register`, `/forgot-password`, `/admin/login` → 200; `/admin`, `/account`, `/invoice/*` → redirect to login; unknown product/category → 404; `/sitemap.xml`, `/robots.txt` → 200; `/api/coupon` GET → 405 (POST only).
- Home page and admin login screenshots reviewed.

**Not verified here (needs your environment):**
- No Supabase credentials were available in this workspace, so the live project `snirtqayojlyqrtwlpbf` was never queried. The existing schema was read from the legacy `index.html` code; column types of legacy tables are assumed (uuid ids, numeric prices, text settings.value). Run the migration and check the admin pages with real data first.
- Sign-in, checkout, uploads, admin writes and emails need real keys to test end to end.
- RLS policies were syntax-checked only; confirm them in Supabase with real users.
- SSLCommerz flow is coded but untested (needs store credentials). It validates every callback with the SSLCommerz validation API and compares the paid amount with the order total.
- Transactional email uses a Resend-compatible API; skipped silently when `EMAIL_API_KEY` is empty.
- Rate limiting is per server instance (in-memory). Use a shared store when you run several instances.
- The logo in `public/brand/` is a placeholder wordmark, because the attachment could not be written to disk from chat. Replace the file with your official logo.

---

## 6. Deployment (when you approve)

1. Push the branch to GitHub (not done yet — waiting for your review).
2. Import the repository in Vercel.
3. Add the environment variables from `.env.example` in Vercel → Project Settings.
4. Run the migration once in Supabase.
5. Deploy. Point `ryzorabd.com` to the deployment and set `NEXT_PUBLIC_SITE_URL=https://ryzorabd.com`.
6. Set `ADMIN_EMAIL`, create the first admin, then remove `ADMIN_EMAIL` if you want (bootstrap only applies while no active admin exists).

No production deployment, no database change and no GitHub push was done.

---

## 7. Existing integrations

- WhatsApp support: 01886-996632 → https://wa.me/8801886996632 (header, footer, product/contact pages, order detail)
- Facebook: https://facebook.com/ryzorabd
- Meta Pixel: `995589793050198` (loaded from `NEXT_PUBLIC_META_PIXEL_ID`, default in `.env.example`)
- Invoice header: RYZORA · Smart Choice Better Life · 01886-996632 · Baro Quater, Mugoltoli Bazar Lane, Agrabad, Chattogram

---

## 8. Freebuff Sites preview (Cloudflare Workers)

- Site ID: `5efd918a-69c6-4fc9-a418-b2fd95a06bfe` (site "RYZORA"); preview URL: https://ryzora-19brxb-preview.freebuff.site . The production environment is not deployed.
- **Next.js is pinned to 16.4.6** with React 19.3.1. Freebuff's Sites adapter (`@opennextjs/cloudflare` 1.20.12) fails at runtime on the Workers with Next.js 16.5.x (`ReferenceError: e is not defined` in the server bundle). Next.js 16.4.6 is above the 16.4.1 minimum, builds and runs. Do not upgrade to 16.5.x while the Sites adapter stays at 1.20.12.
- `src/proxy.ts` is the Next 16 name for `src/middleware.ts` (session refresh and login redirects).
- The generated files `freebuff.wrangler.jsonc`, `freebuff.open-next.config.ts`, `freebuff-sites-build/` and `.open-next/` come from Sites and are gitignored.
- To publish, use the Publish button (or `sites_setup {action:"prepare_next"}` then `sites {action:"deploy"}`); do not run OpenNext deploy by hand.
- **Environment on Sites:** the preview was deployed without Supabase keys, so it shows the "Database not connected" notice. Add the variables from `.env.example` in Freebuff Sites → the site → Secrets / Variables, then publish again. `NEXT_PUBLIC_*` values are fixed at build time, so a rebuild is needed after setting them.
- Tested locally with `wrangler dev` and on the deployed preview: pages return 200 with correct HTML, 404 for unknown product/category, 307 redirects for `/admin`, `/account` and `/invoice/*`, `/api/coupon` POST reaches the app (503 because Supabase is not configured), and image optimization returns a resized JPEG. Console on the deployed home page was empty.
