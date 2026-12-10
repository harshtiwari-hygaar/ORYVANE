# AttributeIQ delivery pack v7

Made 10 Dec 2026 for ORYVANE. 5 approved product(s).

## What this is
Product details your team approved in AttributeIQ, ready to add to your website so that AI shopping
assistants (ChatGPT, Gemini, Perplexity, Copilot) and search engines can read them. Nothing here
changes your product title, description, images, price or layout: you add one link, such as "View
specifications & FAQs", that opens the details in a window on the same page, a hidden product summary,
and the page's SEO title and description. It looks and works the same on every kind of website.

## For marketing teams
1. `csv/seo_meta.csv` has the SEO title and meta description per product.
   - Platforms with SEO fields (Shopify, WooCommerce, Wix, Squarespace, Webflow and most others): paste
     them into each product's SEO title and description (bulk editor or CSV import where there is one).
   - Sites your developers built: give the file to them; they set the page's `<title>` and
     `<meta name="description">` from it (see "By kind of website" below).
2. Give this whole folder to your web developer with the section below.
3. When it's live, open AttributeIQ → the product → "Check live page". We confirm what AI assistants
   can now read.
4. `client_input_needed.csv` lists questions only you can answer (warranty, dimensions…).
   Answer them in AttributeIQ and download a new pack.

## For developers
Every per-product file carries the product's `sku` and its page `url` (the page we audited). Match each
file to your product page by `sku`, or by `url` if your site doesn't show SKUs.

- `html/{sku}.html` — the details block: one underlined link that opens a window on the same page
  (`<dialog>`) with Highlights, Specifications (with Care) and Questions & answers. It doesn't repeat
  your product description. Server-render it into the product page, for example under the Add to cart
  button; do not inject it with JavaScript (most AI crawlers don't run JavaScript). All text is in the
  HTML, so crawlers read it even though shoppers open it with a click.
- `templates/agent-block.css` — its styles. Add once to your site's stylesheet (or as a `<link>`). The
  link takes your page's own font and colour; the window has its own neutral look.
- `templates/agent-block.js` — opens and closes the window (Esc and a click outside also close it). Load
  it once per page as its own script file, e.g. `<script src="/agent-block.js" defer></script>`, or with
  your framework's script tag (Next.js: `<Script src="/agent-block.js" />` in the layout). Don't paste it
  inside the HTML block: React, Next.js and similar don't run `<script>` tags inside inserted HTML. It
  listens on the page, so blocks rendered later (client-side navigation) work too.
- Prefer rows on the page instead of a window? `templates/agent-block.html` shows the optional rows
  layout (no JavaScript needed). The link and window is the default because it never repeats what
  your page already shows.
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
If your own code or template builds the Product schema: take `description`,
`additionalProperty` and `subjectOf` (the questions & answers) from our file, and keep your own `url`,
`image`, `sku`, `mpn`, `isVariantOf` and `offers`. Our `url` is the address we audited (it can be one
variant's address): never let it replace your page's canonical URL.
If your page outputs two separate blocks instead (yours and ours), both must carry the same `@id`. Our
file has `"@id": "<audited URL>#product"`; change it to your page's canonical URL + `#product` if that
differs, and add your live `offers`.

### By kind of website
Framework and platform names are examples only; the rules above apply to every site.

**a) Hosted site builders where you can't edit the product template** (Wix, Squarespace, Webflow
and similar)
- Put `csv/seo_meta.csv` into the platform's SEO fields. That part always works.
- The details block and the JSON-LD need a place that writes HTML into the page on the server: an
  editable product template or a server-side code-injection setting. An embed that loads in a frame
  (for example an "Embed HTML" or iframe widget) or a JavaScript widget is **not** read by AI crawlers.
- If your builder has no such place, only the SEO layer lands, and "Check live page" will show
  **partial**. That is expected, not an error.

**b) Sites with server-rendered templates** (WordPress without WooCommerce, Magento, BigCommerce,
PHP or any custom backend)
- The simplest case: paste `html/{sku}.html` into the product page template and output
  `jsonld/{sku}.json` next to it (merged with your own Product schema, see "Merging" above).
  Include `templates/agent-block.css` and `templates/agent-block.js` once in your site layout.
- Set the page `<title>` and meta description from `csv/seo_meta.csv`.

**Shopify without the AttributeIQ app:** themes are editable. Add `templates/agent-block.liquid` to the
product template once (Online Store → Themes → Customize → product page → Add block → Custom Liquid,
paste, Save). It shows the approved details that AttributeIQ saves in your store when you push, so
connect the store in AttributeIQ and push; every product then shows its own. Without the push, use (b):
paste `html/{sku}.html` and the JSON-LD into the product template instead.

**c) Headless or static sites** (Next.js, Nuxt, Gatsby, Astro, Remix and similar)
- Keep the pack (or `products.jsonl`) in your repository or CMS and read it on the server or at build
  time; render the details block and the JSON-LD into the page HTML. Add `templates/agent-block.css` to
  your global styles and load `templates/agent-block.js` once in your layout as a script file.
- Set the page metadata from `csv/seo_meta.csv`. For a product that isn't in the pack, fall back to
  your site's own title and description. If your title template already adds your brand
  (for example `%s | Brand`), don't add it twice when the SEO title already contains it.
- Static-built sites (Next.js SSG, Gatsby, Astro…) must rebuild/redeploy after replacing the pack.

**d) Client-only single-page apps** (plain React, Vue or Angular rendered in the browser)
- These can't meet rule 2 as they are: the page HTML is empty until JavaScript runs, so AI crawlers
  see nothing. Product pages need prerendering or server-side rendering first. Don't inject the
  pack with JavaScript instead.

**Every kind of site:** keep your product title, description, images and price as they are. The pack
never asks you to change them; `suggestions.csv` is optional and never applied automatically.

### Updating to a newer pack
Each download that differs from the last one is a new version (v1, v2…); downloading again without
changes gives the same version. `changes_since_v{n}.csv` lists products that are new, changed or no
longer in the pack, compared with the last version whose content was different. Replace the files for
those products (or the whole folder), rebuild if your site is static, then use "Check live page" again.

Values marked "(Assumed)" in review are never in this pack, nothing here was invented, and price,
stock and barcodes are never included: every value is traced in `provenance.csv`.
