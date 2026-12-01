import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export function GET() {
  const siteUrl = getSiteUrl();
  const products = getAllProducts();
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");

  const urls = products
    .map(
      (p) => `    <url>
        <loc>${siteUrl}${p.url_path}</loc>
        <lastmod>${now}</lastmod>
        <changefreq>daily</changefreq>
        <priority>0.8</priority>
    </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
