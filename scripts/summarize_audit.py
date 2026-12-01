import json
from collections import Counter
from pathlib import Path

ROOT = Path(r"D:\HyGaarGEO\demo-store-nextjs")
AUDIT_DIR = ROOT / "source" / "audit"


def main():
    files = sorted(AUDIT_DIR.glob("*.json"))
    print(f"Found {len(files)} audit files.\n")

    pdp_summary = []
    other_summary = []

    for f in files:
        d = json.loads(f.read_text(encoding="utf-8"))
        n = d["n"]
        pt = d["page_type"]
        http = d["http"]
        raw = d["raw"]
        ren = d["rendered"]
        diff = d["rendered_only_diff"]

        sd_blocks = raw["structured_data"]["blocks"]
        sd_summary = [
            f"{b['top_type']}{'(INVALID)' if not b['is_valid_json'] else ''}"
            for b in sd_blocks
        ]

        if pt == "pdp":
            vp = ren["variants_and_pricing"]
            sizes_in = [s["size"] for s in vp["sizes"] if s["in_stock"]]
            sizes_oos = [s["size"] for s in vp["sizes"] if not s["in_stock"]]
            pdp_summary.append(
                {
                    "n": n,
                    "cat": d["category"],
                    "status": http["status_code"],
                    "title": raw["head"]["title"],
                    "canonical": raw["head"]["canonical"],
                    "og_keys": sorted(raw["head"]["og"].keys()),
                    "sd": sd_summary,
                    "microdata_raw": raw["microdata_rdfa"]["microdata_itemprop_count"],
                    "microdata_ren": ren["microdata_rdfa"]["microdata_itemprop_count"],
                    "sale_price": vp["sale_price"],
                    "mrp": vp["mrp_compare_at"],
                    "discount": vp["discount_label"],
                    "colours": len(vp["colours"]),
                    "sizes_in": len(sizes_in),
                    "sizes_oos": len(sizes_oos),
                    "imgs": ren["images"]["count"],
                    "accordions": [a["title"] for a in ren["content_and_attributes"]["accordions"]],
                    "attr_keys": list(ren["content_and_attributes"]["attributes"].keys()),
                    "related_heads": [r["heading"] for r in ren["urls_and_links"]["related_sections"]],
                    "delta_chars": diff["text_delta_chars"],
                }
            )
        else:
            other_summary.append(
                {
                    "n": n,
                    "type": pt,
                    "cat": d["category"],
                    "status": http["status_code"],
                    "url": http["final_url"],
                    "ren_url": http["rendered_final_url"],
                    "title": raw["head"]["title"],
                    "h1": [h["text"] for h in ren["headings_h1_h3"] if h["tag"] == "h1"],
                    "sd": sd_summary,
                    "accordions": len(ren["content_and_attributes"]["accordions"]),
                    "delta_chars": diff["text_delta_chars"],
                    "main_len_raw": raw["main_text_length"],
                    "main_len_ren": ren["main_text_length"],
                }
            )

    print("=== PDP SUMMARY ===")
    for p in pdp_summary:
        print(
            f"[{p['n']}] {p['cat']:8s} | HTTP {p['status']} | colours={p['colours']} | "
            f"sizes={p['sizes_in']}in/{p['sizes_oos']}oos | imgs={p['imgs']} | "
            f"price={p['sale_price']} (disc={p['discount']}) | sd={p['sd']} | "
            f"micro={p['microdata_raw']}->{p['microdata_ren']} | delta=+{p['delta_chars']} | "
            f"acc={p['accordions']}"
        )

    print("\n=== NON-PDP SUMMARY ===")
    for o in other_summary:
        print(
            f"[{o['n']}] {o['type']:10s} ({o['cat']}) | HTTP {o['status']} | "
            f"h1={o['h1']} | sd={o['sd']} | acc={o['accordions']} | "
            f"text={o['main_len_raw']}->{o['main_len_ren']} (delta={o['delta_chars']}) | "
            f"url={o['url']} (ren={o['ren_url']})"
        )


if __name__ == "__main__":
    main()
