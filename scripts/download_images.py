import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse
import requests

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
AUDIT_DIR = ROOT / "source" / "audit"
PUBLIC_DIR = ROOT / "public"
MANIFEST_PATH = ROOT / "catalog" / "image_manifest.json"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

DELAY_SEC = 0.25


def normalize_url(src: str) -> str:
    if src.startswith("//"):
        return "https:" + src
    if src.startswith("/"):
        return "https://www.pepejeans.in" + src
    return src


def download_one(session: requests.Session, src_url: str, dest: Path) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return True
    time.sleep(DELAY_SEC)
    r = session.get(src_url, headers=HEADERS, timeout=30)
    if r.status_code == 200 and len(r.content) > 0:
        dest.write_bytes(r.content)
        return True
    print(f"  WARN: {r.status_code} for {src_url}")
    return False


def main():
    session = requests.Session()
    manifest = {"products": {}, "banners": {}, "sizecharts": {}, "favicon": None}

    # 1. Favicon
    fav_dest = PUBLIC_DIR / "favicon.ico"
    fav_url = "https://www.pepejeans.in/on/demandware.static/Sites-MIRAI-Site/-/default/dw4b834d5f/images/favicon.ico"
    if download_one(session, fav_url, fav_dest):
        manifest["favicon"] = "/favicon.ico"

    # 2. Product images + swatch images + category sizechart diagrams (01..20)
    for i in range(1, 21):
        n = f"{i:02d}"
        d = json.loads((AUDIT_DIR / f"{n}.json").read_text(encoding="utf-8"))
        ean = d["rendered"]["variants_and_pricing"]["pid"]
        imgs = d["rendered"]["images"]["images"]
        other_imgs = d["rendered"]["images"].get("other_main_images", [])

        local_gallery = []
        for im in imgs:
            full_url = normalize_url(im["src"])
            fname = os.path.basename(urlparse(full_url).path)
            rel_path = f"/images/products/{ean}/{fname}"
            dest = PUBLIC_DIR / rel_path.lstrip("/")
            ok = download_one(session, full_url, dest)
            local_gallery.append(
                {
                    "source_url": full_url,
                    "local_path": rel_path if ok else None,
                    "alt": im.get("alt"),
                    "loading": im.get("loading"),
                }
            )
        manifest["products"][ean] = local_gallery

        # Also download swatch thumbnails & size chart banners referenced in other_main_images
        for om in other_imgs:
            src = om.get("src", "")
            if not src or "bestprice" in src or "snapmint" in src or "delivery-truck" in src:
                continue
            full_url = normalize_url(src)
            fname = os.path.basename(urlparse(full_url).path)
            if "banners" in full_url or "size" in (om.get("alt") or "").lower():
                rel_path = f"/images/sizecharts/{fname}"
                dest = PUBLIC_DIR / rel_path.lstrip("/")
                if download_one(session, full_url, dest):
                    manifest["sizecharts"][full_url] = rel_path
            elif "-20." in fname:
                rel_path = f"/images/swatches/{fname}"
                dest = PUBLIC_DIR / rel_path.lstrip("/")
                if download_one(session, full_url, dest):
                    manifest["banners"][full_url] = rel_path

        print(f"[{n}] {ean}: downloaded {len(local_gallery)} gallery images")

    # 3. Home banners/tiles (22), Policy icons (26, 27, 30) & Fit Guide banners (29)
    for n in ["22", "26", "27", "29", "30"]:
        d = json.loads((AUDIT_DIR / f"{n}.json").read_text(encoding="utf-8"))
        for im in d["rendered"]["images"]["images"]:
            src = (im.get("src") or "").strip()
            if not src:
                continue
            full_url = normalize_url(src)
            fname = os.path.basename(urlparse(full_url).path)
            rel_path = f"/images/banners/{fname}"
            dest = PUBLIC_DIR / rel_path.lstrip("/")
            if download_one(session, full_url, dest):
                manifest["banners"][full_url] = rel_path

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved image manifest -> {MANIFEST_PATH}")


if __name__ == "__main__":
    main()
