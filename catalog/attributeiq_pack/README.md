# AttributeIQ delivery pack v4

Made 10 Dec 2026 for ORYVANE. 5 approved product(s).

## What this is
Product details your team approved in AttributeIQ, ready to add to your website so that AI shopping
assistants (ChatGPT, Gemini, Perplexity, Copilot) and search engines can read them. Nothing here
changes your product title, description, images, price or layout: you add a details block (closed
rows, or one link that opens them), a hidden product summary, and the page's SEO title and description.

## For marketing teams
1. `csv/seo_meta.csv` has the SEO title and meta description per product.
   - Shopify, WooCommerce and most platforms: paste them into the SEO fields (bulk editor or CSV import).
   - Custom or headless sites (Next.js, React, others): give the file to your developer; they set the
     page's `<title>` and `<meta name="description">` from it (see below).
2. Give this whole folder to your web developer with the section below.
3. When it's live, open AttributeIQ → the product → "Check live page". We confirm what AI assistants
   can now read.
4. `client_input_needed.csv` lists questions only you can answer (warranty, dimensions…).
   Answer them in AttributeIQ and download a new pack.

## For developers
- `html/{sku}.html` — the details block (closed `<details>` rows: product details, specifications,
  questions & answers). Server-render it into the product page; do not inject it with JavaScript
  (most AI crawlers don't run JavaScript).
- `jsonld/{sku}.json` — Product JSON-LD **without** `offers`. It lists exactly the specifications and
  questions in `html/{sku}.html`, nothing more.
- `products.jsonl` — the full approved record per product, if you'd rather build your own template.
- `templates/` — ready-made blocks for Liquid and plain HTML.
- Shopify stores: `csv/shopify_category_attributes.csv` lists verified values for Shopify's own category
  attributes (Products → product → Category metafields). Shopify's Google and AI channels read these.

### The four rules
1. **One Product schema per page.** If your page already outputs Product JSON-LD, merge ours into it
   (see "Merging" below) instead of adding a second one.
2. **No JavaScript injection.** Render everything server-side.
3. **Schema price = visible price.** Never hard-code a price; read it live.
4. **Everything in the schema is on the page.** Every specification and question in the JSON-LD must
   also be in the details block. `html/{sku}.html` and `jsonld/{sku}.json` are built from the same
   list, so if you use both unchanged, this holds.

### Merging into your existing Product schema
If your own code builds the Product schema (custom and headless stores): take `description`,
`additionalProperty` and `subjectOf` (the questions & answers) from our file, and keep your own `url`,
`image`, `sku`, `mpn`, `isVariantOf` and `offers`. Our `url` is the address we audited (it can be one
variant's address): never let it replace your page's canonical URL.
If your page outputs two separate blocks instead (yours and ours), both must carry the same `@id`. Our
file has `"@id": "<audited URL>#product"`; change it to your page's canonical URL + `#product` if that
differs, and add your live `offers`.

### Custom and headless stores (Next.js, React and similar)
- **SEO title and description:** set them in your page metadata from `csv/seo_meta.csv` (in the Next.js
  App Router: `generateMetadata`). For a SKU that isn't in the pack, fall back to your store's own title
  and description. Check your title template: if it already appends your brand
  (for example `%s | Brand`), don't add it twice when the SEO title already contains the brand.
- **Details block and JSON-LD:** render them in a server component or at build time, matched to the
  product by `sku` (the same SKU as in your catalog file). Store `products.jsonl` (or the `html/` and
  `jsonld/` files) in your repository or CMS and read it on the server.
- Static-built sites (Next.js SSG, Gatsby, Astro…) must rebuild/redeploy after replacing the pack.
- **Visible copy:** keep your product title, description, images and price as they are. The pack never
  asks you to change them; `suggestions.csv` is optional and never applied automatically.

### Updating to a newer pack
Each download is a new version (v1, v2…). From v2 on, `changes_since_v{n}.csv` lists products that are
new, changed or no longer in the pack. Replace the files for those products (or the whole folder),
rebuild if your site is static, then use "Check live page" again.

Values marked "(Assumed)" in review are never in this pack, nothing here was invented, and price,
stock and barcodes are never included: every value is traced in `provenance.csv`.
