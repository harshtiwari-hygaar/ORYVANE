import type { Metadata } from "next";
import Link from "next/link";
import { getSiteData, getAllProducts } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";
import {
  buildOrganizationJsonLd,
  buildHomeAlternateOrganizationJsonLd,
  buildWebSiteJsonLd,
  buildBreadcrumbJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";

export async function generateMetadata(): Promise<Metadata> {
  const site = getSiteData();
  const siteUrl = getSiteUrl();
  return {
    title: site.home.seo.title,
    description: site.home.seo.description,
    keywords: site.home.seo.keywords,
    robots: site.home.seo.robots,
    alternates: {
      canonical: `${siteUrl}/`,
      languages: {
        "x-default": `${siteUrl}/`,
      },
    },
  };
}

const TILE_CATEGORY_LINKS: Record<string, string> = {
  denims: "/new-arrivals/men?category=jeans",
  jackets: "/new-arrivals/men?category=jacket",
  shirts: "/new-arrivals/men?category=shirt",
  "t-shirts": "/new-arrivals/men?category=t-shirt",
  sweatshirts: "/new-arrivals/men?category=jacket",
  polos: "/new-arrivals/men?category=t-shirt",
  sneakers: "/new-arrivals/men",
};

export default function HomePage() {
  const site = getSiteData();
  const siteUrl = getSiteUrl();
  const products = getAllProducts();

  const heroTile = site.home.hero_and_category_tiles[0];
  const circleTiles = site.home.hero_and_category_tiles.slice(1);
  const featuredProducts = products.slice(0, 8);

  const orgLd = buildOrganizationJsonLd(siteUrl);
  const altOrgLd = buildHomeAlternateOrganizationJsonLd(site.home.alternate_name, siteUrl);
  const webSiteLd = buildWebSiteJsonLd(siteUrl);
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", item: `${siteUrl}/` },
  ]);

  return (
    <>
      <meta property="og:url" content={`${siteUrl}/`} />
      <JsonLd data={orgLd} />
      <JsonLd data={altOrgLd} />
      <JsonLd data={webSiteLd} />
      <JsonLd data={breadcrumbLd} />

      {/* Hero Banner */}
      <section className="relative bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl">
          <Link href="/new-arrivals/men" className="block relative overflow-hidden">
            {heroTile ? (
              <img
                src={heroTile.src}
                alt={heroTile.alt || "ORYVANE Online Exclusive Collection"}
                className="w-full h-[320px] sm:h-[440px] object-cover object-center opacity-90"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-6 sm:p-12">
              <span className="inline-block w-fit rounded bg-red-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                New Season Drop
              </span>
              <p className="mt-3 max-w-2xl text-2xl sm:text-4xl font-bold tracking-tight">
                Men&apos;s Denim, Jackets, Shirts &amp; Everyday Essentials
              </p>
              <span className="mt-4 inline-flex w-fit items-center rounded bg-white px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-gray-900">
                Shop New Arrivals
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Circle Category Tiles */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold uppercase tracking-wider text-gray-900">
            Shop by Category
          </h2>
          <Link
            href="/new-arrivals/men"
            className="text-xs font-bold uppercase tracking-wider text-red-700 hover:underline"
          >
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-4">
          {circleTiles.map((tile, idx) => {
            const key = tile.alt.toLowerCase();
            const href = TILE_CATEGORY_LINKS[key] ?? "/new-arrivals/men";
            return (
              <Link
                key={`${tile.alt}-${idx}`}
                href={href}
                className="group flex flex-col items-center text-center"
              >
                <div className="h-24 w-24 sm:h-28 sm:w-28 overflow-hidden rounded-full border border-gray-200 bg-gray-100 p-1 group-hover:border-gray-900 transition-colors">
                  <img
                    src={tile.src}
                    alt={tile.alt}
                    className="h-full w-full rounded-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="mt-2 text-xs font-bold uppercase tracking-wide text-gray-800 group-hover:text-black">
                  {tile.alt}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured New Arrivals Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 border-t border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold uppercase tracking-wider text-gray-900">
            New Arrivals for Men
          </h2>
          <Link
            href="/new-arrivals/men"
            className="rounded border border-gray-900 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gray-900 hover:bg-gray-900 hover:text-white transition-colors"
          >
            Explore All 20 Styles
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {featuredProducts.map((product) => (
            <ProductCard key={product.ean} product={product} />
          ))}
        </div>
      </section>

      {/* Denim Fit Guide Banner */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="rounded-lg bg-slate-900 text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-red-400">
              Denim Craft &amp; Fit Guide
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              Find Your Signature ORYVANE Fit
            </h2>
            <p className="mt-2 max-w-xl text-sm text-gray-300">
              Compare straight, slim, tapered, relaxed, and bootcut silhouettes to pick the pair built for daily comfort.
            </p>
          </div>
          <Link
            href="/all-about-the-fit"
            className="shrink-0 rounded bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-900 hover:bg-gray-100 text-center"
          >
            View Jeans Fit Guide
          </Link>
        </div>
      </section>

      {/* SEO Editorial Block (Single H1 matching source structure) */}
      <section className="bg-gray-50 border-t border-gray-200 mt-8">
        <div className="mx-auto max-w-7xl px-4 py-10 space-y-4">
          <h1 className="text-xl font-bold text-gray-900">{site.home.h1}</h1>
          {site.home.seo_blocks.map((blk, i) =>
            blk.tag === "h3" ? (
              <h3 key={i} className="pt-2 text-sm font-bold uppercase tracking-wide text-gray-900">
                {blk.text}
              </h3>
            ) : (
              <p key={i} className="text-xs leading-relaxed text-gray-600">
                {blk.text}
              </p>
            )
          )}
        </div>
      </section>
    </>
  );
}
