import { Product } from "./catalog";
import { BRAND_NAME, getSiteUrl } from "./siteConfig";

export function buildOrganizationJsonLd(siteUrl = getSiteUrl()) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/logo.png`,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "18002030543",
      contactType: "customer service",
      contactOption: "TollFree",
      areaServed: "IN",
    },
  };
}

export function buildHomeAlternateOrganizationJsonLd(
  alternateName: string,
  siteUrl = getSiteUrl()
) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    alternateName,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/logo.png`,
  };
}

export function buildWebSiteJsonLd(siteUrl = getSiteUrl()) {
  return {
    "@context": "https://schema.org/",
    "@type": "WebSite",
    name: BRAND_NAME,
    url: `${siteUrl}/`,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; item: string }[]
) {
  return {
    "@context": "https://schema.org/",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, idx) => ({
      "@type": "ListItem",
      position: String(idx + 1),
      name: entry.name,
      item: entry.item,
    })),
  };
}

export function buildProductJsonLd(
  product: Product,
  siteUrl = getSiteUrl(),
  isMasterRoute = false
) {
  const canonicalPath = isMasterRoute
    ? product.master_url_path
    : product.url_path;
  const canonicalUrl = `${siteUrl}${canonicalPath}`;
  const hasStock = product.sizes.some((s) => s.in_stock);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    url: canonicalUrl,
    image: product.images.map((im) => `${siteUrl}${im.local_path}`),
    description: product.description,
    brand: {
      "@type": "Brand",
      name: BRAND_NAME,
    },
    sku: product.sku,
    size: product.default_size,
    mpn: product.mpn,
    isVariantOf: {
      "@type": "ProductGroup",
      productGroupID: product.mpn,
      name: product.title,
      url: `${siteUrl}${product.master_url_path}`,
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: product.pricing.currency,
      price: product.pricing.sale_price_decimal,
      availability: hasStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };
}

export function buildItemListJsonLd(urls: string[]) {
  return {
    "@context": "https://schema.org/",
    "@type": "ItemList",
    itemListElement: urls.map((url, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url,
    })),
  };
}

export function buildFaqPageJsonLd(
  faqs: { question: string; answer: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
