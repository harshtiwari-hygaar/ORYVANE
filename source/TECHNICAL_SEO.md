# Technical SEO Specification — Pepe Jeans India → `ORYVANE` (Next.js App Router)

**Source store:** `https://www.pepejeans.in/` (Salesforce Commerce Cloud / SFCC `Sites-MIRAI-Site` behind Cloudflare)  
**Target platform:** Next.js (App Router, TypeScript), server-rendered from `catalog/products.json`  
**Brand placeholder:** `ORYVANE` (pending operator confirmation)  
**Domain placeholder:** `oryvane.vercel.app (configurable via NEXT_PUBLIC_SITE_URL)` (pending operator confirmation)  
**Image directive (operator override):** Reuse exact source image URLs, ordering, and `alt` text patterns (brand-swapped where brand appears); do **not** generate AI images or image prompts.  
**Captured dataset:** 31 pages (`01`–`20` PDPs, `21` collection, `22` home, `23`–`31` policies/guides) + site-level files in `source/site/`.

---

## 1. Feasibility & Compatibility Matrix (Next.js App Router)

Every observed source SEO pattern is marked below with Next.js App Router reproducibility: **exact**, **partly**, or **not at all**, with reasons and Section 2.5 / Section 4.4 notes.

| Area | Source Pattern (`www.pepejeans.in`) | Next.js Status | Notes / Implementation Rule |
|---|---|---|---|
| **PDP URL structure** | `/<slug>/<13-digit-ean>.html` on collection/live PDPs (e.g., `/men-raw-stretchable-bootcut-jeans/8905875869849.html`), plus master `ProductGroup` URL `/<slug>/<mpn>.html` (e.g., `/men-raw-stretchable-bootcut-jeans/PM2086340AA02.html`) | **exact** | App Router supports dynamic catch-all/segment routes ending in `.html` (e.g. `app/[slug]/[id]/page.tsx`) matching `sources.csv` 1:1. |
| **Collection URL structure** | `/new-arrivals/men` (extensionless, no trailing slash); infinite scroll mutates browser URL to `?page=2`, `?page=3`; `?page=2` self-canonicalizes with `index,follow`, while `?sz=` / `?start=` slices canonicalize to `/new-arrivals/men` with `noindex, follow` | **exact** | App Router renders `/new-arrivals/men` (`index,follow`) and preserves exact `?page=N` / `?sz=` / `?start=` canonical & robots rules per `source/site/collection_canonical_probe.json`. |
| **Home URL** | `/` (trailing slash at root) | **exact** | `app/page.tsx` with canonical `https://oryvane.vercel.app/`. |
| **Policy & guide URLs** | Mixed pattern: `.html` for content assets (`/deliveries-and-returns.html`, `/Terms-and-Conditions-exchange.html`, `/privacy-policy.html`, `/terms-and-conditions.html`, `/contact-us.html`, `/faq.html`, `/about-us.html`, `/cookie-policy.html`), extensionless `/all-about-the-fit` for category-style fit guide | **exact** | Next.js routes reproduce exact paths including `.html` suffixes and exact casing (`Terms-and-Conditions-exchange.html`). |
| **Trailing slash redirects / 404** | Non-existent URLs return HTTP `404` directly (no redirect) with `<title>Sites-MIRAI-Site</title>`, no canonical, no `meta robots` | **exact** | Configure `trailingSlash: false` in `next.config` (with explicit 301 redirect if trailing slash is hit on non-root URLs) and `not-found.tsx` returning HTTP `404` + `noindex`. |
| **`<html lang>` & charset** | `<html lang="en">`, `<meta charset="UTF-8">`, `x-ua-compatible`, `viewport` | **exact** | Set `<html lang="en">` in root `layout.tsx` and Next.js Metadata API viewport. |
| **`<title>` & `<meta description>`** | Dynamic per page type (details in §2) | **exact** | Next.js `generateMetadata()` outputs identical title/description formulas with `Pepe Jeans` / `Pepe Jeans India` / `Pepe Jeans London` → `ORYVANE`. |
| **`<meta name="robots">`** | `index, follow` on PDPs; `index,follow` on Home/Collection/Fit Guide; **absent** on static policy pages (`23`–`28`, `30`–`31`) | **exact** | Match per-page-type presence/value via `metadata.robots`. |
| **`<meta name="keywords">`** | Present on all pages (`Pepe Jeans London new collection. Discover the latest trends...`) | **exact** | Emitted via `metadata.keywords` (brand-swapped to `ORYVANE`). |
| **Canonical & `hreflang`** | Self-referencing `<link rel="canonical">` + `<link rel="alternate" hreflang="x-default" href="...">` on all 200 OK pages | **exact** | Emitted in `generateMetadata().alternates` pointing to `https://oryvane.vercel.app/...`. |
| **Open Graph (`og:*`)** | Full `og:*` + `og:price:amount` / `og:price:currency` on PDPs; partial/quirky on Collection & Fit Guide; `og:url` only on Home; absent on policy pages | **exact** | Next.js `metadata.openGraph` + custom `other` meta tags reproduce `og:price:amount` and `og:price:currency` cleanly. |
| **Twitter Card tags** | Absent (`0` `twitter:*` tags across all 31 source pages) | **exact** | Omit `twitter:*` tags to match source parity (or optionally add only if requested). |
| **Favicons & Resource Hints** | 6 `<link rel="icon">` entries (`16x16`..`196x196`), Google Fonts `preconnect` (`Lato`), CDN `dns-prefetch` | **exact** | Served cleanly via `metadata.icons` and `<head>` links; drop third-party tracker preconnects (`moengage`, `gokwik`). |
| **Verification meta tags** | `google-site-verification`, `facebook-domain-verification` on source | **not at all** | Intentionally omitted per Section 2.5 ("Remove, don't copy"). |
| **JSON-LD: `Organization`, `WebSite`, `BreadcrumbList`, `ItemList`, `FAQPage`** | Valid JSON-LD blocks emitted in `<head>` (and `FAQPage` in `<body>` on collection) | **exact** | Emitted server-side in identical order; `sameAs` removed per Section 2.5; brand/domain swapped. |
| **JSON-LD: `Product` (PDP)** | Source emits 1 `Product` block (with nested `Brand`, `ProductGroup` via `isVariantOf`, `Offer`) — **BUG on 17/20 source PDPs:** external review plugin appends trailing `,"aggregateRating":{...}` *outside* closing `}`, breaking `JSON.parse` | **partly** | Next.js reproduces the exact valid `Product` schema shape, nesting, and block order, **fixes the malformed trailing syntax**, and **removes `gtin13` and `aggregateRating`** per Section 2.5. |
| **Microdata (`itemprop="image"`)** | `<img itemprop="image" ...>` on PDP gallery & product tile images (0 `itemscope`/`itemtype`, 0 RDFa) | **exact** | Include `itemProp="image"` on PDP gallery `<img>` elements to match raw microdata count. |
| **Analytics / Data Layers (`GTM-KBGXWM3`, `CQuotient`, `dw.ac`, `Shopflo`, `MoEngage`, `Snapmint`)** | `window.dataLayer`, `reqCustomDataLayer`, SFCC `CQuotient`, `dw.ac`, `Gokwik`, `MoEngage`, `Snapmint` | **not at all** | Intentionally omitted per Section 6 ("No tracking scripts, analytics, SEO apps or extra integrations"). |
| **HTTP headers (`Cache-Control`, `X-Content-Type-Options`, `CSP`, `X-Robots-Tag`, `Link`)** | `X-Robots-Tag` absent; `Link` header absent; `X-Content-Type-Options: nosniff`; SFCC sets `Cache-Control: no-cache, no-store, must-revalidate` + `dw*` session cookies | **partly** | Next.js on Vercel sets `X-Content-Type-Options: nosniff` and serves cacheable SSR/ISR responses (avoiding SFCC's `no-store` session penalty while keeping dynamic freshness). |
| **PDP Accordions, Attributes & Size Charts** | `#productAccordian` (`Product Description`, `Product Details`, optional `Model Fit Details`, optional `Care`, `Composition`, `Additional Details`) + embedded IN/CM size chart tables | **exact** | All prose, bullet lists, tags, attributes, and dual IN/CM tables rendered directly in server HTML (Section 4.4). |
| **JS-only lazy sections (`#pdp-lazy` recommendations, Home UGC/cards, Collection pages 2+)** | Loaded client-side via Einstein/AJAX in source (`+1,221` to `+1,630` chars on PDPs; `+3,067` chars on collection; `+449` chars on home) | **partly** (upgraded) | Per Section 4.4, Store 2 renders related products (`You may also like`, `Complete the look`), homepage blocks, and accessible accordion content **directly in server HTML** so crawlers see them without JS. |
| **Variant selection mechanism** | Colour swatches & size buttons fire AJAX to `/product/?dwvar_<mpn>_color=...&dwvar_<mpn>_size=...&pid=<mpn>&quantity=1`; each colour also has its own `<slug>/<ean>.html` URL | **partly** | Colour swatches navigate cleanly between sibling `<slug>/<ean>.html` routes (or `?color=&size=` state with canonical pointing to selected colour SKU URL), without SFCC `/on/demandware.store` or `/product/?dwvar_` endpoints. |
| **Images (`src`, `alt`, lazy loading)** | Primary image `loading="eager"`, gallery images `2..N` `loading="lazy"`, no `srcset`/`sizes`, no `width`/`height` attrs on `<img>` | **exact** | Plain `<img>` (or `next/image` unoptimized) preserving exact source URLs, gallery order, `loading` pattern, and brand-swapped `alt` text. |
| **Site files (`robots.txt`, sitemaps, `llms.txt`)** | `robots.txt` points to `sitemap_index.xml`; `/sitemap.xml` returns `404`; 5 child sitemaps; `/llms.txt` 301-redirects to `/s/MIRAI/llm/` returning `<pre>` HTML | **partly** (cleaned) | Serve `robots.txt` + `sitemap_index.xml` + 5 child sitemaps matching structure (plus optional `/sitemap.xml` redirect or 404 decision), and serve clean `text/plain` `/llms.txt` without SFCC's `/s/MIRAI/llm/` HTML wrapper bug. |

---

## 2. URL Patterns, Redirects, Canonicals & 404 Behavior

### 2.1 Observed URL Inventory (`source/sources.csv`)
- **PDPs (`01`–`20`):**
  - Pattern: `https://www.pepejeans.in/<kebab-case-product-slug>/<13-digit-ean>.html`
  - Examples:
    - `/men-raw-stretchable-bootcut-jeans/8905875869849.html` (`01`, Jeans)
    - `/men-yellow-solid-long-sleeve-shirt/8905875714132.html` (`05`, Shirt, 6 colours)
    - `/men-sky-blue-regular-fit-polo/8905875576709.html` (`12`, Polo, full-price ₹1,999)
    - `/men-black-all-over-print-quilted-puffer-jacket/8905875534792.html` (`13`, Jacket)
    - `/men-khaki-mid-rise-straight-fit-chinos/8905875545361.html` (`17`, Chinos/Trouser)
  - Note on Master vs Variant URLs: `sitemap_0-product.xml` indexes master `ProductGroup` URLs (`/<slug>/<mpn>.html`, e.g., `.../PM2100070.html`), whereas collection tiles link to colour-variant EAN URLs (`/<slug>/<13-digit-ean>.html`, e.g., `.../8905875545361.html`). Both return `200 OK` with self-referencing `<link rel="canonical">`. The EAN PDP links up to the master via JSON-LD `isVariantOf` (`@type: ProductGroup`).
  - Trailing slash: None on `.html` or extensionless category/fit URLs; `/` only on root homepage.
- **Collection (`21`):** `https://www.pepejeans.in/new-arrivals/men` (extensionless, lowercase; `361` unique products total, with **all 20 selected PDPs (`01`–`20`) verified present** inside `source/site/collection_canonical_probe.json`).
  - Pagination, infinite scroll & canonical probe (`source/site/collection_canonical_probe.json`):
    - Base `/new-arrivals/men`: `200 OK`, `12` initial SSR tiles, `canonical` = `https://www.pepejeans.in/new-arrivals/men`, `meta robots` = `index,follow`.
    - Infinite scroll: scrolling fires AJAX to `/search/grid/?cgid=new-arrival-mens&start=12&sz=12` (and `24`, `36`, ...) and updates browser URL via `history.pushState` to `?page=2`, `?page=3` (`36` tiles in `21.rendered.html`).
    - Direct `?page=2`: `200 OK`, `12` tiles, **self-referencing canonical** (`https://www.pepejeans.in/new-arrivals/men?page=2`), `meta robots` = `index,follow`.
    - Slice params (`?sz=60`, `?start=60&sz=60` .. `?start=360&sz=60`, `?sz=200`): `200 OK`, **canonicalize to base** `https://www.pepejeans.in/new-arrivals/men`, and switch `meta robots` to **`noindex, follow`**.
    - Facet/filter & sort links observed in `21.html` DOM (`/search/show/?cgid=new-arrival-mens&prefn1=pjProductCategory&prefv1=...`, `/search/grid/?cgid=...&srule=...`) are disallowed in `robots.txt` (`/*?cgid=*`, `/*?prefn1=*`, `/?*srule=*`) and were not fetched.
- **Home (`22`):** `https://www.pepejeans.in/`
- **Policy & Guide pages (`23`–`31`):**
  - `23`: `/deliveries-and-returns.html`
  - `24`: `/Terms-and-Conditions-exchange.html` *(mixed-case filename in source)*
  - `25`: `/privacy-policy.html`
  - `26`: `/terms-and-conditions.html`
  - `27`: `/contact-us.html`
  - `28`: `/faq.html`
  - `29`: `/all-about-the-fit` *(extensionless fit guide page)*
  - `30`: `/about-us.html`
  - `31`: `/cookie-policy.html`
  - *(Note: Individual category size charts are also served as JSON fragments at `/sizechart/?cid=size-chart-men-...`, while full HTML tables are already embedded in each PDP.)*
- **404 behavior (`source/site/404_probe.html`):**
  - Probing `/non-existent-page-audit-404-check` returned HTTP `404` directly (no redirect), `Content-Type: text/html;charset=UTF-8`, `<title>Sites-MIRAI-Site</title>`, empty `<meta name="robots">` and no canonical. Store 2 should return HTTP `404` directly with a branded `404` page title (`Page Not Found | ORYVANE`) and `noindex, nofollow`.

---

## 3. Full Head Tag Inventory

### 3.1 Common Head Tags (All Pages)
- `<html lang="en">`
- `<meta charset="UTF-8">`
- `<meta http-equiv="x-ua-compatible" content="ie=edge">`
- `<meta name="viewport" content="width=device-width, initial-scale=1">`
- `<link rel="canonical" href="https://oryvane.vercel.app<path>">`
- `<link rel="alternate" hreflang="x-default" href="https://oryvane.vercel.app<path>">`
- Favicons: 6 `<link rel="icon" type="image/x-icon" sizes="...">` (`196x196`, `96x96`, `32x32`, `16x16`, `128x128`, `48x48`) — no `manifest` or `theme-color` meta tag in source.
- Resource hints: `preconnect` to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`Lato` 300/400/700/900). *(Omit MoEngage/Gokwik tracker preconnects and remove `google-site-verification` & `facebook-domain-verification` per §2.5.)*

### 3.2 Page-Type Head Differences

| Tag | PDP (`01`–`20`) | Collection (`21`) | Home (`22`) | Fit Guide (`29`) | Policy (`23`–`28`, `30`–`31`) |
|---|---|---|---|---|---|
| `<title>` | `{Name} \| ORYVANE` | `New Arrivals for Men \| ... \| ORYVANE!` | `Buy Latest Fashion For Men, Women and Kids \| ORYVANE` | `All About The Fit` | `{Page Title} \| ORYVANE` *(except `24`: `Terms-and-Conditions-exchange`)* |
| `meta[name="description"]` | `Buy {Name} online at ORYVANE. Discover a great selection of {SubCat} clothing online.` | Custom collection description (`ORYVANE`) | Custom homepage description (`ORYVANE`) | `Shop a great selection of All About The Fit` | Generic fallback (`ORYVANE new collection...`) or page-specific |
| `meta[name="robots"]` | `index, follow` | `index,follow` | `index,follow` | `index,follow` | **Absent** |
| `meta[name="keywords"]` | Present (brand-swapped) | Present | Present | Present | Present |
| `og:type` | `product` | Absent | Absent | Absent | Absent |
| `og:site_name` | `ORYVANE` | Absent | Absent | Absent | Absent |
| `og:title` | `{Name} \| ORYVANE` | `{Title} online \| ORYVANE` | Absent | `Buy All About The Fit online \| ORYVANE` | Absent |
| `og:description` | `Buy {Name} online at ORYVANE. Discover a great selection of online.` | `{Desc} online \| ORYVANE` | Absent | `Shop a great selection of All About The Fit online \| ORYVANE` | Absent |
| `og:url` | Canonical PDP URL | Canonical Collection URL | Root URL | Canonical Fit Guide URL | Absent |
| `og:price:amount` | `"2209.00"` (2-decimal string) | Absent | Absent | Absent | Absent |
| `og:price:currency` | `"INR"` | Absent | Absent | Absent | Absent |
| `og:image` | Absent on PDPs | Present in source *(contains keyword text bug! Fix or match carefully)* | Absent | Absent | Absent |
| `twitter:*` | Absent | Absent | Absent | Absent | Absent |

---

## 4. Exact Cleaned JSON-LD Schemas (Section 2.4 & 2.5)

**Source findings across the 31 pages:**
- Every page has `<script type="application/ld+json">` for `Organization` in `<head>`.
- **Home (`22`)** emits **4** `<head>` blocks: `Organization` (with `ContactPoint`), `Organization` (with `alternateName`), `WebSite` (with `SearchAction`), `BreadcrumbList`.
- **Collection (`21`)** emits **4** blocks: `Organization`, `ItemList` (12 initial `ListItem` URLs), `BreadcrumbList` (`<head>`), and `FAQPage` (`<body>`).
- **PDPs (`01`–`20`)** emit **2** blocks: `Organization` (`<head>`) and `Product` (`<body>`). **17 of 20 captured PDPs (`01, 03, 05–15, 17–20`) fail strict `JSON.parse`** on live `pepejeans.in` because a third-party review widget appends `,"aggregateRating": {...}` *after* the closing `}` of the `Product` object (`02, 04, 16` have 0 reviews and parse cleanly). Store 2 emits **valid** JSON and strips `gtin13`, `aggregateRating`, `Review`, and `sameAs` per Section 2.5.
- **Policies (`23`–`28`, `30`–`31`)** emit **1** `<head>` block (`Organization`). **Fit Guide (`29`)** emits **2** `<head>` blocks (`Organization`, `BreadcrumbList`).

### 4.1 Cleaned PDP JSON-LD Example (Block 1 + Block 2, based on `01` / `05`)
```json
// Block 1 (<head>): Organization
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "ORYVANE",
  "url": "https://oryvane.vercel.app/",
  "logo": "https://oryvane.vercel.app/logo.png",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "18002030543",
    "contactType": "customer service",
    "contactOption": "TollFree",
    "areaServed": "IN"
  }
}
```
```json
// Block 2 (<body>): Product (gtin13 & aggregateRating removed; trailing syntax error fixed)
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Men Raw Stretchable Bootcut Jeans",
  "url": "https://oryvane.vercel.app/men-raw-stretchable-bootcut-jeans/8905875869849.html",
  "image": [
    "https://oryvane.vercel.app/images/products/8905875869849/8905875869849-9.jpg",
    "https://oryvane.vercel.app/images/products/8905875869849/8905875869849-10.jpg"
  ],
  "description": "Designed for versatile everyday wear, these men’s raw wash bootcut jeans combine a modern bootcut silhouette with stretchable comfort for effortless movement...",
  "brand": {
    "@type": "Brand",
    "name": "ORYVANE"
  },
  "sku": "PM2086340AA0200030",
  "size": "30",
  "mpn": "PM2086340AA02",
  "isVariantOf": {
    "@type": "ProductGroup",
    "productGroupID": "PM2086340AA02",
    "name": "Men Raw Stretchable Bootcut Jeans",
    "url": "https://oryvane.vercel.app/men-raw-stretchable-bootcut-jeans/PM2086340AA02.html"
  },
  "offers": {
    "@type": "Offer",
    "url": "https://oryvane.vercel.app/men-raw-stretchable-bootcut-jeans/8905875869849.html",
    "priceCurrency": "INR",
    "price": "2209.00",
    "availability": "https://schema.org/InStock"
  }
}
```
*(Note: When all sizes of a colour are out of stock, set `offers.availability` to `"https://schema.org/OutOfStock"`; otherwise `"https://schema.org/InStock"` for the selected/default in-stock variant. Source images are downloaded locally into `public/images/products/<ean>/` and served from `ORYVANE`'s configurable `NEXT_PUBLIC_SITE_URL` domain.)*

### 4.2 Cleaned Home JSON-LD Example (`22`, Blocks 1–4 in `<head>`)
Block 1 (`Organization` with `ContactPoint` as in §4.1), followed by:
```json
// Block 2 (<head>): Organization (alternateName)
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "ORYVANE",
  "alternateName": "Denim Jeans, Clothing for Men, Clothing for women, Jeans for Men, Jeans for Women, Shirts, T-Shirts, Jackets,",
  "url": "https://oryvane.vercel.app/",
  "logo": "https://oryvane.vercel.app/logo.png"
}
```
```json
// Block 3 (<head>): WebSite + SearchAction
{
  "@context": "https://schema.org/",
  "@type": "WebSite",
  "name": "ORYVANE",
  "url": "https://oryvane.vercel.app/",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://oryvane.vercel.app/search/?q={search_term_string}",
    "query-input": "required name=search_term_string"
  }
}
```
```json
// Block 4 (<head>): BreadcrumbList
{
  "@context": "https://schema.org/",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": "1",
      "name": "Home",
      "item": "https://oryvane.vercel.app/"
    }
  ]
}
```

### 4.3 Cleaned Collection JSON-LD Example (`21`, Blocks 1–4)
Block 1 (`Organization`), followed by:
```json
// Block 2 (<head>): ItemList (first 12 products matching initial SSR grid)
{
  "@context": "https://schema.org/",
  "@type": "ItemList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "url": "https://oryvane.vercel.app/men-raw-stretchable-bootcut-jeans/8905875869849.html"
    }
  ]
}
```
```json
// Block 3 (<head>): BreadcrumbList
{
  "@context": "https://schema.org/",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": "1", "name": "Home", "item": "https://oryvane.vercel.app/" },
    { "@type": "ListItem", "position": "2", "name": "New Arrivals", "item": "https://oryvane.vercel.app/new-arrivals" },
    { "@type": "ListItem", "position": "3", "name": "Men", "item": "https://oryvane.vercel.app/new-arrivals/men" }
  ]
}
```
```json
// Block 4 (<body>): FAQPage
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What are the latest new clothes for men trending right now?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Answer: Relaxed silhouettes are leading most categories right now..."
      }
    }
  ]
}
```

### 4.4 Cleaned Policy / Fit Guide JSON-LD (`23`–`31`)
- Policy pages (`23`–`28`, `30`–`31`): Block 1 (`Organization`) only.
- Fit Guide (`29`): Block 1 (`Organization`) + Block 2 (`BreadcrumbList`: Home → `All About The Fit`).

---

## 5. Content Structure, Headings, Attributes & Variants

### 5.1 Heading Hierarchy (`H1`–`H3`)
- **PDP (`01`–`20`):**
  - **One `<h1>`:** `<h1 class="product-name">{Product Title}</h1>`
  - **`<h2>`:** `MENS ... - SIZE CHART` (size chart modal/collapsible heading), `My Review` (omit review modal in clean build per §2.5), `ORYVANE Newsletter` (footer)
  - **`<h3>`:** Price display (`₹3,399`, `₹2,209` — repeated for mobile/desktop layouts), Accordion headings (`Product Description`, `Product Details`, `Model Fit Details`, `Care`, `Composition`, `Additional Details`), JS-injected recommendation headings (`You may also like`, `Complete the look`, plus each recommended card's `<h3>` title).
- **Collection (`21`):** One `<h1>` (`New Arrivals for Men`), filter/SEO `<h2>` blocks, product tile `<h3>` names, footer `<h2>` (`ORYVANE Newsletter`).
- **Home (`22`):** One `<h1>` (`Shop the latest Jeans For Men & Women Online at ORYVANE.` inside the lower SEO text section, after `<h3>` SEO subheadings and `<h3>` community/card headings), footer `<h2>`.
- **Policy pages (`23`–`31`):** One `<h1>` per page (`DELIVERIES AND RETURNS`, `Privacy Policy`, `TERMS OF USE`, `How can we help you?`, `FAQs`, `Jeans Fit Guide` inside `#footercontent` on `29`, `ORYVANE` [swapped from `Pepe Jeans London` on `30`], `COOKIES, TRACKING AND ADVERTISING`) — **except `24` (`Terms-and-Conditions-exchange.html`) which has `0` `<h1>` tags in source** (keep exact or document if promoting section heading).

### 5.2 PDP Section Order & Attributes
1. Breadcrumb trail (`Men` → `Jeans`/`Clothing` → `<Subcategory>` → `<Product Title>`)
2. Product gallery (`.primary-images`, `5`–`10` `<img>` tags with `itemprop="image"`)
3. Brand / Badges (`new`, `bestseller`), SKU/EAN (`8905875869849`), `<h1>` title, MRP + Sale Price + Discount (`-%`) + tax label
4. Colour swatches (`1` to `9` options across captured PDPs, e.g. `05` has 6, `11` has 9)
5. Size selector (`28`–`42` for Jeans/Chinos/Cargos; `S`–`XXXL` for Shirts/T-Shirts/Jackets/Sweatpants) + `Size Guide` modal trigger (containing IN & CM `<table class="sizecharttable">` tabs)
6. Quantity / Add to Cart / Buy Now / Wishlist actions
7. Delivery PIN checker & delivery window (`Free delivery by 3 - 5 days`)
8. `#productAccordian` (`.product-details-info` accordion rows):
   - `Product Description` (prose + optional `Key features:` `•` bullets — present in `20/20` PDPs, expanded by default)
   - `Product Details` (`<ul><li>` attribute tags: fit, rise, stretch, collar, sleeve, pocket, closure — `20/20`)
   - `Model Fit Details` (`Model Height ..., Wearing Size ...` — `15/20`)
   - `Care` (washing/care instructions — `19/20`, absent on `09`)
   - `Composition` (fabric blend, e.g. `99% COTTON, 1% ELASTANE` — `20/20`)
   - `Additional Details` (`Country of Origin`, `Manufactured by`, `Marketed by` — `20/20`)
9. Recommendations (`#pdp-lazy`: `You may also like`, `Complete the look`)

### 5.3 Images & Alt Text Pattern
- Gallery image counts across `01`–`20`: `5`–`10` images per product (`8`–`9` for jeans/shirts, `6`–`10` for t-shirts, `6` for jackets, `5` for chinos/cargos/sweatpants).
- CDN URL format: `/on/demandware.static/-/Sites-masterCatalog_Pepe/default/dw<hash>/<bottoms|tops>/<ean>-<9..25>.jpg` (or `.JPG` uppercase extension on some items like `12`).
- First image uses `loading="eager"`, subsequent gallery images use `loading="lazy"`; no `srcset` or `sizes` attributes.
- Alt text pattern: `"{Product Title}, , large image number {0..N-1}"` (no brand name in most titles, swap if present).

---

## 6. Raw vs JS-Rendered Diffs & Section 4.4 Next.js SSR Plan

Observed differences between `NN.html` (raw HTTP) and `NN.rendered.html` (Playwright):
1. **PDP (`01`–`20`, `+1,221` to `+1,630` chars):**
   - `#pdp-lazy` is **empty in raw HTML**; client-side JS fetches and injects `You may also like` (10 product tiles) and `Complete the look` (1–2 product tiles), adding `10`–`12` `<h3>` headings and `10`–`12` `<img itemprop="image">` tags (`microdata_itemprop_count` jumps from `2*imgs` to `20..32`).
   - Snapmint EMI widget (`serta-buyonemi.png`, EMI text) and `Best price` coupon modal text are injected by JS.
   - Accordion panels (`Product Details`, `Model Fit Details`, `Care`, `Composition`, `Additional Details`) are **already present in raw HTML** (`collapse`) and visually expand on click (`collapse show`).
   - **Store 2 (Next.js §4.4):** Render `#pdp-lazy` related products (`You may also like` and `Complete the look`) **directly in server HTML** (SSR) so AI crawlers and raw HTML bots receive full internal product linking without JS. Keep all accordion contents in SSR HTML as well.
2. **Collection (`21`, `+3,067` chars):**
   - Raw HTML renders `12` `.product-tile` items; Playwright scroll triggers SFCC infinite scroll (`/search/grid/?cgid=new-arrival-mens&start=...&sz=12`), increasing rendered tiles to `36` (`?page=3`).
   - **Store 2 (Next.js §4.4):** Render initial server-side page cleanly (`12` tiles) with real SSR `<a href>` pagination links (`?page=N`, self-canonical + `index,follow`) and optional `?sz=` / `?start=` views (`canonical` to base `/new-arrivals/men`, `noindex, follow`), reproducing `collection_canonical_probe.json` while keeping all products crawlable in raw HTML.
3. **Home (`22`, `+449` chars):**
   - `Styled by Our Community` UGC carousel and featured product cards (`Chinox Black Mid Rise Skinny Fit Jeans`, `Vapour Ocean Blue Mid Rise Slim Fit Jeans`) are injected by JS.
   - **Store 2 (Next.js §4.4):** Render featured product sections in server HTML.
4. **Policies & Guides (`23`–`31`, `0` chars diff on `23`–`28`/`30`–`31`; `+14` chars in `#maincontent` on `29`):**
   - Policy copy (`23`–`27`, `30`–`31`) is 100% present in raw HTML.
   - FAQ (`28`, `/faq.html`): All `27` `.accordion-block` FAQ items (`h4.accord-title` + `.accord-content`) are present in raw HTML with `d-none` on `.accord-content` and expand on click (`d-none` removed in `28.rendered.html`). **Store 2 (Next.js §4.4)** renders FAQ questions and answers directly in accessible SSR HTML.
   - Fit Guide (`29`, `/all-about-the-fit`): Both the 5 WebP banners inside `#maincontent` and `<h1 class="lower-header">Jeans Fit Guide</h1>` (inside `#footercontent`) are **already present in raw HTML (`29.html`)**. The `+14` chars in `#maincontent` of `29.rendered.html` are the 5 Owl Carousel navigation arrow pairs (`'‹› ‹› ‹› ‹› ‹›'`) injected by JS; **Store 2 renders the `<h1>` inside main content directly in SSR HTML**.

---

## 7. Site-Level Files (`source/site/`)

- **`robots.txt` (`200 OK`, `1,362` bytes):** Allows `/`, PDPs, categories, and policies; disallows `*/filter/*/*`, `*/filter/*?*`, `/on/demandware.store/`, `*/account*`, `*/checkout`, `*/cart`, `*/wishlist`, `/*?cgid=*`, `/?*srule=*`, `/search?q=*`, `/search/?q=`, `/search/grid/?q=`, `/*?prefn1=*`, `/*prefv*`, `/*prefn*`, `/*pmax`, `/*pmin`, `/Account-*`, `/Cart-Show`, `/Search-Show`, `/Wishlist-*`, `/Stores-Find`, etc. Declares `Sitemap: https://www.pepejeans.in/sitemap_index.xml`.
  - **Next.js (`exact`):** Serve `app/robots.ts` (or `public/robots.txt`) reproducing these rules and pointing to `https://oryvane.vercel.app/sitemap_index.xml`.
- **`sitemap.xml` vs `sitemap_index.xml`:**
  - `/sitemap.xml` returns **`404`** (`0` bytes) on source; Store 2 (`ORYVANE`) adds a `301` redirect `/sitemap.xml` → `/sitemap_index.xml` while serving `/sitemap_index.xml` and all 5 child sitemaps.
  - `/sitemap_index.xml` returns **`200 OK`** (`870` bytes) listing 5 child sitemaps (all with `<lastmod>`):
    1. `sitemap_0-product.xml` (`751` `<url>` entries, `<lastmod>`, `<changefreq>daily</changefreq>`, `<priority>0.8</priority>`, `/<slug>/<mpn>.html`)
    2. `sitemap_1-image.xml` (`751` `<url>` entries, `<image:image>` with `<image:loc>`, `<image:caption>`, `<image:title>`)
    3. `sitemap_2-category.xml` (`809` `<url>` entries, `<lastmod>`, `<changefreq>daily</changefreq>`, `<priority>0.9</priority>`)
    4. `sitemap_3-content.xml` (`4` `<url>` entries: `about-us.html`, `custom-studio.html`, `faq.html`, `newsletter.html`, `<priority>0.5</priority>`)
    5. `sitemap_4.xml` (`1` `<url>` entry: `/` homepage, `<changefreq>daily</changefreq>`, `<priority>1.0</priority>`)
  - **Next.js (`exact`):** Implement route handlers for `/sitemap_index.xml`, `/sitemap_0-product.xml`, `/sitemap_1-image.xml`, `/sitemap_2-category.xml`, `/sitemap_3-content.xml`, and `/sitemap_4.xml` matching this exact XML schema and domain swap.
- **`llms.txt`:**
  - Requesting `/llms.txt` issues a `301` redirect to `/s/MIRAI/llm/` (`Content-Type: text/html;charset=UTF-8`) wrapping `robots.txt`-style rules in `<pre># llm.txt for https://www.pepejeans.in/ ...</pre>`. (`/llms-full.txt` returns `404`.)
  - **Next.js (`partly` / improved):** Serve clean `text/plain` at `/llms.txt` directly (200 OK, no 301 to HTML `<pre>`) pointing to `https://oryvane.vercel.app/sitemap_index.xml`.
