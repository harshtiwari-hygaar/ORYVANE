import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

const SITEMAPS = [
  "sitemap_0-product.xml",
  "sitemap_1-image.xml",
  "sitemap_2-category.xml",
  "sitemap_3-content.xml",
  "sitemap_4.xml",
];

export function GET() {
  const siteUrl = getSiteUrl();
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
  const entries = SITEMAPS.map(
    (name) => `    <sitemap>
        <loc>${siteUrl}/${name}</loc>
        <lastmod>${now}</lastmod>
    </sitemap>`
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>
`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
