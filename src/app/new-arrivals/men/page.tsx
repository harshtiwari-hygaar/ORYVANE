import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts, getSiteData } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";
import {
  buildOrganizationJsonLd,
  buildItemListJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { FaqAccordion } from "@/components/FaqAccordion";

const PAGE_SIZE = 12;

interface SearchParamsInput {
  page?: string;
  sz?: string;
  start?: string;
  category?: string;
  sort?: string;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const site = getSiteData();
  const siteUrl = getSiteUrl();
  const basePath = site.collection.path;

  const hasFilterParams = Boolean(sp.sz || sp.start || sp.category || sp.sort);
  const pageNum = Math.max(1, Number(sp.page || "1") || 1);

  const canonical =
    !hasFilterParams && pageNum > 1
      ? `${siteUrl}${basePath}?page=${pageNum}`
      : `${siteUrl}${basePath}`;

  const robots = hasFilterParams ? "noindex, follow" : site.collection.seo.robots;

  return {
    title: site.collection.seo.title,
    description: site.collection.seo.description,
    keywords: site.collection.seo.keywords,
    robots,
    alternates: {
      canonical,
      languages: {
        "x-default": canonical,
      },
    },
  };
}

const CATEGORY_LABELS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "jeans", label: "Jeans" },
  { key: "shirt", label: "Shirts" },
  { key: "t-shirt", label: "T-Shirts" },
  { key: "jacket", label: "Jackets" },
  { key: "trouser", label: "Trousers" },
];

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const sp = await searchParams;
  const site = getSiteData();
  const siteUrl = getSiteUrl();
  const allProducts = getAllProducts();

  const activeCategory = (sp.category || "all").toLowerCase();
  const activeSort = sp.sort || "featured";
  const pageNum = Math.max(1, Number(sp.page || "1") || 1);
  const hasFilterParams = Boolean(sp.sz || sp.start || sp.category || sp.sort);
  const canonicalUrl =
    !hasFilterParams && pageNum > 1
      ? `${siteUrl}${site.collection.path}?page=${pageNum}`
      : `${siteUrl}${site.collection.path}`;

  let filtered =
    activeCategory === "all"
      ? [...allProducts]
      : allProducts.filter((p) => p.category.toLowerCase() === activeCategory);

  if (activeSort === "price-asc") {
    filtered.sort((a, b) => a.pricing.sale_price - b.pricing.sale_price);
  } else if (activeSort === "price-desc") {
    filtered.sort((a, b) => b.pricing.sale_price - a.pricing.sale_price);
  }

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedProducts = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const orgLd = buildOrganizationJsonLd(siteUrl);
  const itemListLd = buildItemListJsonLd(
    pagedProducts.map((p) => `${siteUrl}${p.url_path}`)
  );
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", item: `${siteUrl}/` },
    { name: "New Arrivals", item: `${siteUrl}/new-arrivals/men` },
    { name: "Men", item: `${siteUrl}/new-arrivals/men` },
  ]);
  const faqLd = buildFaqPageJsonLd(site.collection.faqs);

  function buildFilterUrl(nextCategory: string, nextSort: string, nextPage = 1) {
    const params = new URLSearchParams();
    if (nextCategory !== "all") params.set("category", nextCategory);
    if (nextSort !== "featured") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `${site.collection.path}?${qs}` : site.collection.path;
  }

  return (
    <>
      <meta property="og:title" content={site.collection.seo.og_title} />
      <meta property="og:description" content={site.collection.seo.og_description} />
      <meta property="og:url" content={canonicalUrl} />
      <JsonLd data={orgLd} />
      <JsonLd data={itemListLd} />
      <JsonLd data={breadcrumbLd} />
      <JsonLd data={faqLd} />

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-gray-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            {site.collection.breadcrumbs.map((bc, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                {idx > 0 && <span>/</span>}
                {bc.href ? (
                  <Link href={bc.href} className="hover:text-black">
                    {bc.text}
                  </Link>
                ) : (
                  <span className="font-semibold text-gray-900">{bc.text}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        {/* Title & Count */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between border-b border-gray-200 pb-4 gap-3">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">
              {site.collection.h1}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Showing {pagedProducts.length} of {totalCount} styles
            </p>
          </div>

          {/* Sort Links */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-gray-600 uppercase">Sort:</span>
            {[
              { key: "featured", label: "Featured" },
              { key: "price-asc", label: "Price: Low-High" },
              { key: "price-desc", label: "Price: High-Low" },
            ].map((s) => (
              <Link
                key={s.key}
                href={buildFilterUrl(activeCategory, s.key, 1)}
                className={`rounded border px-3 py-1.5 font-semibold transition-colors ${
                  activeSort === s.key
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-300 text-gray-700 hover:border-gray-900"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_LABELS.map((cat) => {
            const count =
              cat.key === "all"
                ? allProducts.length
                : allProducts.filter((p) => p.category.toLowerCase() === cat.key).length;
            const isActive = activeCategory === cat.key;
            return (
              <Link
                key={cat.key}
                href={buildFilterUrl(cat.key, activeSort, 1)}
                className={`rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  isActive
                    ? "border-black bg-black text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-black"
                }`}
              >
                {cat.label} ({count})
              </Link>
            );
          })}
        </div>

        {/* Product Grid */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {pagedProducts.map((product) => (
            <ProductCard key={product.ean} product={product} />
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="mt-10 flex items-center justify-center gap-2"
          >
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
              <Link
                key={p}
                href={buildFilterUrl(activeCategory, activeSort, p)}
                className={`min-w-9 rounded border px-3 py-2 text-center text-xs font-bold ${
                  p === safePage
                    ? "border-black bg-black text-white"
                    : "border-gray-300 text-gray-800 hover:border-black"
                }`}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}

        {/* Editorial SEO Sections */}
        <section className="mt-14 border-t border-gray-200 pt-8 space-y-4">
          {site.collection.seo_sections.map((sec, idx) =>
            sec.tag === "h2" ? (
              <h2 key={idx} className="pt-2 text-base font-bold text-gray-900">
                {sec.text}
              </h2>
            ) : (
              <p key={idx} className="text-xs leading-relaxed text-gray-600">
                {sec.text}
              </p>
            )
          )}
        </section>

        {/* Collection FAQs */}
        <section className="mt-10 border-t border-gray-200 pt-8">
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            Frequently Asked Questions
          </h2>
          <FaqAccordion faqs={site.collection.faqs} />
        </section>
      </div>
    </>
  );
}
