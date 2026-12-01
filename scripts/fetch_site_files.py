import json
import os
import time
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path
import requests

SITE_DIR = Path(r"D:\HyGaarGEO\demo-store-nextjs\source\site")
SITE_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

DELAY_SEC = 2.5


def polite_get(session: requests.Session, url: str):
    time.sleep(DELAY_SEC)
    resp = session.get(url, headers=HEADERS, timeout=30, allow_redirects=True)
    redirects = [
        {
            "status": r.status_code,
            "url": r.url,
            "location": r.headers.get("Location"),
        }
        for r in resp.history
    ]
    meta = {
        "requested_url": url,
        "final_url": resp.url,
        "status_code": resp.status_code,
        "redirects": redirects,
        "headers": dict(resp.headers),
        "content_length": len(resp.content),
    }
    return resp, meta


def main():
    session = requests.Session()
    report = {}

    # 1. robots.txt
    resp, meta = polite_get(session, "https://www.pepejeans.in/robots.txt")
    (SITE_DIR / "robots.txt").write_bytes(resp.content)
    report["robots.txt"] = meta
    print(f"robots.txt: {meta['status_code']} ({meta['content_length']} bytes)")

    # 2. sitemap.xml probe
    resp_sm, meta_sm = polite_get(session, "https://www.pepejeans.in/sitemap.xml")
    if resp_sm.status_code == 200 and resp_sm.text.strip().startswith("<"):
        (SITE_DIR / "sitemap.xml").write_bytes(resp_sm.content)
    else:
        (SITE_DIR / "sitemap.xml.probe.txt").write_bytes(resp_sm.content)
    report["sitemap.xml"] = meta_sm
    print(f"sitemap.xml: {meta_sm['status_code']} -> {meta_sm['final_url']} ({meta_sm['content_length']} bytes)")

    # 3. sitemap_index.xml (declared in robots.txt)
    resp_idx, meta_idx = polite_get(session, "https://www.pepejeans.in/sitemap_index.xml")
    (SITE_DIR / "sitemap_index.xml").write_bytes(resp_idx.content)
    report["sitemap_index.xml"] = meta_idx
    print(f"sitemap_index.xml: {meta_idx['status_code']} ({meta_idx['content_length']} bytes)")

    # Parse child sitemaps
    child_sitemaps = []
    if resp_idx.status_code == 200:
        try:
            root = ET.fromstring(resp_idx.content)
            ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            for loc in root.findall(".//sm:sitemap/sm:loc", ns):
                if loc.text:
                    child_sitemaps.append(loc.text.strip())
            if not child_sitemaps:
                for loc in root.iter():
                    if loc.tag.endswith("loc") and loc.text:
                        child_sitemaps.append(loc.text.strip())
        except Exception as e:
            print("Failed parsing sitemap_index.xml:", e)

    report["child_sitemaps"] = []
    for i, sm_url in enumerate(child_sitemaps, 1):
        parsed = urllib.parse.urlparse(sm_url)
        fname = os.path.basename(parsed.path) or f"child_sitemap_{i}.xml"
        if not fname.endswith(".xml") and not fname.endswith(".gz"):
            fname = f"{fname}.xml"
        r_child, m_child = polite_get(session, sm_url)
        (SITE_DIR / fname).write_bytes(r_child.content)
        m_child["saved_as"] = fname
        # Inspect summary of child sitemap
        url_count = 0
        has_lastmod = False
        has_image = False
        sample_urls = []
        if r_child.status_code == 200 and r_child.text.strip().startswith("<"):
            try:
                croot = ET.fromstring(r_child.content)
                for url_el in croot.iter():
                    if url_el.tag.endswith("}url") or url_el.tag == "url":
                        url_count += 1
                        loc_txt = None
                        for child in url_el:
                            if child.tag.endswith("loc") and child.text:
                                loc_txt = child.text.strip()
                            elif child.tag.endswith("lastmod") and child.text:
                                has_lastmod = True
                            elif child.tag.endswith("image"):
                                has_image = True
                        if loc_txt and len(sample_urls) < 5:
                            sample_urls.append(loc_txt)
            except Exception as e:
                m_child["parse_error"] = str(e)
        m_child["url_count"] = url_count
        m_child["has_lastmod"] = has_lastmod
        m_child["has_image_entries"] = has_image
        m_child["sample_urls"] = sample_urls
        report["child_sitemaps"].append(m_child)
        print(f"  {fname}: {m_child['status_code']} | urls={url_count} | lastmod={has_lastmod} | images={has_image}")

    # 4. llms.txt & llms-full.txt check
    for name in ["llms.txt", "llms-full.txt"]:
        r_llms, m_llms = polite_get(session, f"https://www.pepejeans.in/{name}")
        if r_llms.status_code == 200:
            (SITE_DIR / name).write_bytes(r_llms.content)
        report[name] = m_llms
        print(f"{name}: {m_llms['status_code']} ({m_llms['content_length']} bytes)")

    # 5. 404 behavior probe
    r_404, m_404 = polite_get(session, "https://www.pepejeans.in/non-existent-page-audit-404-check")
    (SITE_DIR / "404_probe.html").write_bytes(r_404.content)
    report["404_probe"] = m_404
    print(f"404_probe: {m_404['status_code']} -> {m_404['final_url']} ({m_404['content_length']} bytes)")

    (SITE_DIR / "site_files_meta.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("Saved site_files_meta.json")


if __name__ == "__main__":
    main()
