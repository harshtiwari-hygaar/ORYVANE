import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = "D:\\HyGaarGEO\\demo-store-nextjs";
const TARGETS_PATH = path.join(ROOT, "scripts", "targets.json");
const PAGES_DIR = path.join(ROOT, "source", "pages");

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const DELAY_MS = 2500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRawWithRedirects(url) {
  const redirects = [];
  let current = url;
  for (let hop = 0; hop < 10; hop++) {
    const resp = await fetch(current, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (resp.status >= 300 && resp.status < 400 && resp.headers.get("location")) {
      const loc = resp.headers.get("location");
      const nextUrl = new URL(loc, current).toString();
      redirects.push({
        status: resp.status,
        url: current,
        location: loc,
        resolved_url: nextUrl,
      });
      current = nextUrl;
      continue;
    }
    const text = await resp.text();
    const headersObj = {};
    resp.headers.forEach((v, k) => {
      headersObj[k] = v;
    });
    return {
      requested_url: url,
      final_url: current,
      status_code: resp.status,
      redirects,
      headers: headersObj,
      body: text,
    };
  }
  throw new Error(`Too many redirects for ${url}`);
}

async function expandAccordionsAndTabs(page) {
  return await page.evaluate(async () => {
    const clicked = [];
    // Expand collapsed accordions inside main content (avoid header nav menus)
    const main =
      document.querySelector("#maincontent, main, .page, body") || document.body;

    const accordionTriggers = main.querySelectorAll(
      '[data-toggle="collapse"], [data-bs-toggle="collapse"], .card-header button, .accordion-button, .pdp-accordion button, .collapsible-title, .faq-question, .accordion-block .accord-title'
    );
    for (const el of accordionTriggers) {
      if (el.closest("header, nav.navbar, .site-header, .menu-group")) continue;
      if (el.classList.contains("share-icons") || el.closest(".share-icons")) continue;
      if (el.classList.contains("accord-title")) {
        try {
          el.click();
          clicked.push((el.textContent || "").trim().slice(0, 80));
          await new Promise((r) => setTimeout(r, 50));
        } catch {}
        continue;
      }
      const expanded = el.getAttribute("aria-expanded");
      const isCollapsed =
        expanded === "false" || el.classList.contains("collapsed");
      const targetSel =
        el.getAttribute("data-target") ||
        el.getAttribute("data-bs-target") ||
        (el.tagName === "A" && el.getAttribute("href")?.startsWith("#")
          ? el.getAttribute("href")
          : null);
      let targetOpen = false;
      if (targetSel && targetSel.startsWith("#") && targetSel.length > 1) {
        const panel = document.querySelector(targetSel);
        if (panel && panel.classList.contains("show")) targetOpen = true;
      }
      if (isCollapsed || (targetSel && !targetOpen)) {
        try {
          el.click();
          clicked.push(
            (el.textContent || "").trim().slice(0, 80) || el.className
          );
          await new Promise((r) => setTimeout(r, 150));
        } catch {}
      }
    }
    // Ensure all accordion/FAQ panels remain open simultaneously (Bootstrap data-parent closes siblings)
    for (const panel of main.querySelectorAll("#productAccordian .accordion-content, .faq-section .collapse, .card .collapse")) {
      if (!panel.closest("header, nav.navbar")) {
        panel.classList.add("show");
      }
    }
    for (const panel of main.querySelectorAll(".accordion-block .accord-content")) {
      if (!panel.closest("header, nav.navbar")) {
        panel.classList.remove("d-none");
        panel.classList.add("show");
      }
    }

    // Also inspect tabs inside main content (don't lose default tab if mutating; record tab names)
    const tabs = [];
    for (const t of main.querySelectorAll('[role="tab"], .nav-tabs .nav-link')) {
      if (t.closest("header, nav.navbar")) continue;
      tabs.push((t.textContent || "").trim());
    }
    return { clicked, tabs };
  });
}

async function main() {
  fs.mkdirSync(PAGES_DIR, { recursive: true });
  const targets = JSON.parse(fs.readFileSync(TARGETS_PATH, "utf-8"));
  const filterArg = process.argv.slice(2).join(","); // optional comma-separated NN list
  const filterSet = filterArg
    ? new Set(filterArg.split(",").map((s) => s.trim().padStart(2, "0")))
    : null;

  const selected = filterSet
    ? targets.filter((t) => filterSet.has(t.n))
    : targets;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: USER_AGENT,
    locale: "en-IN",
    viewport: { width: 1440, height: 900 },
  });

  try {
    for (const item of selected) {
      const { n, url, page_type } = item;
      console.log(`[${n}] Capturing ${page_type}: ${url}`);

      // 1. Raw HTTP capture
      const raw = await fetchRawWithRedirects(url);
      if ([403, 429].includes(raw.status_code)) {
        throw new Error(
          `Blocked with HTTP ${raw.status_code} at ${url}`
        );
      }
      const rawPath = path.join(PAGES_DIR, `${n}.html`);
      fs.writeFileSync(rawPath, raw.body, "utf-8");

      await sleep(DELAY_MS);

      // 2. Rendered Playwright capture
      const page = await context.newPage();
      let renderStatus = null;
      page.on("response", (resp) => {
        if (resp.url() === url && renderStatus === null) {
          renderStatus = resp.status();
        }
      });

      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      try {
        await page.waitForLoadState("networkidle", { timeout: 12000 });
      } catch {
        // Third-party analytics may stay open; proceed after extra settle
      }
      await page.waitForTimeout(1500);

      // Scroll down to trigger any lazy observers, then back up
      await page.evaluate(async () => {
        window.scrollTo(0, document.body.scrollHeight / 2);
        await new Promise((r) => setTimeout(r, 400));
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise((r) => setTimeout(r, 400));
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(500);

      const interactionInfo = await expandAccordionsAndTabs(page);
      await page.waitForTimeout(500);

      const renderedHtml = await page.content();
      const renderedUrl = page.url();
      await page.close();

      const renderedPath = path.join(PAGES_DIR, `${n}.rendered.html`);
      fs.writeFileSync(renderedPath, renderedHtml, "utf-8");

      const httpMeta = {
        n,
        page_type,
        category: item.category || null,
        requested_url: raw.requested_url,
        final_url: raw.final_url,
        rendered_final_url: renderedUrl,
        status_code: raw.status_code,
        rendered_status_code: renderStatus,
        redirects: raw.redirects,
        headers: raw.headers,
        raw_bytes: Buffer.byteLength(raw.body, "utf-8"),
        rendered_bytes: Buffer.byteLength(renderedHtml, "utf-8"),
        playwright_interactions: interactionInfo,
      };
      fs.writeFileSync(
        path.join(PAGES_DIR, `${n}.http.json`),
        JSON.stringify(httpMeta, null, 2),
        "utf-8"
      );

      console.log(
        `  -> raw=${raw.status_code} (${httpMeta.raw_bytes} B) | rendered (${httpMeta.rendered_bytes} B) | clicked=${interactionInfo.clicked.length}`
      );
      await sleep(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
  console.log("Capture complete.");
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
