import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export function GET() {
  const siteUrl = getSiteUrl();
  const body = `User-agent: *
Disallow: */filter/*/*
Disallow: */filter/*?*
Disallow: /on/demandware.store/
Disallow: */account
Disallow: */account/*
Disallow: */checkout
Disallow: */cart
Disallow: */wishlist
Disallow: /*?cgid=*
Disallow: /?*srule=*
Disallow: /search?q=*
Disallow: /*?prefn1=*
Disallow: /*?action=*
Disallow: /*Account*
Disallow: /*Cart-Show*
Disallow: /*Cart*
Disallow: /*Default-Offline*
Disallow: /*Default-Start*
Disallow: /*Error-Start*
Disallow: /*Order-History*
Disallow: /*PaymentInstruments*
Disallow: /*Wishlist*
Disallow: /*prefv*
Disallow: /*prefn*
Disallow: /*pmax
Disallow: /*pmin
Disallow: /search/?q=
Disallow: /search/grid/?q=
Disallow: /search/?*q=

#Sitemaps
Sitemap: ${siteUrl}/sitemap_index.xml
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
