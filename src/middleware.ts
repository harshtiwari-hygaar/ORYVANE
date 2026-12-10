// HyGaar AI-bot log · Next.js middleware (from AttributeIQ → Distribution → Attribution → Next.js).
// Reports AI bots that read this site to HyGaar; shoppers pass through untouched. It does nothing until
// Vercel has HYGAAR_SITE and HYGAAR_EDGE_SECRET (Project → Settings → Environment Variables) and a redeploy.
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const BOT =
  /(GPTBot|OAI-SearchBot|ChatGPT-User|OAI-AdsBot|PerplexityBot|Perplexity-User|ClaudeBot|Claude-User|Claude-SearchBot|Googlebot|Storebot-Google|GoogleOther|meta-externalagent|meta-externalfetcher|facebookexternalhit|bingbot|Applebot|Amazonbot|DuckAssistBot|Bytespider|CCBot)/i;

const ENDPOINT =
  process.env.HYGAAR_EDGE_ENDPOINT ||
  `${(process.env.NEXT_PUBLIC_HYGAAR_TRACKING_URL || "https://communal-subtle-turtle.ngrok-free.app").replace(/\/+$/, "")}/t/b`;

export function middleware(request: NextRequest, event: NextFetchEvent) {
  hygaarBots(request, event);
  return NextResponse.next();
}

export function hygaarBots(request: NextRequest, event: NextFetchEvent) {
  const ua = request.headers.get("user-agent") || "";
  const signed = request.headers.get("signature-agent");
  if (!(BOT.test(ua) || signed) || !process.env.HYGAAR_EDGE_SECRET) return;
  const line = {
    ts: Date.now(), host: request.nextUrl.host, path: request.nextUrl.pathname, ua, origin: "middleware",
    ip: (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "").split(",")[0].trim(),
    headers: signed ? { host: request.nextUrl.host, "signature-agent": signed,
      signature: request.headers.get("signature") || "", "signature-input": request.headers.get("signature-input") || "" } : {},
  };
  event.waitUntil(send([line]));
}

async function send(lines: object[]) {
  const body = JSON.stringify(lines);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(process.env.HYGAAR_EDGE_SECRET!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
  const sig = Array.from(mac).map((b) => b.toString(16).padStart(2, "0")).join("");
  await fetch(ENDPOINT, {
    method: "POST", body,
    headers: { "Content-Type": "application/json", "X-Hygaar-Site": process.env.HYGAAR_SITE || "", "X-Hygaar-Signature": "sha256=" + sig },
  }).catch(() => {});
}

// Pages only: skip Next.js build files and images.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js)$).*)"] };
