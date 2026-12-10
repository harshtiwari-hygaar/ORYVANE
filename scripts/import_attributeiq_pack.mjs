// Turns the unzipped AttributeIQ delivery pack in catalog/attributeiq_pack/ into catalog/attributeiq.json,
// which the product pages read at build time. Runs automatically before `npm run build` and `npm run dev`.
//
// To update: unzip the new pack from AttributeIQ, replace the whole catalog/attributeiq_pack/ folder
// with it, then build (or push; Vercel builds on push).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packDir = path.join(root, "catalog", "attributeiq_pack");
const outFile = path.join(root, "catalog", "attributeiq.json");

function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v !== "")) rows.push(row);
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const out = { pack: null, products: {} };

if (fs.existsSync(path.join(packDir, "manifest.json"))) {
  const manifest = JSON.parse(fs.readFileSync(path.join(packDir, "manifest.json"), "utf8"));
  out.pack = { version: manifest.version ?? manifest.pack_version ?? null, created: manifest.created_at ?? manifest.created ?? null };

  const entry = (sku) => (out.products[sku] ??= { seo: null, jsonld: null, html: null });

  const seoPath = path.join(packDir, "csv", "seo_meta.csv");
  if (fs.existsSync(seoPath)) {
    for (const r of parseCsv(fs.readFileSync(seoPath, "utf8"))) {
      if (r.sku && (r.seo_title || r.meta_description)) {
        entry(r.sku).seo = { title: r.seo_title || null, description: r.meta_description || null };
      }
    }
  }
  for (const [dir, key, read] of [
    ["jsonld", "jsonld", (p) => JSON.parse(fs.readFileSync(p, "utf8"))],
    ["html", "html", (p) => fs.readFileSync(p, "utf8").trim()],
  ]) {
    const d = path.join(packDir, dir);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      const sku = f.replace(/\.(json|html)$/, "");
      entry(sku)[key] = read(path.join(d, f));
    }
  }
}

// The open/close script must be served as its own file (frameworks don't run scripts inside inserted HTML).
const jsSrc = path.join(packDir, "templates", "agent-block.js");
const jsDir = path.join(root, "public", "attributeiq");
fs.mkdirSync(jsDir, { recursive: true });
if (fs.existsSync(jsSrc)) fs.copyFileSync(jsSrc, path.join(jsDir, "agent-block.js"));

fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(
  out.pack
    ? `AttributeIQ pack ${out.pack.version ?? ""}: ${Object.keys(out.products).length} product(s) -> catalog/attributeiq.json`
    : "No AttributeIQ pack in catalog/attributeiq_pack/ (product pages build without it)."
);
