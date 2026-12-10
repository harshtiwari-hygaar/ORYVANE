// HyGaar attribution events (AttributeIQ → Distribution → Attribution). The tracking script loads async, so
// calls made before it arrives are queued in window.hyq and sent once it loads.
type HyEvent = "add_to_cart" | "begin_checkout" | "purchase";

export interface HyItem {
  item_id: string;
  quantity?: number;
  price?: number;
}

export function hy(event: HyEvent, data: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { hy?: (e: string, d?: unknown) => void; hyq?: unknown[][] };
  if (typeof w.hy === "function") w.hy(event, data);
  else (w.hyq = w.hyq || []).push([event, data]);
}
