// Approved product details from the AttributeIQ delivery pack (catalog/attributeiq_pack/).
// catalog/attributeiq.json is generated from the pack by scripts/import_attributeiq_pack.mjs before each build.
import packData from "../../catalog/attributeiq.json";

export interface AttributeIqEntry {
  seo: { title: string | null; description: string | null } | null;
  jsonld: Record<string, unknown> | null;
  html: string | null;
}

const products = (packData as { products: Record<string, AttributeIqEntry> }).products ?? {};

export function getAttributeIq(sku: string): AttributeIqEntry | null {
  return products[sku] ?? null;
}

// Pack rule 1: one Product schema per page. We keep the store's own identity, URL, images, offers and
// variant group, and add the approved description, specifications and Q&A from the pack.
export function mergeProductJsonLd(
  storeLd: Record<string, unknown>,
  entry: AttributeIqEntry | null
): Record<string, unknown> {
  const pack = entry?.jsonld;
  if (!pack) return storeLd;
  const merged: Record<string, unknown> = { ...storeLd };
  if (typeof pack.description === "string" && pack.description) merged.description = pack.description;
  if (Array.isArray(pack.additionalProperty) && pack.additionalProperty.length) {
    merged.additionalProperty = pack.additionalProperty;
  }
  if (pack.subjectOf) merged.subjectOf = pack.subjectOf;
  return merged;
}
