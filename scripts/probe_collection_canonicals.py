import json
import time
from pathlib import Path
from urllib.parse import urlparse
import requests
from bs4 import BeautifulSoup

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
TARGETS = json.loads((ROOT / "scripts" / "targets.json").read_text(encoding="utf-8"))
OUT_PATH = ROOT / "source" / "site" / "collection_canonical_probe.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

PROBE_URLS = [
    "https://www.pepejeans.in/new-arrivals/men",
    "https://www.pepejeans.in/new-arrivals/men?page=2",
    "https://www.pepejeans.in/new-arrivals/men?sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=60&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=120&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=180&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=240&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=300&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?start=360&sz=60",
    "https://www.pepejeans.in/new-arrivals/men?sz=200",
]


def main():
    pdp_paths = {urlparse(t["url"]).path: t["n"] for t in TARGETS if t["page_type"] == "pdp"}
    found_pdp_positions = {}

    session = requests.Session()
    probes = []
    all_collection_paths = []

    for url in PROBE_URLS:
        time.sleep(2.2)
        r = session.get(url, headers=HEADERS, timeout=30, allow_redirects=True)
        soup = BeautifulSoup(r.text, "lxml") if r.status_code == 200 else None
        canon = [l.get("href") for l in soup.select("head link[rel='canonical']")] if soup else []
        robots = [m.get("content") for m in soup.select("head meta[name='robots']")] if soup else []
        tiles = soup.select(".product-tile") if soup else []
        tile_hrefs = []
        for t in tiles:
            a = t.select_one(".pdp-link a.link") or t.select_one(".pdp-link a[href$='.html']") or t.select_one("a[href$='.html']")
            if a and a.get("href"):
                href = a["href"]
                tile_hrefs.append(href)
                if "start=" in url or url.endswith("?sz=60"):
                    all_collection_paths.append(href)
                    if href in pdp_paths and href not in found_pdp_positions:
                        found_pdp_positions[href] = {
                            "n": pdp_paths[href],
                            "probe_url": url,
                            "index_in_slice": len(tile_hrefs),
                        }

        probes.append(
            {
                "url": url,
                "final_url": r.url,
                "status_code": r.status_code,
                "canonical": canon,
                "robots": robots,
                "tile_count": len(tiles),
                "sample_tiles": tile_hrefs[:5],
            }
        )
        print(f"{url} -> {r.status_code} | tiles={len(tiles)} | canonical={canon}")

    missing = [
        {"n": n, "path": p}
        for p, n in sorted(pdp_paths.items(), key=lambda kv: kv[1])
        if p not in found_pdp_positions
    ]

    result = {
        "collection_url": "https://www.pepejeans.in/new-arrivals/men",
        "robots_txt_note": "Filter/sort URLs (/search/show/?cgid=...&prefn1=..., /?*srule=..., /*?cgid=*) are disallowed in robots.txt and therefore were not fetched; observed from 21.html DOM only.",
        "probes": probes,
        "total_unique_products_seen_across_sz60_slices": len(dict.fromkeys(all_collection_paths)),
        "selected_20_pdps_verified_in_collection_count": len(found_pdp_positions),
        "selected_20_pdps_found": sorted(found_pdp_positions.values(), key=lambda x: x["n"]),
        "selected_20_pdps_missing": missing,
    }
    OUT_PATH.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Verified {len(found_pdp_positions)}/20 PDPs inside /new-arrivals/men; missing={missing}")


if __name__ == "__main__":
    main()
