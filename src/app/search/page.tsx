import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";
import { ProductCard } from "@/components/ProductCard";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const siteUrl = getSiteUrl();
  return {
    title: q ? `Search results for "${q}" | ORYVANE` : "Search | ORYVANE",
    description: "Search ORYVANE men's jeans, shirts, t-shirts, jackets, and trousers.",
    robots: "noindex, follow",
    alternates: {
      canonical: `${siteUrl}/search/`,
    },
  };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const qLower = q.toLowerCase();
  const products = getAllProducts();

  const matches = qLower
    ? products.filter((p) => {
        const haystack = [
          p.title,
          p.category,
          p.description,
          p.ean,
          p.mpn,
          ...Object.values(p.attributes),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(qLower);
      })
    : products;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="border-b border-gray-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">
            {q ? `Search Results for "${q}"` : "Search Catalog"}
          </h1>
          <p className="mt-1 text-xs text-gray-500">
            {matches.length} {matches.length === 1 ? "product" : "products"} found
          </p>
        </div>

        <form action="/search/" method="get" className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search jeans, shirts, jackets..."
            className="w-60 rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-black px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            Search
          </button>
        </form>
      </div>

      {matches.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-gray-600">
            No products matched &ldquo;{q}&rdquo;. Try searching for &ldquo;jeans&rdquo;, &ldquo;shirt&rdquo;, &ldquo;jacket&rdquo;, or &ldquo;trouser&rdquo;.
          </p>
          <Link
            href="/new-arrivals/men"
            className="mt-5 inline-block rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            View All New Arrivals
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {matches.map((product) => (
            <ProductCard key={product.ean} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
