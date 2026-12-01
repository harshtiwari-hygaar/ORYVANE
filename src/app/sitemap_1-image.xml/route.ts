import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const siteUrl = getSiteUrl();
  const products = getAllProducts();

  const entries = products
    .map((p) => {
      const imgs = p.images
        .map(
          (im) => `        <image:image>
            <image:loc>${escXml(`${siteUrl}${im.local_path}`)}</image:loc>
            <image:caption>${escXml(im.alt)}</image:caption>
            <image:title>${escXml(p.title)}</image:title>
        </image:image>`
        )
        .join("\n");

      return `    <url>
        <loc>${escXml(`${siteUrl}${p.url_path}`)}</loc>
${imgs}
    </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
