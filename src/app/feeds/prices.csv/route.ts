// Price & stock file for AttributeIQ (Distribution → Syndication → Data sources → price file).
// Built from the same catalog the product pages render, so the feed price always equals the visible price.
// One row per product SKU: price = regular (MRP) price, sale_price = the selling price when discounted.
import { getAllProducts } from "@/lib/catalog";

export const dynamic = "force-static";

function cell(value: string) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function GET() {
  const header = ["item_id", "price", "sale_price", "currency", "availability"];
  const rows = getAllProducts().map((p) => {
    const sale = p.pricing.sale_price_decimal;
    const regular = p.pricing.mrp && p.pricing.mrp > p.pricing.sale_price ? p.pricing.mrp.toFixed(2) : sale;
    const discounted = regular !== sale;
    const inStock = p.sizes.some((s) => s.in_stock);
    return [
      p.sku,
      regular,
      discounted ? sale : "",
      p.pricing.currency || "INR",
      inStock ? "in_stock" : "out_of_stock",
    ];
  });
  const body = [header, ...rows].map((r) => r.map((v) => cell(String(v))).join(",")).join("\n") + "\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
