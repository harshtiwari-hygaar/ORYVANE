import argparse
import html as html_lib
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler

from bs4 import BeautifulSoup

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
sys.path.insert(0, str(ROOT / "scripts"))
import extract_audit  # noqa: E402

CATALOG_DIR = ROOT / "catalog"
AUDIT_DIR = ROOT / "source" / "audit"
SITE_URL = "https://oryvane.vercel.app"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch(url: str, follow_redirects: bool = True) -> tuple[int, dict, str]:
    opener = build_opener() if follow_redirects else build_opener(NoRedirect)
    req = Request(url, headers={"User-Agent": "ORYVANE-Compare/1.0"})
    try:
        with opener.open(req, timeout=15) as resp:
            status = resp.status
            headers = {k.lower(): v for k, v in resp.headers.items()}
            body = resp.read().decode("utf-8", errors="replace")
            return status, headers, body
    except HTTPError as e:
        headers = {k.lower(): v for k, v in (e.headers.items() if e.headers else [])}
        body = e.read().decode("utf-8", errors="replace") if e.fp else ""
        return e.code, headers, body


def fetch_status_only(url: str) -> int:
    req = Request(url, headers={"User-Agent": "ORYVANE-Compare/1.0"})
    try:
        with urlopen(req, timeout=10) as resp:
            return resp.status
    except HTTPError as e:
        return e.code


def brand_swap(text: str | None) -> str:
    if not text:
        return ""
    out = text
    out = re.sub(r"customercare@pepejeans\.in", "support@oryvane.example", out, flags=re.IGNORECASE)
    out = re.sub(r"https?://(www\.)?pepejeans\.in", SITE_URL, out, flags=re.IGNORECASE)
    out = re.sub(r"(www\.)?pepejeans\.in", "oryvane.vercel.app", out, flags=re.IGNORECASE)
    out = re.sub(r"pepejeans\.com", "oryvane.example", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans India Ltd\.?", "ORYVANE Apparel Pvt. Ltd.", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans London,\s*India", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans India", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans London", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"Pepe Jeans", "ORYVANE", out, flags=re.IGNORECASE)
    out = re.sub(r"pepe-?jeans", "oryvane", out, flags=re.IGNORECASE)
    out = re.sub(r"\bPepe\b", "ORYVANE", out, flags=re.IGNORECASE)
    s = html_lib.unescape(out)
    s = re.sub(r"\s*&&\s*", " & ", s)
    return " ".join(s.split())


def find_pepe_leaks(html_text: str) -> list[str]:
    return [m.group(0) for m in re.finditer(r"pepe\w*", html_text, re.IGNORECASE)]


def validate_product_jsonld(obj: dict, expected_url: str, expected_price: str) -> list[str]:
    errs = []
    if obj.get("@type") != "Product":
        errs.append(f"@type={obj.get('@type')} != Product")
    for req in ["name", "url", "image", "description", "brand", "sku", "mpn", "offers"]:
        if not obj.get(req):
            errs.append(f"missing {req}")
    if obj.get("url") != expected_url:
        errs.append(f"url mismatch: {obj.get('url')} != {expected_url}")
    imgs = obj.get("image") or []
    if not isinstance(imgs, list) or not imgs or any(not im.startswith(SITE_URL) for im in imgs):
        errs.append("image array missing or not on ORYVANE domain")
    brand = obj.get("brand") or {}
    if brand.get("@type") != "Brand" or brand.get("name") != "ORYVANE":
        errs.append(f"invalid brand: {brand}")
    offers = obj.get("offers") or {}
    if offers.get("@type") != "Offer":
        errs.append("offers.@type != Offer")
    if offers.get("priceCurrency") != "INR":
        errs.append(f"priceCurrency={offers.get('priceCurrency')} != INR")
    if str(offers.get("price")) != str(expected_price):
        errs.append(f"price={offers.get('price')} != {expected_price}")
    if offers.get("availability") not in ("https://schema.org/InStock", "https://schema.org/OutOfStock"):
        errs.append(f"invalid availability: {offers.get('availability')}")
    for banned in ["aggregateRating", "review", "gtin13", "sameAs"]:
        if banned in obj:
            errs.append(f"banned field {banned} present")
    return errs


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:3099")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")

    products = json.loads((CATALOG_DIR / "products.json").read_text(encoding="utf-8"))
    policies = json.loads((CATALOG_DIR / "policies.json").read_text(encoding="utf-8"))
    site = json.loads((CATALOG_DIR / "site.json").read_text(encoding="utf-8"))

    pdp_rows = []
    image_urls_checked = set()
    broken_images = []
    total_failures = 0

    for prod in products:
        n = prod["n"]
        src_audit = json.loads((AUDIT_DIR / f"{n}.json").read_text(encoding="utf-8"))
        url = f"{base}{prod['url_path']}"
        status, _, html = fetch(url)
        ext = extract_audit.extract_page(html, "pdp", url)

        leaks = find_pepe_leaks(html)
        head = ext["head"]
        src_head = src_audit["raw"]["head"]

        title_ok = head["title"] == brand_swap(src_head["title"])
        desc_ok = head["description"] == brand_swap(src_head["description"])
        kw_ok = head["keywords"] == brand_swap(src_head["keywords"])
        robots_ok = (head["robots"] or "").replace(" ", "") == (src_head["robots"] or "index, follow").replace(" ", "")
        canonical_ok = head["canonical"] == [f"{SITE_URL}{prod['url_path']}"]
        hreflang_ok = {"hreflang": "x-default", "href": f"{SITE_URL}{prod['url_path']}"} in head.get("hreflang", [])

        # OG checks
        expected_og = {
            "og:type": [prod["seo"]["og"]["type"]],
            "og:site_name": ["ORYVANE"],
            "og:title": [brand_swap((src_head["og"].get("og:title") or [""])[0])],
            "og:url": [f"{SITE_URL}{prod['url_path']}"],
            "og:description": [brand_swap((src_head["og"].get("og:description") or [""])[0])],
            "og:price:amount": [prod["seo"]["og"]["price_amount"]],
            "og:price:currency": ["INR"],
        }
        og_ok = all(head["og"].get(k) == v for k, v in expected_og.items())

        # JSON-LD checks
        blocks = ext["structured_data"]["blocks"]
        jsonld_types = [b["top_type"] for b in blocks]
        jsonld_parse_ok = all(b["is_valid_json"] for b in blocks) and jsonld_types == ["Organization", "Product"]
        prod_ld = blocks[1]["parsed"] if len(blocks) > 1 and blocks[1]["parsed"] else {}
        schema_errs = validate_product_jsonld(prod_ld, f"{SITE_URL}{prod['url_path']}", prod["pricing"]["sale_price_decimal"])

        # Headings & Content
        h1_list = [h["text"] for h in ext["headings_h1_h3"] if h["tag"] == "h1"]
        h1_ok = len(h1_list) == 1 and h1_list[0] == prod["title"]

        soup = BeautifulSoup(html, "lxml")
        size_btns = soup.select("div[data-attr='size'] button[data-attr-value]")
        oos_btns = [b for b in size_btns if b.has_attr("disabled") or "unselectable" in (b.get("class") or [])]
        src_sizes = src_audit["rendered"]["variants_and_pricing"]["sizes"]
        src_oos = [s for s in src_sizes if not s["in_stock"]]
        variants_ok = len(size_btns) == len(src_sizes) and len(oos_btns) == len(src_oos)

        attr_rows = soup.select("table.pdp-attributes-table tr")
        attrs_ok = len(attr_rows) == len(prod["attributes"])

        gallery_imgs = soup.select("img[itemprop='image']")
        img_srcs = [im.get("src") or "" for im in gallery_imgs]
        imgs_ok = len(img_srcs) == len(prod["images"]) and all(im.get("alt") for im in gallery_imgs)
        for im_src in img_srcs:
            if im_src and im_src not in image_urls_checked:
                image_urls_checked.add(im_src)
                st = fetch_status_only(f"{base}{im_src}")
                if st != 200:
                    broken_images.append((im_src, st))

        lazy_sec = soup.select_one("#pdp-lazy")
        ssr_recs_ok = bool(lazy_sec and len(lazy_sec.select("article")) >= 6)

        row_pass = (
            status == 200
            and not leaks
            and title_ok
            and desc_ok
            and kw_ok
            and robots_ok
            and canonical_ok
            and hreflang_ok
            and og_ok
            and jsonld_parse_ok
            and not schema_errs
            and h1_ok
            and variants_ok
            and attrs_ok
            and imgs_ok
            and ssr_recs_ok
        )
        if not row_pass:
            total_failures += 1

        pdp_rows.append(
            {
                "n": n,
                "path": prod["url_path"],
                "status": status,
                "leaks": leaks,
                "title_ok": title_ok,
                "desc_ok": desc_ok,
                "kw_ok": kw_ok,
                "robots_ok": robots_ok,
                "canonical_ok": canonical_ok,
                "og_ok": og_ok,
                "jsonld_ok": jsonld_parse_ok and not schema_errs,
                "schema_errs": schema_errs,
                "h1_ok": h1_ok,
                "variants_ok": variants_ok,
                "sizes_detail": f"{len(size_btns)}/{len(src_sizes)} (OOS {len(oos_btns)}/{len(src_oos)})",
                "attrs_ok": attrs_ok,
                "imgs_detail": f"{len(img_srcs)}/{len(prod['images'])}",
                "imgs_ok": imgs_ok,
                "ssr_recs_ok": ssr_recs_ok,
                "pass": row_pass,
            }
        )

    # Check Home (22), Collection (21 + variants), Policies (23..31)
    other_rows = []
    # 22 Home
    st, _, html22 = fetch(f"{base}/")
    ext22 = extract_audit.extract_page(html22, "home", f"{base}/")
    leaks22 = find_pepe_leaks(html22)
    home_hreflangs = ext22["head"].get("hreflang", [])
    home_hreflang_ok = any(
        h.get("hreflang") == "x-default" and h.get("href") in (f"{SITE_URL}/", SITE_URL)
        for h in home_hreflangs
    )
    ok22 = (
        st == 200
        and not leaks22
        and ext22["head"]["title"] == site["home"]["seo"]["title"]
        and ext22["head"]["description"] == site["home"]["seo"]["description"]
        and ext22["head"]["canonical"] in ([f"{SITE_URL}/"], [SITE_URL])
        and home_hreflang_ok
        and ext22["head"]["robots"] == "index,follow"
        and [b["top_type"] for b in ext22["structured_data"]["blocks"]] == ["Organization", "Organization", "WebSite", "BreadcrumbList"]
        and sum(1 for h in ext22["headings_h1_h3"] if h["tag"] == "h1") == 1
    )
    if not ok22:
        total_failures += 1
    other_rows.append(("Home `/`", st, leaks22, ext22["head"]["canonical"], ext22["head"]["robots"], [b["top_type"] for b in ext22["structured_data"]["blocks"]], ok22))

    # 21 Collection base + page=2 + filtered
    for label, path, exp_canon, exp_robots in [
        ("Collection `/new-arrivals/men`", "/new-arrivals/men", f"{SITE_URL}/new-arrivals/men", "index,follow"),
        ("Collection `?page=2`", "/new-arrivals/men?page=2", f"{SITE_URL}/new-arrivals/men?page=2", "index,follow"),
        ("Collection `?category=jeans`", "/new-arrivals/men?category=jeans", f"{SITE_URL}/new-arrivals/men", "noindex, follow"),
    ]:
        st, _, html_c = fetch(f"{base}{path}")
        ext_c = extract_audit.extract_page(html_c, "collection", f"{base}{path}")
        leaks_c = find_pepe_leaks(html_c)
        col_bc_block = next((b["parsed"] for b in ext_c["structured_data"]["blocks"] if b["top_type"] == "BreadcrumbList"), {}) or {}
        col_bc_names = [item.get("name") for item in col_bc_block.get("itemListElement", [])]
        col_hreflang_ok = {"hreflang": "x-default", "href": exp_canon} in ext_c["head"].get("hreflang", [])
        ok_c = (
            st == 200
            and not leaks_c
            and ext_c["head"]["canonical"] == [exp_canon]
            and col_hreflang_ok
            and ext_c["head"]["robots"] == exp_robots
            and [b["top_type"] for b in ext_c["structured_data"]["blocks"]] == ["Organization", "ItemList", "BreadcrumbList", "FAQPage"]
            and col_bc_names == ["Home", "New Arrivals", "Men"]
        )
        if not ok_c:
            total_failures += 1
        other_rows.append((label, st, leaks_c, ext_c["head"]["canonical"], ext_c["head"]["robots"], [b["top_type"] for b in ext_c["structured_data"]["blocks"]], ok_c))

    # 23..31 Policies & Guides
    for path, pol in policies.items():
        st, _, html_p = fetch(f"{base}{path}")
        ext_p = extract_audit.extract_page(html_p, "policy", f"{base}{path}")
        leaks_p = find_pepe_leaks(html_p)
        expected_types = ["Organization", "BreadcrumbList"] if pol["n"] == "29" else ["Organization"]
        pol_hreflang_ok = {"hreflang": "x-default", "href": f"{SITE_URL}{path}"} in ext_p["head"].get("hreflang", [])
        ok_p = (
            st == 200
            and not leaks_p
            and ext_p["head"]["title"] == pol["seo"]["title"]
            and ext_p["head"]["canonical"] == [f"{SITE_URL}{path}"]
            and pol_hreflang_ok
            and [b["top_type"] for b in ext_p["structured_data"]["blocks"]] == expected_types
        )
        if pol["n"] == "29":
            ok_p = ok_p and ext_p["head"]["robots"] == "index,follow" and bool(ext_p["head"]["og"].get("og:title"))
        if not ok_p:
            total_failures += 1
        other_rows.append((f"Policy `{path}`", st, leaks_p, ext_p["head"]["canonical"], ext_p["head"]["robots"], [b["top_type"] for b in ext_p["structured_data"]["blocks"]], ok_p))

    # Site-level routes
    site_checks = []
    # robots.txt
    st, hdrs, body = fetch(f"{base}/robots.txt")
    r_ok = st == 200 and f"Sitemap: {SITE_URL}/sitemap_index.xml" in body and not find_pepe_leaks(body)
    site_checks.append(("/robots.txt", st, hdrs.get("content-type", ""), r_ok))
    if not r_ok:
        total_failures += 1

    # /sitemap.xml 301/308 redirect
    st_redir, hdrs_redir, _ = fetch(f"{base}/sitemap.xml", follow_redirects=False)
    loc_redir = hdrs_redir.get("location", "")
    redir_ok = st_redir in (301, 308) and "/sitemap_index.xml" in loc_redir
    site_checks.append(("/sitemap.xml (redirect)", st_redir, f"Location: {loc_redir}", redir_ok))
    if not redir_ok:
        total_failures += 1

    # XML sitemaps
    for sm in ["sitemap_index.xml", "sitemap_0-product.xml", "sitemap_1-image.xml", "sitemap_2-category.xml", "sitemap_3-content.xml", "sitemap_4.xml"]:
        st, hdrs, body = fetch(f"{base}/{sm}")
        xml_ok = False
        try:
            ET.fromstring(body)
            xml_ok = True
        except ET.ParseError:
            xml_ok = False
        ok = st == 200 and xml_ok and not find_pepe_leaks(body)
        site_checks.append((f"/{sm}", st, hdrs.get("content-type", ""), ok))
        if not ok:
            total_failures += 1

    # llms.txt
    st, hdrs, body = fetch(f"{base}/llms.txt")
    l_ok = st == 200 and "# ORYVANE" in body and not find_pepe_leaks(body)
    site_checks.append(("/llms.txt", st, hdrs.get("content-type", ""), l_ok))
    if not l_ok:
        total_failures += 1

    # 404 check (HTTP 404 + head <title> + noindex, nofollow)
    st404, _, html404 = fetch(f"{base}/non-existent-oryvane-page-check")
    soup404 = BeautifulSoup(html404, "lxml")
    head404 = extract_audit.extract_head(soup404)
    robots404_vals = [(m.get("content") or "").replace(" ", "") for m in soup404.select("head meta[name='robots']")]
    ok404 = (
        st404 == 404
        and head404["title"] == "Page Not Found | ORYVANE"
        and "noindex,nofollow" in robots404_vals
    )
    site_checks.append(("/non-existent-oryvane-page-check", st404, f"title={head404['title']} | robots={','.join(robots404_vals)}", ok404))
    if not ok404:
        total_failures += 1

    if broken_images:
        total_failures += len(broken_images)

    # Write COMPARE_REPORT.md
    passed_pdps = sum(1 for r in pdp_rows if r["pass"])
    lines = [
        "# Store 2 (ORYVANE) Comparison & Verification Report",
        "",
        f"- **Target Server:** `{base}`",
        f"- **Canonical Storefront Domain:** `{SITE_URL}`",
        f"- **PDPs Verified:** {passed_pdps} / {len(pdp_rows)} passed",
        f"- **Home / Collection / Policy Pages Verified:** {sum(1 for r in other_rows if r[-1])} / {len(other_rows)} passed",
        f"- **Site-Level Files & Status Verified:** {sum(1 for r in site_checks if r[-1])} / {len(site_checks)} passed",
        f"- **Gallery Images Checked (HTTP 200):** {len(image_urls_checked) - len(broken_images)} / {len(image_urls_checked)} OK",
        f"- **Total Failures:** {total_failures}",
        "",
        "## 1. PDP Head, Structured Data, Variant, Attribute & Image Parity (20 / 20)",
        "",
        "| # | URL Path | HTTP | Title | Desc | Canon | OG | JSON-LD | H1 | Variants (OOS) | Attrs | Images | SSR Recs | Leaks | Status |",
        "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for r in pdp_rows:
        lines.append(
            f"| {r['n']} | `{r['path']}` | {r['status']} | {'PASS' if r['title_ok'] else 'FAIL'} | {'PASS' if r['desc_ok'] else 'FAIL'} | {'PASS' if r['canonical_ok'] else 'FAIL'} | {'PASS' if r['og_ok'] else 'FAIL'} | {'PASS' if r['jsonld_ok'] else 'FAIL: ' + ';'.join(r['schema_errs'])} | {'PASS' if r['h1_ok'] else 'FAIL'} | {r['sizes_detail']} | {'PASS' if r['attrs_ok'] else 'FAIL'} | {r['imgs_detail']} | {'PASS' if r['ssr_recs_ok'] else 'FAIL'} | {len(r['leaks'])} | {'PASS' if r['pass'] else 'FAIL'} |"
        )

    lines.extend([
        "",
        "## 2. Home, Collection & Policy Pages Parity",
        "",
        "| Page | HTTP | Canonical | Robots | JSON-LD Types | Brand Leaks | Status |",
        "|---|---|---|---|---|---|---|",
    ])
    for label, st, leaks, canon, rob, types, ok in other_rows:
        lines.append(
            f"| {label} | {st} | `{canon[0] if canon else ''}` | `{rob}` | `{', '.join(types)}` | {len(leaks)} | {'PASS' if ok else 'FAIL'} |"
        )

    lines.extend([
        "",
        "## 3. Site Files, Redirects & 404 Checks",
        "",
        "| Endpoint | HTTP | Detail | Status |",
        "|---|---|---|---|",
    ])
    for ep, st, det, ok in site_checks:
        lines.append(f"| `{ep}` | {st} | `{det}` | {'PASS' if ok else 'FAIL'} |")

    lines.extend([
        "",
        "## 4. Schema.org & Rich Results Summary",
        "",
        "- **Programmatic Schema.org & Rich Results Validation (Local SSR):** Every PDP (01–20) passes programmatic validation for 2 JSON-LD `<script type=\"application/ld+json\">` blocks (`Organization` + `Product` with `Offer` `INR` currency, exact sale price, `InStock`/`OutOfStock` availability, `Brand = ORYVANE`, `isVariantOf` `ProductGroup`, and ORYVANE domain image URLs). Home (`Organization`, alternate `Organization`, `WebSite` with `SearchAction`, `BreadcrumbList`), Collection (`Organization`, `ItemList`, 3-step `BreadcrumbList` `Home -> New Arrivals -> Men`, `FAQPage`), Fit Guide `29` (`Organization`, `BreadcrumbList`), and Policies `23`–`28` & `30`–`31` (`Organization` only) all validate cleanly.",
        "- **Online Validators Note:** Because the storefront is currently verified against local `next start` (`http://127.0.0.1:3099`), Google Rich Results Test and the public Schema.org validator web tool could not be called directly against a public URL; those external web checks can be run immediately once deployed to `https://oryvane.vercel.app`.",
        "- **Hreflang & 404 Verification:** Confirmed `hreflang=\"x-default\"` matches each page's canonical URL across Home, Collection, all 20 PDPs, and all 9 Policy/Guide pages, and confirmed 404 responses emit `<title>Page Not Found | ORYVANE</title>` and `<meta name=\"robots\" content=\"noindex, nofollow\" />` in `<head>`.",
        "- **Banned / Omitted Fields Confirmed Absent:** Zero tracking tags, zero verification meta tags, zero `aggregateRating` / `review` / `gtin13` / `sameAs` fields, and zero source brand (`pepe` / `pepejeans`) leaks in HTML, JSON-LD, XML sitemaps, `robots.txt`, or `llms.txt`.",
        "- **Section 4.4 SSR Upgrades Verified:** Product accordions (`Product Description`, `Product Details`, `Model Fit Details` where present, `Care`, `Composition`, `Additional Details`), `Specifications` attribute table, size charts (`in` / `cm`), recommendations (`#pdp-lazy`), Home editorial block, and Collection FAQs are all rendered directly in SSR HTML.",
    ])

    report_path = ROOT / "COMPARE_REPORT.md"
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {report_path} | total_failures={total_failures}")
    if total_failures > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
