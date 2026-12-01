# ORYVANE Storefront (Demo Store Next.js)

Standalone Next.js 15 (App Router + TypeScript) storefront modeled on Pepe Jeans India (`https://www.pepejeans.in/`), rebranded cleanly as **ORYVANE** (`https://oryvane.vercel.app`, configurable via `NEXT_PUBLIC_SITE_URL`).

## Features & Storefront Routes

- **Home (`/`)**: Hero banner, shop-by-category tiles, featured 8-product grid, Denim Fit Guide CTA, single `<h1>`, editorial SEO blocks, and 4 JSON-LD blocks (`Organization`, alternate `Organization`, `WebSite` with `SearchAction`, `BreadcrumbList`).
- **Collection (`/new-arrivals/men`)**: Category filters (`All`, `Jeans`, `Shirts`, `T-Shirts`, `Jackets`, `Trousers`), sort controls, 12-per-page pagination (`?page=2` self-canonical `index,follow`, filter queries canonicalized to `/new-arrivals/men` with `noindex, follow`), editorial prose, interactive FAQ accordion, and 4 JSON-LD blocks (`Organization`, `ItemList`, `BreadcrumbList`, `FAQPage`).
- **20 Product Detail Pages (`/<slug>/<ean>.html` + `/<master_slug>/<mpn>.html`)**: Colour swatches, size selector with out-of-stock states (`disabled`), MRP strike-through + sale pricing + savings badge, `in`/`cm` size chart tabs, interactive accordions (`Product Description`, `Delivery & Returns`, `Specifications`, `Manufacturer Info`), server-rendered `#pdp-lazy` recommendations (`You may also like`, `Complete the look`), `og:*` product meta tags, and `Organization` + `Product` JSON-LD.
- **9 Policy & Fit Guide Pages**: `/deliveries-and-returns.html`, `/Terms-and-Conditions-exchange.html`, `/privacy-policy.html`, `/terms-and-conditions.html`, `/contact-us.html`, `/faq.html` (27 interactive FAQ accordions), `/all-about-the-fit` (5 fit banners), `/about-us.html`, `/cookie-policy.html`.
- **Cart, Demo Checkout & Search**: `/cart`, `/checkout` (instant demo checkout — no real card processing), `/order-confirmation`, `/search/?q=...`, and storefront `404` (`not-found.tsx`).
- **Site-Level Files**: `/robots.txt`, `/llms.txt`, `/sitemap.xml` (301/308 permanent redirect to `/sitemap_index.xml`), `/sitemap_index.xml`, and 5 child sitemaps (`sitemap_0-product.xml` .. `sitemap_4.xml`).

## Directory Layout

- `src/` — Next.js App Router pages, components, catalog loaders, and SEO/JSON-LD builders.
- `public/images/` — Local copies of source product galleries, colour swatches, size chart diagrams, and home/fit banners (`logo.svg`, `logo.png`, `favicon.ico`).
- `catalog/` — `products.json` (20 PDPs), `policies.json` (9 policy/guide pages), `site.json` (home + collection data), and `image_manifest.json`.
- `source/` — Original Section 2 captures (`pages/`), extracted audits (`audit/01.json`–`31.json`), `sources.csv`, `site/` files, and `TECHNICAL_SEO.md`.
- `scripts/` — Capture, extraction, asset/catalog builders, and `compare.py` parity verification script.
- `COMPARE_REPORT.md` — Verification report comparing rendered Store 2 HTML against `source/audit/01..31.json` and Schema.org requirements.

## Running Locally

```powershell
# 1. Install dependencies & build
npm install
npm run build

# 2. Start production server
npx next start -p 3099

# 3. Run full parity & Schema.org verification against running server
python .\scripts\compare.py --base-url http://127.0.0.1:3099
```
