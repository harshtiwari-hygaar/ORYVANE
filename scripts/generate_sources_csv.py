import csv
import json
import os
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
TARGETS = json.loads((ROOT / "scripts" / "targets.json").read_text(encoding="utf-8"))
OUT_CSV = ROOT / "source" / "sources.csv"
SITE_URL = os.environ.get("NEXT_PUBLIC_SITE_URL", "https://oryvane.vercel.app").rstrip("/")


def swap_brand_in_path(path: str) -> str:
    swapped = re.sub(r"pepe-?jeans", "oryvane", path, flags=re.IGNORECASE)
    swapped = re.sub(r"pepe", "oryvane", swapped, flags=re.IGNORECASE)
    return swapped


def main():
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["n", "source_url", "new_url"])
        for item in TARGETS:
            src = item["url"]
            parsed = urlparse(src)
            new_path = swap_brand_in_path(parsed.path)
            new_url = f"{SITE_URL}{new_path}"
            if parsed.query:
                new_url += f"?{parsed.query}"
            writer.writerow([item["n"], src, new_url])
    print(f"Wrote {len(TARGETS)} rows to {OUT_CSV} (SITE_URL={SITE_URL})")


if __name__ == "__main__":
    main()
