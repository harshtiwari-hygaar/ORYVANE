import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllProducts,
  getProductByRoute,
  getProductsByNs,
} from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";
import { buildOrganizationJsonLd, buildProductJsonLd } from "@/lib/seo";
import { getAttributeIq, mergeProductJsonLd } from "@/lib/attributeiq";
import { JsonLd } from "@/components/JsonLd";
import { PdpView } from "@/components/PdpView";
import { ProductCard } from "@/components/ProductCard";

export async function generateStaticParams() {
  const products = getAllProducts();
  const params: { slug: string; id: string }[] = [];
  for (const p of products) {
    params.push({ slug: p.slug, id: `${p.ean}.html` });
    if (p.master_slug && p.mpn) {
      params.push({ slug: p.master_slug, id: `${p.mpn}.html` });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const match = getProductByRoute(slug, id);
  if (!match) return {};
  const { product } = match;
  const siteUrl = getSiteUrl();
  const approvedSeo = getAttributeIq(product.sku)?.seo;

  return {
    title: approvedSeo?.title || product.seo.title,
    description: approvedSeo?.description || product.seo.description,
    keywords: product.seo.keywords,
    robots: product.seo.robots,
    alternates: {
      canonical: `${siteUrl}${product.url_path}`,
      languages: {
        "x-default": `${siteUrl}${product.url_path}`,
      },
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const match = getProductByRoute(slug, id);
  if (!match) {
    notFound();
  }

  const { product, isMasterRoute } = match;
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${product.url_path}`;

  const orgLd = buildOrganizationJsonLd(siteUrl);
  const approved = getAttributeIq(product.sku);
  const productLd = mergeProductJsonLd(
    buildProductJsonLd(product, siteUrl, isMasterRoute),
    approved
  );

  const youMayLike = getProductsByNs(product.related.you_may_like);
  const completeLook = getProductsByNs(product.related.complete_the_look);

  return (
    <>
      <meta property="og:type" content={product.seo.og.type} />
      <meta property="og:site_name" content={product.seo.og.site_name} />
      <meta property="og:title" content={product.seo.og.title} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:description" content={product.seo.og.description} />
      <meta property="og:price:amount" content={product.seo.og.price_amount} />
      <meta property="og:price:currency" content={product.seo.og.price_currency} />

      <JsonLd data={orgLd} />
      <JsonLd data={productLd} />

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Main PDP Interactive + Server Content */}
        <PdpView product={product} />

        {/* AttributeIQ approved details: closed rows, server-rendered (pack rule 2) */}
        {approved?.html && (
          <section
            className="attributeiq-details mt-10"
            dangerouslySetInnerHTML={{ __html: approved.html }}
          />
        )}

        {/* Server-rendered Recommendations (Section 4.4 upgrade over JS-only #pdp-lazy) */}
        <section id="pdp-lazy" className="mt-14 space-y-12 border-t border-gray-200 pt-10">
          {youMayLike.length > 0 && (
            <div>
              <h2 className="mb-5 text-lg font-bold uppercase tracking-wider text-gray-900">
                You may also like
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {youMayLike.map((item) => (
                  <ProductCard key={item.ean} product={item} />
                ))}
              </div>
            </div>
          )}

          {completeLook.length > 0 && (
            <div>
              <h2 className="mb-5 text-lg font-bold uppercase tracking-wider text-gray-900">
                Complete the look
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {completeLook.map((item) => (
                  <ProductCard key={item.ean} product={item} />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
