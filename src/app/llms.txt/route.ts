import { NextResponse } from "next/server";
import { getAllProducts, getAllPolicies } from "@/lib/catalog";
import { BRAND_NAME, getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export function GET() {
  const siteUrl = getSiteUrl();
  const products = getAllProducts();
  const policies = getAllPolicies();

  const productLines = products
    .map(
      (p) =>
        `- [${p.title}](${siteUrl}${p.url_path}) — ₹${p.pricing.sale_price.toLocaleString("en-IN")} (${p.category})`
    )
    .join("\n");

  const policyLines = policies
    .map((pol) => `- [${pol.seo.title}](${siteUrl}${pol.path})`)
    .join("\n");

  const body = `# ${BRAND_NAME}

> ${BRAND_NAME} is a modern denim and casualwear storefront offering men's jeans, shirts, t-shirts, jackets, and trousers with free pan-India shipping above ₹999 and a 15-day return window.

## Key Storefront Pages
- [Home](${siteUrl}/)
- [New Arrivals for Men](${siteUrl}/new-arrivals/men)
- [Jeans Fit Guide](${siteUrl}/all-about-the-fit)

## Policies & Support
${policyLines}

## Featured Menswear Catalog (20 Products)
${productLines}

## Sitemaps
- [Sitemap Index](${siteUrl}/sitemap_index.xml)
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
