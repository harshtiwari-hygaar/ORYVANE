import { NextResponse } from "next/server";
import { getAllPolicies } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export function GET() {
  const siteUrl = getSiteUrl();
  const policies = getAllPolicies();
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");

  const urls = policies
    .map(
      (p) => `    <url>
        <loc>${siteUrl}${p.path}</loc>
        <lastmod>${now}</lastmod>
        <changefreq>daily</changefreq>
        <priority>0.7</priority>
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
