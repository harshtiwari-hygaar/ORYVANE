import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export function GET() {
  const siteUrl = getSiteUrl();
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>${siteUrl}/</loc>
        <lastmod>${now}</lastmod>
        <changefreq>daily</changefreq>
        <priority>1.0</priority>
    </url>
</urlset>
`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
