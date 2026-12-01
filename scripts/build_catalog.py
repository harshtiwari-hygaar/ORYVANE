import html
import json
import re
from pathlib import Path
from urllib.parse import urlparse
from bs4 import BeautifulSoup, Comment

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
AUDIT_DIR = ROOT / "source" / "audit"
PAGES_DIR = ROOT / "source" / "pages"
CATALOG_DIR = ROOT / "catalog"
CATALOG_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST = json.loads((CATALOG_DIR / "image_manifest.json").read_text(encoding="utf-8")) if (CATALOG_DIR / "image_manifest.json").exists() else {"products": {}, "banners": {}, "sizecharts": {}}


def brand_swap(text: str | None) -> str:
    if not text:
        return ""
    out = text
    # Email & domain first
    out = re.sub(r"customercare@pepejeans\.in", "support@oryvane.example", out, flags=re.IGNORECASE)
    out = re.sub(r"https?://(www\.)?pepejeans\.in", "https://oryvane.vercel.app", out, flags=re.IGNORECASE)
    out = re.sub(r"(www\.)?pepejeans\.in", "oryvane.vercel.app", out, flags=re.IGNORECASE)
    out = re.sub(r"pepejeans\.com", "oryvane.example", out, flags=re.IGNORECASE)
    # Company & brand variants
    out = re.sub(r"Pepe Jeans India Ltd\.?", "ORYVANE Apparel Pvt. Ltd.", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans London,\s*India", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans India", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans London", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"pepe-?jeans", "oryvane", out, flags=re.IGNORECASE)
    # Standalone word Pepe (not inside words)
    out = re.sub(r"\bPepe\b", "ORYVANE", out, flags=re.IGNORECASE)
    # Fix double spaces if any
    return out


def clean_meta(text: str | None) -> str:
    if not text:
        return ""
    s = html.unescape(brand_swap(text))
    s = re.sub(r"\s*&&\s*", " & ", s)
    return " ".join(s.split())


def parse_inr(val: str | None) -> int | None:
    if not val:
        return None
    digits = re.sub(r"[^\d.]", "", val)
    if not digits:
        return None
    return int(round(float(digits)))


def clean_care_lines(text: str) -> list[str]:
    # Source sometimes has literal <BR>...</BR> tags inside text
    cleaned = re.sub(r"</?BR>", "\n", text, flags=re.IGNORECASE)
    lines = []
    for line in cleaned.splitlines():
        s = " ".join(line.split()).strip("•").strip()
        if s:
            lines.append(s)
    if len(lines) == 1 and "," in lines[0]:
        lines = [part.strip() for part in lines[0].split(",") if part.strip()]
    return lines


def format_description_html(desc: str) -> str:
    swapped = brand_swap(desc)
    parts = [p.strip() for p in swapped.split("\n\n") if p.strip()]
    html_parts = []
    for p in parts:
        lines = [l.strip() for l in p.splitlines() if l.strip()]
        bullets = [l.lstrip("• ").strip() for l in lines if l.startswith("•")]
        non_bullets = [l for l in lines if not l.startswith("•")]
        if non_bullets:
            html_parts.append("<p>" + " ".join(non_bullets) + "</p>")
        if bullets:
            html_parts.append("<ul>" + "".join(f"<li>{b}</li>" for b in bullets) + "</ul>")
    return "\n".join(html_parts)


def build_products(img_manifest: dict) -> list[dict]:
    products = []
    for i in range(1, 21):
        n = f"{i:02d}"
        audit = json.loads((AUDIT_DIR / f"{n}.json").read_text(encoding="utf-8"))
        raw_html = (PAGES_DIR / f"{n}.html").read_text(encoding="utf-8")
        soup = BeautifulSoup(raw_html, "lxml")

        raw = audit["raw"]
        ren = audit["rendered"]
        vp = ren["variants_and_pricing"]
        ean = vp["pid"]
        url_path = raw["urls_and_links"]["url_pattern"]["path"]
        slug = url_path.strip("/").split("/")[0]

        # Extract Product JSON-LD (parsed or recovered prefix)
        b2 = raw["structured_data"]["blocks"][1]
        ld_prod = b2["parsed"] or b2["parsed_prefix_recovered"] or {}

        mpn = ld_prod.get("mpn") or ""
        master_url = (ld_prod.get("isVariantOf") or {}).get("url") or f"https://www.pepejeans.in/{slug}/{mpn}.html"
        master_path = urlparse(master_url).path
        master_slug = master_path.strip("/").split("/")[0]

        title = brand_swap(ld_prod.get("name") or (raw["headings_h1_h3"][0]["text"] if raw["headings_h1_h3"] else ""))
        desc_raw = ld_prod.get("description") or ""
        desc_swapped = brand_swap(desc_raw)

        # Badges from raw DOM
        badges = []
        for b in soup.select(".product-detail .product-badge, .product-detail .badge-label, .product-detail .pdp-badge"):
            bt = " ".join(b.get_text().split())
            if bt and bt not in badges:
                badges.append(bt)

        # Pricing
        sale_price = parse_inr(vp.get("sale_price")) or int(round(float((ld_prod.get("offers") or {}).get("price", 0))))
        mrp = parse_inr(vp.get("mrp_compare_at"))
        discount_label = vp.get("discount_label")
        discount_pct = int(re.sub(r"[^\d]", "", discount_label)) if discount_label else None

        # Colours & Swatches
        swatch_imgs = {}
        for om in ren["images"].get("other_main_images", []):
            src = om.get("src", "")
            if "-20." in src:
                full = src if src.startswith("http") else f"https://www.pepejeans.in{src}"
                local = img_manifest.get("banners", {}).get(full)
                swatch_imgs[len(swatch_imgs)] = local

        colours = []
        for idx, c in enumerate(vp.get("colours", [])):
            cname = re.sub(r"^Select color\s+", "", c.get("label", ""), flags=re.IGNORECASE).strip()
            colours.append(
                {
                    "name": cname,
                    "selected": bool(c.get("selected")),
                    "swatch_image": swatch_imgs.get(idx),
                }
            )

        # Sizes
        sizes = [
            {
                "size": s["size"],
                "in_stock": bool(s["in_stock"]),
                "selected": bool(s["selected"]),
            }
            for s in vp.get("sizes", [])
        ]

        # Images (use manifest local paths)
        manifest_imgs = img_manifest.get("products", {}).get(ean, [])
        images = []
        for idx, im in enumerate(ren["images"]["images"]):
            src = im["src"]
            full_src = src if src.startswith("http") else f"https://www.pepejeans.in{src}"
            local_path = None
            if idx < len(manifest_imgs) and manifest_imgs[idx].get("local_path"):
                local_path = manifest_imgs[idx]["local_path"]
            else:
                fname = full_src.split("/")[-1]
                local_path = f"/images/products/{ean}/{fname}"
            images.append(
                {
                    "order": idx + 1,
                    "local_path": local_path,
                    "alt": brand_swap(im.get("alt") or f"{title}, , large image number {idx}"),
                    "loading": im.get("loading") or ("eager" if idx == 0 else "lazy"),
                }
            )

        # Size chart diagram image
        sc_img_local = None
        for om in ren["images"].get("other_main_images", []):
            src = om.get("src", "")
            if "banners" in src or "size" in (om.get("alt") or "").lower():
                full = src if src.startswith("http") else f"https://www.pepejeans.in{src}"
                sc_img_local = img_manifest.get("sizecharts", {}).get(full)

        # Accordions & attributes cleaned
        accordions = []
        for acc in ren["content_and_attributes"]["accordions"]:
            atitle = acc["title"]
            acontent = brand_swap(acc["content"])
            if atitle.lower() == "care":
                items = clean_care_lines(acontent)
                acontent = "\n".join(items)
            elif atitle.lower() in ("product details", "additional details"):
                items = [l.strip() for l in acontent.splitlines() if l.strip()]
            else:
                items = []
            accordions.append(
                {
                    "title": atitle,
                    "content": acontent,
                    "items": items,
                }
            )

        attrs = {}
        for k, v in ren["content_and_attributes"]["attributes"].items():
            if isinstance(v, list):
                attrs[k] = [brand_swap(x) for x in v]
            else:
                s = brand_swap(v)
                if k == "Care":
                    s = ", ".join(clean_care_lines(s))
                attrs[k] = s

        # Size chart tables
        sc_raw = ren["content_and_attributes"]["size_charts"]
        size_chart = {
            "title": sc_raw[0]["chart_title"] if sc_raw else "SIZE CHART",
            "image": sc_img_local,
            "in": sc_raw[0]["rows"] if len(sc_raw) >= 1 else [],
            "cm": sc_raw[1]["rows"] if len(sc_raw) >= 2 else [],
        }

        # Breadcrumbs
        breadcrumbs = [
            {"text": brand_swap(b["text"]), "href": "/new-arrivals/men" if b["href"] else None}
            for b in raw["breadcrumbs"]
        ]
        # Keep category-like breadcrumb paths accurate (all linking inside ORYVANE; non-built subcats go to /new-arrivals/men or exact path)
        raw_breadcrumbs = [
            {"text": brand_swap(b["text"]), "href": urlparse(b["href"]).path if b["href"] else None}
            for b in raw["breadcrumbs"]
        ]

        # Clean SEO meta
        head = raw["head"]
        seo = {
            "title": clean_meta(head["title"]),
            "description": clean_meta(head["description"]),
            "keywords": clean_meta(head["keywords"]),
            "robots": head["robots"] or "index, follow",
            "og": {
                "type": (head["og"].get("og:type") or ["product"])[0],
                "site_name": "ORYVANE",
                "title": clean_meta((head["og"].get("og:title") or [head["title"]])[0]),
                "description": clean_meta((head["og"].get("og:description") or [head["description"]])[0]),
                "price_amount": (head["og"].get("og:price:amount") or [f"{sale_price:.2f}"])[0],
                "price_currency": "INR",
            },
        }

        products.append(
            {
                "n": n,
                "category": audit["category"],
                "slug": slug,
                "ean": ean,
                "mpn": mpn,
                "master_slug": master_slug,
                "url_path": url_path,
                "master_url_path": master_path,
                "sku": ld_prod.get("sku") or f"{mpn}_{ean}",
                "default_size": ld_prod.get("size") or (sizes[0]["size"] if sizes else ""),
                "title": title,
                "badges": badges,
                "breadcrumbs": raw_breadcrumbs,
                "pricing": {
                    "currency": "INR",
                    "sale_price": sale_price,
                    "sale_price_formatted": vp.get("sale_price") or f"₹{sale_price:,}",
                    "sale_price_decimal": f"{sale_price:.2f}",
                    "mrp": mrp,
                    "mrp_formatted": vp.get("mrp_compare_at"),
                    "discount_percent": discount_pct,
                    "discount_label": discount_label,
                    "tax_label": "Inclusive of all taxes",
                },
                "colours": colours,
                "sizes": sizes,
                "images": images,
                "description": desc_swapped,
                "description_html": format_description_html(desc_raw),
                "highlights": [brand_swap(h) for h in ren["content_and_attributes"]["highlights"]],
                "accordions": accordions,
                "attributes": attrs,
                "size_chart": size_chart,
                "delivery_text": "Free delivery by 3 - 5 days",
                "seo": seo,
            }
        )

    # Assign related_n ("You may also like" = 6 items from catalog, "Complete the look" = 2 items from complementary categories)
    all_ns = [p["n"] for p in products]
    by_cat = {}
    for p in products:
        by_cat.setdefault(p["category"], []).append(p["n"])

    for idx, p in enumerate(products):
        same_cat = [x for x in by_cat.get(p["category"], []) if x != p["n"]]
        others = [x for x in all_ns if x != p["n"] and x not in same_cat]
        you_may_like = (same_cat + others[idx % 6 :] + others)[:6]
        comp_cats = {"jeans": ["shirt", "t-shirt", "jacket"], "trouser": ["shirt", "t-shirt", "jacket"], "shirt": ["jeans", "trouser"], "t-shirt": ["jeans", "trouser", "jacket"], "jacket": ["jeans", "t-shirt", "trouser"]}
        comp_pool = []
        for cc in comp_cats.get(p["category"], ["jeans"]):
            comp_pool.extend(by_cat.get(cc, []))
        complete_look = [x for x in comp_pool if x not in you_may_like][:2]
        if len(complete_look) < 2:
            complete_look = comp_pool[:2]
        p["related"] = {
            "you_may_like": you_may_like,
            "complete_the_look": complete_look,
        }

    return products


def clean_policy_html(html_str: str, img_manifest: dict) -> str:
    soup = BeautifulSoup(html_str, "lxml")
    mc = soup.select_one("#maincontent")
    if not mc:
        return ""
    for tag in mc.select("script, style, noscript, #page-footer, #cart-footer-container, footer, .d-none"):
        tag.decompose()
    # Strip HTML comments (e.g. dwMarker / END_dwmarker)
    for c in mc.find_all(string=lambda text: isinstance(text, Comment)):
        c.extract()
    # Remove duplicate top breadcrumb row inside SFCC body and duplicate H1 (rendered by PolicyPageRenderer)
    for row in mc.select(".col-12.text-center.mt-3"):
        row.decompose()
    for h1 in mc.select("h1"):
        h1.decompose()
    # Unwrap malformed <except> tag from SFCC content
    for ex in mc.find_all("except"):
        ex.unwrap()
    # Strip inline styles (MS Word Calibri / layout styles)
    for el in mc.find_all(True):
        if el.has_attr("style"):
            del el["style"]
    # Rewrite img src to local /images/banners/ if present
    for im in mc.select("img"):
        src = (im.get("src") or im.get("data-src") or "").strip()
        if src:
            full = src if src.startswith("http") else f"https://www.pepejeans.in{src}"
            fname = urlparse(full).path.split("/")[-1]
            local = img_manifest.get("banners", {}).get(full) or f"/images/banners/{fname}"
            im["src"] = local
            if im.has_attr("data-src"):
                del im["data-src"]
        if im.get("alt"):
            im["alt"] = brand_swap(im["alt"])
    # Rewrite links pointing to pepejeans.in or missing SFCC utility routes
    for a in mc.select("a[href]"):
        href = a["href"].strip()
        if "pepejeans.in" in href:
            href = urlparse(href).path or "/"
        if href in ("customercare@pepejeans.in", "support@oryvane.example"):
            href = "mailto:support@oryvane.example"
        elif href in ("/store-locator/", "/custom-studio.html", "/trackorder/", "/login/"):
            href = "/new-arrivals/men"
        a["href"] = href
    inner = "".join(str(ch) for ch in mc.contents)
    inner = re.sub(r"dwMarker=\"content\"\s+dwContentID=\"[^\"]+\"", "", inner)
    inner = inner.replace("END_dwmarker", "")
    return brand_swap(inner).strip()


def build_policies(img_manifest: dict) -> dict:
    policies = {}
    for i in range(23, 32):
        n = f"{i:02d}"
        audit = json.loads((AUDIT_DIR / f"{n}.json").read_text(encoding="utf-8"))
        raw_html = (PAGES_DIR / f"{n}.html").read_text(encoding="utf-8")
        path = audit["raw"]["urls_and_links"]["url_pattern"]["path"]
        head = audit["raw"]["head"]

        # Extract FAQs cleanly for page 28
        faqs = []
        if n == "28":
            for acc in audit["rendered"]["content_and_attributes"]["accordions"]:
                faqs.append({"question": brand_swap(acc["title"]), "answer": brand_swap(acc["content"])})

        # Extract fit guide banners for page 29
        fit_banners = []
        if n == "29":
            for im in audit["rendered"]["images"]["images"]:
                src = im["src"]
                fname = urlparse(src).path.split("/")[-1]
                fit_banners.append(
                    {
                        "src": img_manifest.get("banners", {}).get(src) or f"/images/banners/{fname}",
                        "alt": fname.replace(".webp", "").replace("-", " ").replace("_", " ").title(),
                    }
                )

        policies[path] = {
            "n": n,
            "category": audit["category"],
            "path": path,
            "h1": brand_swap(audit["raw"]["headings_h1_h3"][0]["text"]) if audit["raw"]["headings_h1_h3"] and audit["raw"]["headings_h1_h3"][0]["tag"] == "h1" else None,
            "seo": {
                "title": clean_meta(head["title"]),
                "description": clean_meta(head["description"]),
                "keywords": clean_meta(head["keywords"]),
                "robots": head["robots"],
                "og": {
                    k: [clean_meta(v) for v in vals]
                    for k, vals in head["og"].items()
                },
            },
            "breadcrumbs": [
                {"text": brand_swap(b["text"]), "href": urlparse(b["href"]).path if b["href"] else None}
                for b in audit["raw"]["breadcrumbs"]
            ],
            "body_html": clean_policy_html(raw_html, img_manifest),
            "faqs": faqs,
            "fit_banners": fit_banners,
        }
    return policies


def build_site_data(img_manifest: dict) -> dict:
    # Collection (21)
    d21 = json.loads((AUDIT_DIR / "21.json").read_text(encoding="utf-8"))
    s21 = BeautifulSoup((PAGES_DIR / "21.html").read_text(encoding="utf-8"), "lxml")
    cf = s21.select_one(".category-footer")
    if cf:
        for sc in cf.select("style, script"):
            sc.decompose()
    # Extract FAQPage block
    faq_ld = None
    for b in d21["raw"]["structured_data"]["blocks"]:
        if b["top_type"] == "FAQPage":
            faq_ld = b["parsed"]
    faq_questions = []
    if faq_ld:
        for q in faq_ld.get("mainEntity", []):
            faq_questions.append(
                {
                    "question": brand_swap(q["name"]),
                    "answer": brand_swap(q["acceptedAnswer"]["text"]),
                }
            )

    # Extract clean collection SEO prose headings + paragraphs
    col_seo_sections = []
    if cf:
        for el in cf.select("h2, p"):
            txt = " ".join(el.get_text().split())
            if not txt or txt.startswith("Q.") or txt.startswith("Answer:"):
                continue
            col_seo_sections.append({"tag": el.name, "text": brand_swap(txt)})

    # Home (22)
    d22 = json.loads((AUDIT_DIR / "22.json").read_text(encoding="utf-8"))
    s22 = BeautifulSoup((PAGES_DIR / "22.rendered.html").read_text(encoding="utf-8"), "lxml")
    home_tiles = []
    for im in d22["rendered"]["images"]["images"]:
        src = im["src"]
        local = img_manifest.get("banners", {}).get(src) or f"/images/banners/{urlparse(src).path.split('/')[-1]}"
        home_tiles.append({"src": local, "alt": brand_swap(im.get("alt") or "")})

    # Extract homepage SEO paragraphs & headings
    home_seo_blocks = []
    for el in s22.select(".seo-content h3, .seo-content p, .footer-seo h3, .footer-seo p, .seo-text-block h3, .seo-text-block p"):
        t = " ".join(el.get_text().split())
        if t:
            home_seo_blocks.append({"tag": el.name, "text": brand_swap(t)})
    if not home_seo_blocks:
        # fallback: find h3 "All About Pepe Jeans India:" parent
        for h in s22.find_all("h3"):
            if "All About" in h.get_text():
                parent = h.parent
                for ch in parent.find_all(["h3", "p", "h1"]):
                    t = " ".join(ch.get_text().split())
                    if t:
                        home_seo_blocks.append({"tag": ch.name, "text": brand_swap(t)})
                break

    h21 = d21["raw"]["head"]
    h22 = d22["raw"]["head"]

    return {
        "brand_name": "ORYVANE",
        "support_phone": "18002030543",
        "support_email": "support@oryvane.example",
        "home": {
            "seo": {
                "title": clean_meta(h22["title"]),
                "description": clean_meta(h22["description"]),
                "keywords": clean_meta(h22["keywords"]),
                "robots": h22["robots"] or "index,follow",
            },
            "h1": "Shop the latest Jeans For Men & Women Online at ORYVANE.",
            "alternate_name": "Denim Jeans, Clothing for Men, Clothing for women, Jeans for Men, Jeans for Women, Shirts, T-Shirts, Jackets,",
            "hero_and_category_tiles": home_tiles,
            "seo_blocks": home_seo_blocks,
        },
        "collection": {
            "path": "/new-arrivals/men",
            "h1": "New Arrivals for Men",
            "seo": {
                "title": clean_meta(h21["title"]),
                "description": clean_meta(h21["description"]),
                "keywords": clean_meta(h21["keywords"]),
                "robots": h21["robots"] or "index,follow",
                "og_title": clean_meta((h21["og"].get("og:title") or [h21["title"]])[0]),
                "og_description": clean_meta((h21["og"].get("og:description") or [h21["description"]])[0]),
            },
            "breadcrumbs": [
                {"text": "Home", "href": "/"},
                {"text": "New Arrivals", "href": "/new-arrivals/men"},
                {"text": "Men", "href": None},
            ],
            "seo_sections": col_seo_sections[:12],
            "faqs": faq_questions,
        },
    }


def main():
    img_manifest = json.loads((CATALOG_DIR / "image_manifest.json").read_text(encoding="utf-8")) if (CATALOG_DIR / "image_manifest.json").exists() else {"products": {}, "banners": {}, "sizecharts": {}}
    products = build_products(img_manifest)
    policies = build_policies(img_manifest)
    site = build_site_data(img_manifest)

    (CATALOG_DIR / "products.json").write_text(json.dumps(products, indent=2, ensure_ascii=False), encoding="utf-8")
    (CATALOG_DIR / "policies.json").write_text(json.dumps(policies, indent=2, ensure_ascii=False), encoding="utf-8")
    (CATALOG_DIR / "site.json").write_text(json.dumps(site, indent=2, ensure_ascii=False), encoding="utf-8")

    # Sanity check: zero leftover "pepe" anywhere in catalog JSONs!
    for fn in ["products.json", "policies.json", "site.json"]:
        txt = (CATALOG_DIR / fn).read_text(encoding="utf-8")
        hits = [m.group(0) for m in re.finditer(r"pepe\w*", txt, re.IGNORECASE)]
        # Exclude source_url keys in products.json when checking, or inspect them separately
        if fn == "products.json":
            cleaned = re.sub(r'"source_url":\s*"[^"]*"', "", txt)
            hits = [m.group(0) for m in re.finditer(r"pepe\w*", cleaned, re.IGNORECASE)]
        print(f"{fn}: wrote cleanly | leftover pepe matches (excl source_url) = {hits[:10]}")


if __name__ == "__main__":
    main()
