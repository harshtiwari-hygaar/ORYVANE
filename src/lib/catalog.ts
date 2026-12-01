import productsData from "../../catalog/products.json";
import policiesData from "../../catalog/policies.json";
import siteDataJson from "../../catalog/site.json";

export interface ProductBreadcrumb {
  text: string;
  href: string | null;
}

export interface ProductColour {
  name: string;
  selected: boolean;
  swatch_image: string | null;
}

export interface ProductSize {
  size: string;
  in_stock: boolean;
  selected: boolean;
}

export interface ProductImage {
  order: number;
  local_path: string;
  alt: string;
  loading: "eager" | "lazy" | string;
}

export interface ProductAccordion {
  title: string;
  content: string;
  items: string[];
}

export interface Product {
  n: string;
  category: "jeans" | "shirt" | "t-shirt" | "jacket" | "trouser" | string;
  slug: string;
  ean: string;
  mpn: string;
  master_slug: string;
  url_path: string;
  master_url_path: string;
  sku: string;
  default_size: string;
  title: string;
  badges: string[];
  breadcrumbs: ProductBreadcrumb[];
  pricing: {
    currency: string;
    sale_price: number;
    sale_price_formatted: string;
    sale_price_decimal: string;
    mrp: number | null;
    mrp_formatted: string | null;
    discount_percent: number | null;
    discount_label: string | null;
    tax_label: string;
  };
  colours: ProductColour[];
  sizes: ProductSize[];
  images: ProductImage[];
  description: string;
  description_html: string;
  highlights: string[];
  accordions: ProductAccordion[];
  attributes: Record<string, string | string[]>;
  size_chart: {
    title: string;
    image: string | null;
    in: string[][];
    cm: string[][];
  };
  delivery_text: string;
  seo: {
    title: string;
    description: string;
    keywords: string;
    robots: string;
    og: {
      type: string;
      site_name: string;
      title: string;
      description: string;
      price_amount: string;
      price_currency: string;
    };
  };
  related: {
    you_may_like: string[];
    complete_the_look: string[];
  };
}

export interface PolicyPage {
  n: string;
  category: string;
  path: string;
  h1: string | null;
  seo: {
    title: string;
    description: string;
    keywords: string;
    robots: string | null;
    og: Record<string, string[]>;
  };
  breadcrumbs: ProductBreadcrumb[];
  body_html: string;
  faqs: { question: string; answer: string }[];
  fit_banners: { src: string; alt: string }[];
}

export interface SiteData {
  brand_name: string;
  support_phone: string;
  support_email: string;
  home: {
    seo: {
      title: string;
      description: string;
      keywords: string;
      robots: string;
    };
    h1: string;
    alternate_name: string;
    hero_and_category_tiles: { src: string; alt: string }[];
    seo_blocks: { tag: string; text: string }[];
  };
  collection: {
    path: string;
    h1: string;
    seo: {
      title: string;
      description: string;
      keywords: string;
      robots: string;
      og_title: string;
      og_description: string;
    };
    breadcrumbs: ProductBreadcrumb[];
    seo_sections: { tag: string; text: string }[];
    faqs: { question: string; answer: string }[];
  };
}

const PRODUCTS = productsData as Product[];
const POLICIES = policiesData as Record<string, PolicyPage>;
const SITE_DATA = siteDataJson as SiteData;

export function getAllProducts(): Product[] {
  return PRODUCTS;
}

export function getProductByRoute(
  slug: string,
  idFile: string
): { product: Product; isMasterRoute: boolean } | null {
  if (!idFile.endsWith(".html")) return null;
  const id = idFile.slice(0, -5);

  const byEan = PRODUCTS.find((p) => p.slug === slug && p.ean === id);
  if (byEan) return { product: byEan, isMasterRoute: false };

  const byMaster = PRODUCTS.find(
    (p) => (p.master_slug === slug || p.slug === slug) && p.mpn === id
  );
  if (byMaster) return { product: byMaster, isMasterRoute: true };

  return null;
}

export function getProductsByNs(ns: string[]): Product[] {
  const byN = new Map(PRODUCTS.map((p) => [p.n, p]));
  return ns.map((n) => byN.get(n)).filter((p): p is Product => Boolean(p));
}

export function getPolicyByPath(path: string): PolicyPage | null {
  return POLICIES[path] || null;
}

export function getAllPolicies(): PolicyPage[] {
  return Object.values(POLICIES);
}

export function getSiteData(): SiteData {
  return SITE_DATA;
}
