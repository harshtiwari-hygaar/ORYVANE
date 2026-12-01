export const BRAND_NAME = "ORYVANE";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://oryvane.vercel.app";
  return raw.replace(/\/+$/, "");
}
