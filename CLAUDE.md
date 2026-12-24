# CLAUDE.md

This file gives Claude Code guidance for working in this repository.

## What this is

The Affotax marketing site and storefront, for a UK accountancy firm. It has three parts:
- **Public site**: service pages, landing pages, "who we help" pages, location pages and a blog.
- **Checkout**: a localStorage cart that pays through Stripe Checkout.
- **Admin CMS**: lives under `/admin` and is used to edit content, view orders and see analytics.

Stack: Next.js 14.2 (App Router, plain JavaScript, no TypeScript), MongoDB through Mongoose, Tailwind, antd and NextUI.

## Commands

```bash
npm run dev     # dev server on :3000
npm run build   # production build; needs MONGO_URI (pages are statically generated from the DB)
npm start       # production server on port 8000
npm run lint    # next lint (ESLint is skipped during `next build`, see next.config.mjs)
```

There is no test suite. To check a change, run the app and use it.

Environment variables live in `.env.local`:
- `MONGO_URI`
- `SECRET_JWT`
- `GMAIL_USER`, `GMAIL_PASS`, `ADMIN_EMAIL`
- `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_WEBHOOK_SECRET_LOG`
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY`
- `BLOB_READ_WRITE_TOKEN`
- `WHATSAPP_LEAD_WEBHOOK_SECRET`
- `ALLOWED_ORIGINS`
- `SITE_URL` (optional)

The file holds commented-out key sets for several Stripe accounts. Check which one is active before you test payments.

## Layout

The `@/*` import alias points to the repo root (see `jsconfig.json`).

- `app/(user)/`: the public site. Its `layout.js` is a client component. It provides `QuoteFormContext`, `TawkContext` and `CartContext`, and it mounts `AnalyticsTracker`.
- `app/(admin)/admin/`: the admin CMS. It uses an antd layout and theme, and `OrdersContext` holds the unread order count. The sidebar, breadcrumb and header "New" menu come from the `NAV` and `NEW_ITEMS` config in `layout.js`; add new admin screens there (`match` lists the URL prefixes that highlight an item). `app/(admin)/login` is the login page.
- `app/api/`: route handlers. They cover CMS CRUD, orders, Stripe and webhooks, and `chart/*` (stats for the dashboard and an external CRM).
- `actions/`: server actions (`"use server"`) for auth, contact and quote forms, and the admin image upload (`blog.js`). Admin content is saved through the `api/admin/*` routes, not server actions. Server actions can be called by anyone, so check the admin token in any admin action.
- `components/`: UI, grouped by feature. Some folder names contain spaces (`components/Landing Page`, `components/About Us`), so quote those paths in shell commands.
- `lib/`:
  - `connectDB.js`: a cached Mongoose connection. Call `await connectDB()` before any query.
  - `Model/`: the Mongoose schemas. Always export them as `mongoose.models.X || mongoose.model("X", schema)`. That export keeps the first compiled model for as long as the dev server runs, so restart `npm run dev` after changing a schema; until then fields the old schema lacks are not saved.
  - Mail helpers: `sendMail`, `sendQuoteMail`, `sendInstantQuoteMail`, `sendPaymentMail`. They use nodemailer over Gmail.
  - Editors: `Editor.jsx`, `TinyMCE.jsx`, `CustomEditor/`.
  - Traffic-source helpers (see below).
- `views/`: email templates. Each one is an EJS template exported as a JS string and rendered with `ejs.render`.
- `data/`: static data:
  - `schemaLD.js`: the JSON-LD schema.
  - `constants.js`: `noIndexSlugs`.
  - `metadataWhowehelp.js`: old who-we-help metadata, no longer used (it is now on the `Page` documents).
  - Legacy service and package data.
- `middleware.js`: two jobs:
  - It guards `/admin/*` by checking the JWT in the `token` cookie.
  - It adds CORS headers to `/api/chart/*` for the origins in `ALLOWED_ORIGINS`.

## Content model and routing

Most pages are `force-static`. They use `generateStaticParams`, which reads MongoDB at build time. When admin edits content, it calls `revalidatePath(...)` in the server action or API route. **If you add a page type or change a URL, update the matching `revalidatePath` calls, or edits won't show on the live site.**

- `ServicePage` (`lib/Model/ServicePage`) has a `pageType` of either `service` or `pricing_only`. It holds `prices[]`, which contain `addOns[]`, plus benefits, FAQs and `suggestedPackages`.
  - Service pages are served at `/<link>`.
  - Pricing-only pages for landing pages use a `landing-<slug>` link (see `lib/getPageSlug.js`).
- `Page` (`lib/Model/Page`) holds every who-we-help page. They are served at `/<slug>`, rendered with `components/WhoWeHelp/Template` and listed in `app/sitemap.js` from the DB.
  - A page is a hero plus an ordered list of `sections`. Each section has a `kind` (`content`, `steps`, `services` or `whyChooseUs`) and, for some kinds, a layout. `lib/whoWeHelpPage.js` lists the kinds and layouts and holds `normalizeWhoWeHelpPage`; the route, the admin API and the editor all read pages through it.
  - Read `Page` documents with `.lean()`. Pages saved before sections existed keep the old fields (`ContentWithImageSection`, `OurServicesSection`, `WhyChooseUsSection`). `normalizeWhoWeHelpPage` reads those as sections, and the first save in the editor converts the page.
  - Fields that hold HTML are styled by the `.who-we-help-rich` and `.who-we-help-card-text` rules in `app/globals.css`.
  - The 12 original hand-written pages were migrated with `scripts/who-we-help-pages/` (`extract.mjs` → `who-we-help-pages.seed.json` → `seed.mjs`). **Seed a database before deploying this code against it.** These URLs now exist only as `Page` documents, and a URL requested while its page is missing stays cached as a 404 until the page is saved in the admin or the site is rebuilt.
- `app/(user)/(services)/[slug]/page.js` handles two kinds of slug: service-page links first, then `Page` slugs.
- `LandingPage` (`lib/Model/LandingPage`) is served at `/services/[slug]`. Its `PricingSection.first/second/third` (the UI) map by position to `prices[0..2]` of the `landing-<slug>` service page (what Stripe charges). `lib/landingPricingSync.js` keeps the two in step: saving landing pricing updates the service prices in place, keeping their `_id`s. Saving the service page's packages copies them back. Synced fields: price, package name, and description (`pkgTurnover` ↔ `priceContent`).
- `Blog` posts are written at `/admin/create-blog` and edited at `/admin/view-blogs/edit/<_id>` (`components/Admin/Blogs/BlogEditor.jsx`, TinyMCE). They save through `api/admin/blogs` and `api/admin/blogs/[id]`, which revalidate the post URL (old and new when the slug changes), `/blog` and the sitemap. There is no draft state: a post is public once created.
- `UploadImage` in `actions/blog.js` is the upload action every admin image field uses, and it checks the admin token.
- `Homepage`, `PricingPage` and `Blog` back `/`, `/pricing` and `/blog/[slug]`. The homepage editor (`/admin/homepage/update`, `api/admin/homepage`) shows only fields the homepage renders. The hero heading and image are hard-coded in `components/Home/Subpages/HomeTop.jsx`; the API saves section fields one by one, so stored fields it doesn't show are kept.
- `LocationPage` (`lib/Model/LocationPage`) is served at `/location/[slug]` through `components/Location/LocationTemplate.jsx`. It is edited at `/admin/location-pages` through `api/location-pages`, which revalidates `/location/<slug>` and the sitemap. `app/sitemap.js` lists these pages from the DB. The original JSX pages were migrated with `scripts/location-pages/` (`extract.mjs` → `location-pages.seed.json` → `seed.mjs`).
- `app/sitemap.js` is cached for 12 hours. The admin APIs call `revalidatePath("/sitemap.xml")`, but under `next start` Next 14.2 revalidates only pages on demand, not cached route handlers. A new or removed page can take up to 12 hours to change the sitemap.
- Landing and who-we-help pages are each edited on one screen: `/admin/landing-page/edit?slug=` and `/admin/who-we-help/edit?slug=`. With no slug, the screen creates a new page. They save the whole document through `api/admin/landing-pages/[slug]` and `api/admin/who-we-help-pages/[slug]`. On a who-we-help page the editor adds, removes and reorders the sections, and a hero set to `null` is hidden. Landing sections must never be `null`, because the landing components crash on it. The old step-by-step pages under `/admin/create-page/*` and `/admin/landing-page/<section>` were removed; `next.config.mjs` redirects them to these editors.
- Service pages are edited on one screen at `/admin/service-page/create?page=<link>` (no `page` creates one) through `api/admin/service-pages` and `api/admin/service-pages/[slug]` (GET, PUT, DELETE). The editor sends only the top-level fields that changed. The PUT normalises prices (they must be plain numbers for Stripe) and keeps price and add-on `_id`s. When packages are removed, it pulls them from other pages' `suggestedPackages`. For `landing-` links it copies the prices back to the landing page. DELETE refuses a `landing-` page whose landing page still exists. The ServicePage with no `link` holds the `/pricing` page's checkout prices, and the service list hides it. `/admin/pricing-page/edit` saves through `api/admin/pricing-page`, which updates `PricingPage` and those three prices in place in one transaction. The price `_id`s are hard-coded in `components/Home/Subpages/ChoosePackage/ChoosePackage.jsx`.
- Shared admin editor building blocks live in `components/Admin/shared/`: `editor.jsx` (`useEditorDoc`, `EditorShell`, `EditorSection`), `fields.jsx`, `RichTextField.jsx`, `NewPageForm.jsx`, `PagesTable.jsx` and `PricingTiersEditor.jsx` (the three-package table used by landing pages and the pricing page).
- The `api/location-pages` routes check the admin JWT themselves (`lib/verifyAdminRequest.js`). Do the same in new admin APIs.
- `disabled: true` hides a page. Queries filter with `disabled: { $ne: true }`.
- Images are uploaded to Vercel Blob. The blob host is allow-listed in `next.config.mjs` under `images.remotePatterns`.

## Cart and checkout flow

1. The cart lives in `localStorage` under the keys `price_id` and `addon_id`. These are IDs into `ServicePage.prices` and their add-ons.
2. `POST /api/checkout_sessions` does the following:
   - Loads the selected prices and add-ons from the DB.
   - Creates an `Order` with `payment_status: "pending"` and a 7-digit order number based on a timestamp.
   - Adds a card-processing-fee line, calculated by `calculateFeeAmountGBP`. VAT is currently 0%.
   - Creates a Stripe Checkout session, with `orderNumber` in its metadata.
   - Caveat: the Stripe line items are built from `cartItemsArr`, which the client sends, not from the prices it loaded from the DB.
3. Stripe redirects to `/order-success`. That page reads `/api/stripe-session`, fires conversion pixels once per order (guarded by `sessionStorage`), and clears `localStorage`.
4. The Stripe webhook at `api/webhook/send-order-confirmation-email` does the following:
   - Marks the order `completed`.
   - Saves the customer's name and email on the order.
   - Sends the confirmation emails to the customer and to `ADMIN_EMAIL`. They use the `views/paymentMail.js` template.
5. The webhook at `api/webhook/log-payment-error` saves failed payments to the `Log` model. It uses its own webhook secret.

`actions/order.js` (with the `OrderNumber` counter) and `actions/payment.js` (Square) are left over from the old checkout. Stripe has replaced them.

## Discount bars

A service page, a landing page and the homepage can each show a discount bar: a strip fixed above the header that slides the offer across the screen. It is edited in the "Discount bar" section of each page's editor (`components/Admin/shared/DiscountBarEditor.jsx`) and stored as `discountBar` on `ServicePage`, `LandingPage` and `Homepage` (`lib/Model/discountBarSchema.js`: `enabled`, `text`, `code`, `type` of `percent` or `fixed`, `value`, `endsOn`).

- `lib/discount.js` holds the rules the browser and the server share (amounts in pence, expiry, validation). `publicDiscountBar` is what a page passes to the client; it is `null` when the bar is off, incomplete or ended. `cleanDiscountBar` validates what the admin APIs save.
- `components/DiscountBar/DiscountBar.jsx` renders the bar. A click copies the code and saves it in `localStorage` under `discount_code` (`lib/discountCode.js`). The page's price tags then show the reduced price, and the cart fills the code in and applies it (`components/Cart/DiscountCode.jsx`).
- A code takes money off only the packages of the pages that offer it:
  - a service page: its own prices
  - a landing page: the prices of its `landing-<slug>` service page
  - the homepage: the three main packages (`PRICING_SERVICE_ID` in `lib/constants.js`), which `/pricing` also sells. `/pricing` shows the reduced prices but no bar.
- Pages that share a code share the offer. A fixed amount comes off each covered package, and the discount covers the package price plus its ticked add-ons.
- `quoteDiscount` in `lib/discountServer.js` works out the discount from the prices in the DB. The cart (`POST /api/discount/validate`) and the checkout both call it. The checkout lowers each Stripe line item's `unit_amount` (it uses no Stripe coupons), answers 409 when its figure differs from the one the cart showed, and saves `discountCode`, `discountAmount` and `items[].discount` on the `Order`.
- `endsOn` is the last day the code works, in UK time. Pages are static, so the browser hides a bar that has ended and the server refuses its code.
- The bar pushes the header and the page content down through the `site-header` and `site-content` classes (see the `.discount-bar` rules in `app/globals.css`). Keep those classes on the header and on the content wrapper in `app/(user)/layout.js`.
- Saving the homepage's bar also revalidates `/pricing`.

### Discount codes without a bar

A discount code that customers type into the cart needs no bar. These are made at `/admin/discount-codes` (`components/Admin/DiscountCodes/DiscountCodes.jsx`), saved through `api/admin/discount-codes` and `api/admin/discount-codes/[id]`, and stored in the `DiscountCode` model (`lib/Model/DiscountCode.js`).

- A code has the same `code`, `type`, `value`, `endsOn` and `enabled` fields as a bar, plus `appliesTo` (`all` packages, or `pages`: only the packages of the service pages in `pages`) and a `note` for the admin. `cleanDiscountCode` in `lib/discount.js` validates what is saved.
- `quoteDiscount` looks up both the bars and the `DiscountCode` of the typed name. Where a bar and a code share a name, the bar's discount is used for that page's packages and the code for the others it covers.
- A code's fixed amount comes off the order once (it is used up line by line). A bar's fixed amount comes off each package.
- Pages are static and don't know these codes, so their price tags don't change. The discount shows in the cart.
- The "Used" column counts completed orders by `Order.discountCode`.

## Analytics and traffic source

- `lib/getTrafficSource.js` runs in the browser. It sets the `traffic_source` cookie from:
  - `utm_source` aliases
  - ad click IDs (`gclid`, `fbclid`, `oppref`, and others)
  - the referrer
- The source is always one of `facebook | google | openai | direct`.
- `lib/getServerTrafficSource.js` reads that cookie on the server.
- `AnalyticsTracker` posts each route change to `/api/log-view`, which saves a `PageView` with a `visitor_id` cookie.
- The `QuoteSubmission`, `WaSubmission` and `PageView` models store `source`. Its enum comes from `TRAFFIC_SOURCE_ENUMS` in `lib/constants.js`. **Keep that list in sync with `TRAFFIC_SOURCES` in `getTrafficSource.js`.**
- WhatsApp leads arrive at `api/webhook/whatsapp-lead`, which is authenticated with the `x-api-key` header.
- Quote and contact forms have three checks:
  - a honeypot field (`hidden`)
  - reCAPTCHA v3, checked with `lib/verifyRecaptcha.js`
  - validation of the message text

## Auth caveats

- Admin login (`actions/auth.js`) looks up a `User` by email and password in plain text. It then signs an HS256 JWT that lasts 7 days and stores it in the `token` cookie.
- The middleware only protects `/admin/*` pages. API routes outside `/api/chart` are not covered by its matcher. The `api/admin/*`, `api/location-pages` and `api/orders/*` routes check the token themselves with `lib/verifyAdminRequest.js`; do the same in any new admin API.
- `/api/chart/*` gets CORS headers, but there is no auth check.

## Conventions

- Formatting is set in `.vscode/settings.json`: **tabs**, tab width 4.
- Files are `.js` or `.jsx`.
- Client components need `"use client"`.
- Server actions use `getFormData(formData, ...keys)` from `lib/getFormData.js`.
- Brand orange is `#F27941` on the public site and `#ff7f45` in the admin theme.
- Many files keep old code commented out at the bottom. Leave it alone unless you are asked to clean it up.
