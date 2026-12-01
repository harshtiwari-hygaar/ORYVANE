import json
import re
from pathlib import Path
from urllib.parse import urlparse
from bs4 import BeautifulSoup

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
PAGES_DIR = ROOT / "source" / "pages"
AUDIT_DIR = ROOT / "source" / "audit"
AUDIT_DIR.mkdir(parents=True, exist_ok=True)

VERIFICATION_NAMES = {
    "google-site-verification",
    "msvalidate.01",
    "facebook-domain-verification",
    "p:domain_verify",
    "yandex-verification",
    "baidu-site-verification",
    "norton-safeweb-site-verification",
}


def clean_ws(text: str | None) -> str:
    if not text:
        return ""
    return " ".join(text.split())


def extract_head(soup: BeautifulSoup) -> dict:
    html_tag = soup.find("html")
    html_attrs = dict(html_tag.attrs) if html_tag else {}
    title_el = soup.find("title")
    title = clean_ws(title_el.string if title_el and title_el.string else (title_el.get_text() if title_el else ""))

    meta_by_name = {}
    og_tags = {}
    product_og_tags = {}
    twitter_tags = {}
    verification_tags = []

    for m in soup.select("head meta"):
        name = (m.get("name") or "").strip()
        prop = (m.get("property") or "").strip()
        content = m.get("content", "")

        key_lower = name.lower()
        prop_lower = prop.lower()

        if name:
            meta_by_name.setdefault(name, []).append(content)
            if key_lower in VERIFICATION_NAMES or "verification" in key_lower:
                verification_tags.append({"name": name, "content": content})
        if prop_lower.startswith("og:"):
            og_tags.setdefault(prop, []).append(content)
        elif prop_lower.startswith("product:"):
            product_og_tags.setdefault(prop, []).append(content)
        if key_lower.startswith("twitter:") or prop_lower.startswith("twitter:"):
            tkey = name or prop
            twitter_tags.setdefault(tkey, []).append(content)

    canonical = [l.get("href") for l in soup.select('head link[rel="canonical"]') if l.get("href")]
    hreflangs = [
        {"hreflang": l.get("hreflang"), "href": l.get("href")}
        for l in soup.select('head link[rel="alternate"][hreflang]')
    ]
    prev_next = [
        {"rel": l.get("rel"), "href": l.get("href")}
        for l in soup.select("head link[rel]")
        if any(r in ["prev", "next"] for r in (l.get("rel") or []))
    ]
    favicons_manifest = [
        {"rel": l.get("rel"), "href": l.get("href"), "sizes": l.get("sizes"), "type": l.get("type")}
        for l in soup.select("head link[rel]")
        if any(
            r in ["icon", "shortcut", "apple-touch-icon", "mask-icon", "manifest"]
            for r in (l.get("rel") or [])
        )
    ]
    resource_hints = [
        {"rel": l.get("rel"), "href": l.get("href"), "as": l.get("as"), "crossorigin": l.get("crossorigin")}
        for l in soup.select("head link[rel]")
        if any(
            r in ["preload", "preconnect", "dns-prefetch", "prefetch", "modulepreload"]
            for r in (l.get("rel") or [])
        )
    ]

    return {
        "html_attrs": html_attrs,
        "lang": html_attrs.get("lang"),
        "title": title,
        "description": (meta_by_name.get("description") or [None])[0],
        "robots": (meta_by_name.get("robots") or [None])[0],
        "keywords": (meta_by_name.get("keywords") or [None])[0],
        "viewport": (meta_by_name.get("viewport") or [None])[0],
        "theme_color": (meta_by_name.get("theme-color") or [None])[0],
        "canonical": canonical,
        "hreflang": hreflangs,
        "prev_next": prev_next,
        "og": og_tags,
        "product_og": product_og_tags,
        "twitter": twitter_tags,
        "favicons_and_manifest": favicons_manifest,
        "resource_hints": resource_hints,
        "verification_meta_tags": verification_tags,
        "other_meta_names": {
            k: v
            for k, v in meta_by_name.items()
            if k.lower() not in {"description", "robots", "keywords", "viewport", "theme-color"}
            and not k.lower().startswith("twitter:")
        },
    }


def collect_types(obj) -> list[str]:
    types = []
    if isinstance(obj, dict):
        t = obj.get("@type")
        if isinstance(t, list):
            types.extend(str(x) for x in t)
        elif t:
            types.append(str(t))
        for k, v in obj.items():
            if k != "@type":
                types.extend(collect_types(v))
    elif isinstance(obj, list):
        for item in obj:
            types.extend(collect_types(item))
    return types


def extract_jsonld(soup: BeautifulSoup) -> dict:
    blocks = []
    product_count_valid = 0
    product_count_total = 0
    for idx, sc in enumerate(soup.find_all("script", attrs={"type": "application/ld+json"}), 1):
        raw_text = (sc.string if sc.string is not None else sc.get_text()) or ""
        raw_text_stripped = raw_text.strip()
        parsed = None
        parsed_prefix = None
        parse_error = None
        trailing_junk = None
        if raw_text_stripped:
            try:
                parsed = json.loads(raw_text_stripped)
            except Exception as e:
                parse_error = str(e)
                try:
                    decoder = json.JSONDecoder()
                    obj, end_idx = decoder.raw_decode(raw_text_stripped)
                    parsed_prefix = obj
                    trailing_junk = raw_text_stripped[end_idx:].strip()
                except Exception:
                    pass

        eff_obj = parsed if parsed is not None else parsed_prefix
        all_types = collect_types(eff_obj) if eff_obj is not None else []
        top_type = None
        if isinstance(eff_obj, dict):
            top_type = eff_obj.get("@type")
        elif isinstance(eff_obj, list):
            top_type = [x.get("@type") for x in eff_obj if isinstance(x, dict)]

        p_cnt = sum(1 for t in all_types if t in ("Product", "ProductGroup"))
        if parsed is not None:
            product_count_valid += p_cnt
        product_count_total += p_cnt

        blocks.append(
            {
                "index": idx,
                "location": "head" if sc.find_parent("head") else "body",
                "is_valid_json": parse_error is None,
                "top_type": top_type,
                "all_types": all_types,
                "parsed": parsed,
                "parse_error": parse_error,
                "parsed_prefix_recovered": parsed_prefix,
                "trailing_unparsed": trailing_junk,
                "raw_fallback": raw_text_stripped if parse_error else None,
            }
        )
    return {
        "block_count": len(blocks),
        "product_block_count": product_count_total,
        "product_block_valid_count": product_count_valid,
        "blocks": blocks,
    }


def extract_microdata_rdfa(soup: BeautifulSoup) -> dict:
    itemscopes = soup.find_all(attrs={"itemscope": True})
    itemprops = soup.find_all(attrs={"itemprop": True})
    rdfa_nodes = soup.find_all(attrs={"typeof": True}) + soup.find_all(attrs={"vocab": True})
    return {
        "microdata_itemscope_count": len(itemscopes),
        "microdata_itemtypes": sorted({el.get("itemtype") for el in itemscopes if el.get("itemtype")}),
        "microdata_itemprop_count": len(itemprops),
        "microdata_itemprops_sample": [
            {
                "itemprop": el.get("itemprop"),
                "tag": el.name,
                "content": el.get("content") or clean_ws(el.get_text())[:120],
            }
            for el in itemprops[:30]
        ],
        "rdfa_count": len(rdfa_nodes),
    }


def extract_embedded_data(soup: BeautifulSoup) -> dict:
    scripts_info = {
        "has_next_data": bool(soup.find("script", id="__NEXT_DATA__")),
        "has_initial_state": False,
        "has_shopify_analytics": False,
        "datalayer_pushes": [],
        "req_custom_datalayer": None,
        "cquotient_params": [],
        "gtm_container_ids": [],
        "sfcc_inline_vars": [],
        "dom_data_attributes": [],
    }
    for sc in soup.find_all("script"):
        txt = (sc.string if sc.string is not None else sc.get_text()) or ""
        if not txt:
            continue
        if "__INITIAL_STATE__" in txt:
            scripts_info["has_initial_state"] = True
        if "ShopifyAnalytics" in txt:
            scripts_info["has_shopify_analytics"] = True
        for m in re.findall(r"GTM-[A-Z0-9]+", txt):
            if m not in scripts_info["gtm_container_ids"]:
                scripts_info["gtm_container_ids"].append(m)
        if "reqCustomDataLayer" in txt:
            m_dl = re.search(r"var\s+reqCustomDataLayer\s*=\s*(\[.*?\]);", txt, re.S)
            if m_dl:
                try:
                    scripts_info["req_custom_datalayer"] = json.loads(m_dl.group(1))
                except Exception:
                    scripts_info["req_custom_datalayer"] = m_dl.group(1)[:4000]
        if "CQuotient.trackViewProduct" in txt:
            scripts_info["cquotient_params"].append(clean_ws(txt)[:600])
        if "dataLayer" in txt:
            for push_m in re.finditer(r"dataLayer\.push\s*\((\{.*?\})\s*\)", txt, re.S):
                scripts_info["datalayer_pushes"].append(push_m.group(1)[:3000])
        if any(k in txt for k in ["productData", "ecommerce", "CQuotient", "pageContext", "dw.ac", "gtmData"]):
            scripts_info["sfcc_inline_vars"].append(clean_ws(txt)[:500])

    for sel in [".product-detail", "[data-pid]", "[data-gtmdata]", "[data-product]", ".pdp-main"]:
        for el in soup.select(sel)[:15]:
            data_attrs = {k: v for k, v in el.attrs.items() if str(k).startswith("data-") or k == "class"}
            if data_attrs:
                scripts_info["dom_data_attributes"].append({"tag": el.name, "attrs": data_attrs})

    return scripts_info


def extract_headings(soup: BeautifulSoup) -> list[dict]:
    out = []
    for h in soup.find_all(["h1", "h2", "h3"]):
        txt = clean_ws(h.get_text())
        if txt or h.name == "h1":
            out.append(
                {
                    "tag": h.name,
                    "text": txt,
                    "classes": h.get("class") or [],
                }
            )
    return out


def extract_breadcrumbs(soup: BeautifulSoup) -> list[dict]:
    crumbs = []
    for a in soup.select(".breadcrumb a, nav[aria-label*='breadcrumb' i] a, .breadcrumbs a, ol.breadcrumb li"):
        if a.name == "li":
            link = a.find("a")
            crumbs.append({"text": clean_ws(a.get_text()), "href": link.get("href") if link else None})
        else:
            crumbs.append({"text": clean_ws(a.get_text()), "href": a.get("href")})
    seen = set()
    uniq = []
    for c in crumbs:
        key = (c["text"], c["href"])
        if key not in seen and c["text"]:
            seen.add(key)
            uniq.append(c)
    return uniq


def extract_accordions_and_attributes(soup: BeautifulSoup, page_type: str) -> dict:
    accordions = []
    attributes = {}
    highlights = []
    delivery_returns_text = []

    # 1. PDP Accordions (#productAccordian .product-details-info)
    for item in soup.select("#productAccordian .product-details-info, .accordion .product-details-info"):
        header = item.select_one("[role='tab'], .title")
        body = item.select_one(".accordion-content, [role='tabpanel']")
        title = clean_ws(header.get_text()) if header else ""
        # Preserve newlines/bullets nicely while cleaning extra whitespace
        raw_body = body.get_text("\n") if body else ""
        lines = [clean_ws(line) for line in raw_body.splitlines() if clean_ws(line)]
        content = "\n".join(lines)
        is_expanded_in_dom = bool(body and "show" in (body.get("class") or []))
        if title or content:
            accordions.append(
                {
                    "title": title,
                    "expanded_in_dom": is_expanded_in_dom,
                    "content": content,
                }
            )
        # Extract highlights/attributes from accordions
        if title.lower() == "product description":
            for line in lines:
                if line.startswith("•"):
                    highlights.append(line.lstrip("• ").strip())
        elif title.lower() == "product details":
            attributes["Product Details (tags)"] = lines
        elif title.lower() == "composition":
            attributes["Composition"] = content
        elif title.lower() == "model fit details":
            attributes["Model Fit Details"] = content
        elif title.lower() == "care":
            attributes["Care"] = content
        elif title.lower() == "additional details":
            for line in lines:
                if ":" in line:
                    k, v = line.split(":", 1)
                    attributes[k.strip()] = v.strip()

    # 2. General / FAQ / Policy accordions (.card inside #maincontent and .accordion-block)
    for card in soup.select("#maincontent .card, .faq-section .card, .accordion .card"):
        header = card.select_one(".card-header, button[data-toggle='collapse'], [role='tab']")
        body = card.select_one(".card-body, .collapse, .accordion-body")
        title = clean_ws(header.get_text()) if header else ""
        content = clean_ws(body.get_text()) if body else ""
        if title or content:
            accordions.append(
                {
                    "title": title,
                    "expanded_in_dom": bool(body and "show" in (body.get("class") or [])),
                    "content": content,
                }
            )

    for block in soup.select(".accordion-block"):
        if block.find_parent("header") or block.find_parent("footer"):
            continue
        header = block.select_one(".accord-title, h4, h3")
        body = block.select_one(".accord-content")
        title = clean_ws(header.get_text()) if header else ""
        content = clean_ws(body.get_text()) if body else ""
        cls = body.get("class") or [] if body else []
        expanded = bool(body and "d-none" not in cls)
        if title or content:
            accordions.append(
                {
                    "title": title,
                    "expanded_in_dom": expanded,
                    "content": content,
                }
            )

    # 3. Also check explicit attribute tables/lists if present
    for row in soup.select(".product-attributes tr, .pdp-attributes li, .attributes-table tr"):
        cols = row.find_all(["th", "td", "span", "div"], recursive=False)
        if len(cols) >= 2:
            k = clean_ws(cols[0].get_text()).rstrip(":")
            v = clean_ws(cols[1].get_text())
            if k and v:
                attributes[k] = v

    # 4. Size chart tables (deduplicated, one IN + one CM)
    size_charts = []
    seen_tables = set()
    chart_heading_el = soup.select_one(".size-chart-collapsible h2, .size-chart h2")
    chart_title = clean_ws(chart_heading_el.get_text()) if chart_heading_el else None
    for pane in soup.select(".size-charts .tab-pane, .sizechart.tab-pane"):
        tbl = pane.select_one("table")
        if not tbl:
            continue
        rows = []
        for tr in tbl.select("tr"):
            cells = [clean_ws(c.get_text()) for c in tr.select("th, td")]
            if cells:
                rows.append(cells)
        sig = (pane.get("id"), tuple(tuple(r) for r in rows))
        if rows and sig not in seen_tables:
            seen_tables.add(sig)
            size_charts.append(
                {
                    "chart_title": chart_title,
                    "unit_tab_id": pane.get("id"),
                    "rows": rows,
                }
            )

    # 5. Delivery & returns blocks
    for el in soup.select('[class*="delivery" i], [class*="shipping" i], [class*="return" i]'):
        if el.find_parent("header") or el.find_parent("footer"):
            continue
        t = clean_ws(el.get_text())
        if t and len(t) > 15 and t not in delivery_returns_text:
            delivery_returns_text.append(t[:500])

    # 6. Rating / Review summary if present
    reviews_summary = None
    if page_type == "pdp":
        rating_el = soup.select_one(".ratings-container, .pdp-rating, .product-rating, [class*='rating-summary']")
        rev_count = len(soup.select(".review-item, .js-review-item, .review-card"))
        if rating_el or rev_count:
            reviews_summary = {
                "rating_text": clean_ws(rating_el.get_text()) if rating_el else None,
                "review_items_count": rev_count,
            }

    return {
        "accordions": accordions,
        "attributes": attributes,
        "highlights": highlights,
        "size_charts": size_charts,
        "delivery_returns_snippets": delivery_returns_text[:10],
        "reviews_summary": reviews_summary,
    }


def visible_price_text(el) -> str | None:
    if not el:
        return None
    tmp = BeautifulSoup(str(el), "lxml")
    for sr in tmp.select(".sr-only"):
        sr.decompose()
    txt = clean_ws(tmp.get_text())
    return txt or clean_ws(el.get("content"))


def extract_variants_and_prices(soup: BeautifulSoup) -> dict:
    price_block = soup.select_one(".product-detail .prices, .pdp-main .prices, .prices .price")
    sale_el = soup.select_one(".prices .sales .value, .price .sales")
    list_el = soup.select_one(".prices .strike-through .value, .prices .list .value, .price .strike-through")
    discount_el = soup.select_one(".prices .discount-percentage, .discount-tag, .save-price, .discount")

    sale_val = visible_price_text(sale_el)
    list_val = visible_price_text(list_el)

    colours = []
    for ab in soup.select('.attribute[data-attr="color"], .color-attribute-wrapper, [data-attr="color"]'):
        for el in ab.select("a, button"):
            colours.append(
                {
                    "label": el.get("aria-label") or el.get("title") or el.get("data-attr-value") or clean_ws(el.get_text()),
                    "value": el.get("data-attr-value"),
                    "href": el.get("href"),
                    "data_url": el.get("data-url"),
                    "selected": "selected" in (el.get("class") or []) or bool(el.select_one(".selected")),
                    "style": el.get("style"),
                }
            )

    sizes = []
    # Check standard size attribute wrapper first, else fallback to .last-attribute-button
    size_els = soup.select('.attribute[data-attr="size"] a, .attribute[data-attr="size"] button, .attribute[data-attr="size"] option')
    if not size_els:
        size_els = soup.select(".product-detail button.color-attribute.last-attribute-button, .product-detail a.color-attribute.last-attribute-button")

    for el in size_els:
        # Remove hidden sr-only "selected" span text when reading button label
        clone_texts = [t.strip() for t in el.find_all(string=True) if not (t.parent and "sr-only" in (t.parent.get("class") or []))]
        label = clean_ws(" ".join(clone_texts))
        if not label:
            label = clean_ws(el.get_text()).replace("selected", "").strip()
        val = el.get("data-attr-value") or el.get("value") or label
        cls = el.get("class") or []
        disabled = (
            el.has_attr("disabled")
            or "unselectable" in cls
            or "disabled" in cls
            or "out-of-stock" in cls
            or el.get("aria-disabled") == "true"
        )
        selected = "selected" in cls or el.has_attr("selected") or bool(el.select_one(".selected"))
        sizes.append(
            {
                "size": label,
                "attr_value": val,
                "in_stock": not disabled,
                "selected": selected,
                "data_url": el.get("data-url") or el.get("href"),
                "classes": cls,
            }
        )

    pdp_root = soup.select_one(".product-detail[data-pid], [data-pid]")
    pid = pdp_root.get("data-pid") if pdp_root else None
    sku_el = soup.select_one(".product-id, .sku-id, [itemprop='sku']")
    sku_txt = clean_ws(sku_el.get_text()) if sku_el else None

    return {
        "pid": pid,
        "sku_text": sku_txt,
        "price_block_text": clean_ws(price_block.get_text()) if price_block else None,
        "sale_price": sale_val,
        "mrp_compare_at": list_val,
        "discount_label": clean_ws(discount_el.get_text()) if discount_el else None,
        "colours": colours,
        "sizes": sizes,
    }


def extract_images(soup: BeautifulSoup) -> dict:
    gallery_imgs = []
    other_imgs = []
    seen = set()

    # Primary PDP gallery images
    for img in soup.select(".primary-images img, .pdp-image-gallery img, .product-detail img.zoom-img"):
        src = img.get("src") or img.get("data-src") or ""
        if not src or src.startswith("data:"):
            continue
        key = (src, img.get("alt"))
        if key in seen:
            continue
        seen.add(key)
        gallery_imgs.append(
            {
                "order": len(gallery_imgs) + 1,
                "src": src,
                "data_src": img.get("data-src"),
                "srcset": img.get("srcset"),
                "sizes": img.get("sizes"),
                "alt": img.get("alt"),
                "width": img.get("width"),
                "height": img.get("height"),
                "loading": img.get("loading"),
                "classes": img.get("class") or [],
            }
        )

    # Other non-gallery images inside maincontent (badges, swatch thumbnails, fit diagram, EMI badge, collection banners)
    for img in soup.select("#maincontent img, main img"):
        src = img.get("src") or img.get("data-src") or ""
        if not src or src.startswith("data:"):
            continue
        key = (src, img.get("alt"))
        if key in seen:
            continue
        seen.add(key)
        other_imgs.append(
            {
                "src": src,
                "data_src": img.get("data-src"),
                "srcset": img.get("srcset"),
                "alt": img.get("alt"),
                "width": img.get("width"),
                "height": img.get("height"),
                "loading": img.get("loading"),
                "classes": img.get("class") or [],
            }
        )

    return {
        "count": len(gallery_imgs) if gallery_imgs else len(other_imgs),
        "gallery_count": len(gallery_imgs),
        "images": gallery_imgs if gallery_imgs else other_imgs[:30],
        "other_main_images": other_imgs[:30] if gallery_imgs else [],
    }


def extract_links_and_collection(soup: BeautifulSoup, page_type: str, final_url: str) -> dict:
    parsed = urlparse(final_url)
    related_sections = []
    for sec in soup.select(".recommendations, .einstein-carousel, [class*='recommend' i], [class*='related' i], [class*='similar' i]"):
        heading = sec.select_one("h2, h3, .title, .carousel-title")
        links = []
        for a in sec.select("a[href]"):
            h = a.get("href")
            if h and h.endswith(".html") and h not in links:
                links.append(h)
        if links or heading:
            related_sections.append(
                {
                    "heading": clean_ws(heading.get_text()) if heading else None,
                    "product_links": links[:20],
                }
            )

    collection_info = None
    if page_type == "collection":
        tiles = []
        for t in soup.select(".product-tile"):
            a = t.select_one(".pdp-link a.link") or t.select_one(".pdp-link a[href$='.html']") or t.select_one("a.link[href$='.html']") or t.select_one("a[href$='.html']")
            price = t.select_one(".price")
            tiles.append(
                {
                    "href": a.get("href") if a else None,
                    "title": clean_ws(a.get_text()) if a else None,
                    "price_text": clean_ws(price.get_text()) if price else None,
                }
            )
        more_btns = [
            {"text": clean_ws(b.get_text()), "data_url": b.get("data-url"), "classes": b.get("class") or []}
            for b in soup.select("button.more, .show-more button, .pagination a, [data-url*='search/grid']")
        ]
        filters = [
            {"text": clean_ws(f.get_text()), "href": f.get("href") or f.get("data-href")}
            for f in soup.select(".refinements a, .refinements button, .filter-bar a")[:40]
        ]
        collection_info = {
            "tile_count": len(tiles),
            "tiles": tiles,
            "pagination_or_load_more": more_btns,
            "filters_sample": filters,
        }

    return {
        "url_pattern": {
            "path": parsed.path,
            "segments": [s for s in parsed.path.split("/") if s],
            "ends_with_html": parsed.path.endswith(".html"),
            "trailing_slash": parsed.path.endswith("/"),
            "query": parsed.query,
        },
        "related_sections": related_sections,
        "collection": collection_info,
    }


def extract_page(html: str, page_type: str, final_url: str) -> dict:
    soup = BeautifulSoup(html, "lxml")
    if page_type == "home":
        # Homepage content spans div.page outside header/footer, not just #maincontent
        page_el = soup.select_one("div.page") or soup.body
        if page_el:
            tmp = BeautifulSoup(str(page_el), "lxml")
            for skip in tmp.select("header, #page-footer, footer, script, style"):
                skip.decompose()
            visible_text = clean_ws(tmp.get_text())
        else:
            visible_text = ""
        main_el = page_el
    else:
        main_el = soup.select_one("#maincontent, main") or soup.body
        visible_text = clean_ws(main_el.get_text()) if main_el else ""
    sections = []
    if main_el:
        for ch in main_el.find_all(["section", "div", "article"], recursive=False):
            cls = " ".join(ch.get("class") or [])
            cid = ch.get("id") or ""
            sections.append(f"{ch.name}#{cid}.{cls}".strip(".#"))

    return {
        "head": extract_head(soup),
        "structured_data": extract_jsonld(soup),
        "microdata_rdfa": extract_microdata_rdfa(soup),
        "embedded_data": extract_embedded_data(soup),
        "headings_h1_h3": extract_headings(soup),
        "breadcrumbs": extract_breadcrumbs(soup),
        "top_level_sections": sections[:40],
        "content_and_attributes": extract_accordions_and_attributes(soup, page_type),
        "variants_and_pricing": extract_variants_and_prices(soup),
        "images": extract_images(soup),
        "urls_and_links": extract_links_and_collection(soup, page_type, final_url),
        "main_text_length": len(visible_text),
        "main_text_preview": visible_text[:1000] if page_type in ("home", "policy") else visible_text[:400],
    }


def diff_raw_vs_rendered(raw_data: dict, ren_data: dict) -> dict:
    diffs = {}
    if raw_data["head"]["title"] != ren_data["head"]["title"]:
        diffs["title"] = {"raw": raw_data["head"]["title"], "rendered": ren_data["head"]["title"]}
    if raw_data["head"]["canonical"] != ren_data["head"]["canonical"]:
        diffs["canonical"] = {"raw": raw_data["head"]["canonical"], "rendered": ren_data["head"]["canonical"]}
    if raw_data["structured_data"]["block_count"] != ren_data["structured_data"]["block_count"]:
        diffs["jsonld_block_count"] = {
            "raw": raw_data["structured_data"]["block_count"],
            "rendered": ren_data["structured_data"]["block_count"],
        }
    if raw_data["structured_data"]["product_block_count"] != ren_data["structured_data"]["product_block_count"]:
        diffs["jsonld_product_count"] = {
            "raw": raw_data["structured_data"]["product_block_count"],
            "rendered": ren_data["structured_data"]["product_block_count"],
        }

    raw_headings = [(h["tag"], h["text"]) for h in raw_data["headings_h1_h3"]]
    ren_headings = [(h["tag"], h["text"]) for h in ren_data["headings_h1_h3"]]
    added_headings = [h for h in ren_headings if h not in raw_headings]
    if added_headings:
        diffs["headings_added_by_js"] = added_headings

    raw_acc = {a["title"]: a["content"] for a in raw_data["content_and_attributes"]["accordions"]}
    ren_acc = {a["title"]: a["content"] for a in ren_data["content_and_attributes"]["accordions"]}
    added_acc = {k: v for k, v in ren_acc.items() if k not in raw_acc or (not raw_acc[k] and v)}
    if added_acc:
        diffs["accordions_populated_by_js"] = added_acc

    acc_expanded = [
        a["title"]
        for a in ren_data["content_and_attributes"]["accordions"]
        if a["expanded_in_dom"]
        and not any(r["title"] == a["title"] and r["expanded_in_dom"] for r in raw_data["content_and_attributes"]["accordions"])
    ]
    if acc_expanded:
        diffs["accordions_expanded_by_interaction"] = acc_expanded

    raw_imgs = {i["src"] for i in raw_data["images"]["images"]}
    ren_imgs = {i["src"] for i in ren_data["images"]["images"]}
    if ren_imgs - raw_imgs:
        diffs["images_added_by_js"] = sorted(ren_imgs - raw_imgs)

    raw_rel = raw_data["urls_and_links"]["related_sections"]
    ren_rel = ren_data["urls_and_links"]["related_sections"]
    if len(ren_rel) != len(raw_rel):
        diffs["related_sections_changed"] = {"raw_count": len(raw_rel), "rendered_count": len(ren_rel)}

    if (raw_data["urls_and_links"]["collection"] or {}).get("tile_count") != (ren_data["urls_and_links"]["collection"] or {}).get("tile_count"):
        diffs["collection_tiles_changed"] = {
            "raw_count": (raw_data["urls_and_links"]["collection"] or {}).get("tile_count"),
            "rendered_count": (ren_data["urls_and_links"]["collection"] or {}).get("tile_count"),
        }

    diffs["main_text_length_raw"] = raw_data["main_text_length"]
    diffs["main_text_length_rendered"] = ren_data["main_text_length"]
    diffs["text_delta_chars"] = ren_data["main_text_length"] - raw_data["main_text_length"]
    return diffs


def main():
    http_files = sorted(PAGES_DIR.glob("*.http.json"))
    for hf in http_files:
        meta = json.loads(hf.read_text(encoding="utf-8"))
        n = meta["n"]
        raw_html = (PAGES_DIR / f"{n}.html").read_text(encoding="utf-8", errors="replace")
        ren_html = (PAGES_DIR / f"{n}.rendered.html").read_text(encoding="utf-8", errors="replace")

        raw_extracted = extract_page(raw_html, meta["page_type"], meta["final_url"])
        ren_extracted = extract_page(ren_html, meta["page_type"], meta["rendered_final_url"])
        diff = diff_raw_vs_rendered(raw_extracted, ren_extracted)

        audit = {
            "n": n,
            "page_type": meta["page_type"],
            "category": meta.get("category"),
            "http": {
                "requested_url": meta["requested_url"],
                "final_url": meta["final_url"],
                "rendered_final_url": meta["rendered_final_url"],
                "status_code": meta["status_code"],
                "rendered_status_code": meta.get("rendered_status_code"),
                "redirects": meta["redirects"],
                "headers": meta["headers"],
                "raw_bytes": meta["raw_bytes"],
                "rendered_bytes": meta["rendered_bytes"],
                "playwright_interactions": meta.get("playwright_interactions"),
            },
            "raw": raw_extracted,
            "rendered": ren_extracted,
            "rendered_only_diff": diff,
        }
        out_path = AUDIT_DIR / f"{n}.json"
        out_path.write_text(json.dumps(audit, indent=2, ensure_ascii=False), encoding="utf-8")
        print(
            f"[{n}] Extracted -> {out_path.name} | JSON-LD={raw_extracted['structured_data']['block_count']} "
            f"(prod={raw_extracted['structured_data']['product_block_count']}) | "
            f"accordions={len(ren_extracted['content_and_attributes']['accordions'])} | "
            f"imgs={ren_extracted['images']['count']} | delta={diff['text_delta_chars']} chars"
        )


if __name__ == "__main__":
    main()
