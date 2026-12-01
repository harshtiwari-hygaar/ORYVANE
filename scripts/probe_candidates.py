import time
import requests
from bs4 import BeautifulSoup

H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

CANDIDATES = [
    # Jeans (6)
    ("jeans", "https://www.pepejeans.in/men-raw-stretchable-bootcut-jeans/8905875869849.html"),
    ("jeans", "https://www.pepejeans.in/men-blue-slim-fit-mid-rise-jeans/8905875828396.html"),
    ("jeans", "https://www.pepejeans.in/men-blue-baggy-fit-stretchable-jeans/8905875828679.html"),
    ("jeans", "https://www.pepejeans.in/men-blue-mid-rise-relaxed-fit-jeans/8905875693505.html"),
    ("jeans", "https://www.pepejeans.in/men-dark-blue-mid-rise-straight-fit-jeans/8905875695509.html"),
    ("jeans", "https://www.pepejeans.in/men-grey-distressed-slim-fit-low-rise-powerflex-jeans/8905875483007.html"),
    # Shirts (5)
    ("shirt", "https://www.pepejeans.in/men-blue-striped-shirt/8905875711032.html"),
    ("shirt", "https://www.pepejeans.in/men-yellow-solid-long-sleeve-shirt/8905875714132.html"),
    ("shirt", "https://www.pepejeans.in/men-green-striped-resort-collar-shirt/8905875712046.html"),
    ("shirt", "https://www.pepejeans.in/men-yellow-checks-full-sleeves-shirt/8905875714699.html"),
    ("shirt", "https://www.pepejeans.in/men-white-self-textured-casual-shirt/8905875514305.html"),
    # T-Shirts & Polos (6)
    ("tshirt", "https://www.pepejeans.in/men-red-printed-slim-fit-short-sleeve-t-shirt/8905875831808.html"),
    ("tshirt", "https://www.pepejeans.in/men-yellow-slim-fit-graphic-t-shirt/8905875725541.html"),
    ("tshirt", "https://www.pepejeans.in/men-green-relaxed-fit-graphic-t-shirt/8905875725428.html"),
    ("tshirt", "https://www.pepejeans.in/men-yellow-solid-stretchable-polo-t-shirt/8905875830962.html"),
    ("tshirt", "https://www.pepejeans.in/men-sky-blue-regular-fit-polo/8905875576709.html"),
    ("tshirt", "https://www.pepejeans.in/men-white-textured-short-sleeve-polo/8905875458159.html"),
    # Jackets (5)
    ("jacket", "https://www.pepejeans.in/men-beige-diamond-quilted-jacket/8905875531272.html"),
    ("jacket", "https://www.pepejeans.in/men-brown-tartan-checkered-regular-fit-jacket/8905875531937.html"),
    ("jacket", "https://www.pepejeans.in/men-olive-green-sherpa-collar-regular-fit-jacket/8905875533788.html"),
    ("jacket", "https://www.pepejeans.in/men-black-all-over-print-quilted-puffer-jacket/8905875534792.html"),
    ("jacket", "https://www.pepejeans.in/men-navy-regular-fit-zip-up-jacket/8905875526230.html"),
    # Trousers / Chinos / Cargo Pants (5)
    ("trouser", "https://www.pepejeans.in/men-khaki-mid-rise-straight-fit-chinos/8905875545361.html"),
    ("trouser", "https://www.pepejeans.in/men-olive-green-multi-pocket-utility-design-cargo-pants/8905875555643.html"),
    ("trouser", "https://www.pepejeans.in/men-brown-mid-rise-straight-fit-cargo-pant/8905875459330.html"),
    ("trouser", "https://www.pepejeans.in/men-olive-overdyed-mid-rise-utility-stretch-cargo-pants/8905875458531.html"),
    ("trouser", "https://www.pepejeans.in/men-green-mid-rise-straight-fit-sweatpant/8905875552116.html"),
]

session = requests.Session()
for cat, url in CANDIDATES:
    time.sleep(2.1)
    r = session.get(url, headers=H, timeout=30)
    soup = BeautifulSoup(r.text, "lxml")
    # Check color swatches
    color_els = soup.select('.attribute[data-attr="color"] a, .color-swatch a, a.color-value, .color-attribute-list a, [data-attr="color"] .swatch-circle, .pdp-color-swatches a')
    # Actually let's check both data-attr blocks
    attr_blocks = soup.select('.attribute')
    colors = []
    sizes = []
    for ab in attr_blocks:
        da = ab.get('data-attr', '')
        cls = ' '.join(ab.get('class', []))
        if da == 'color' or 'color' in cls.lower():
            for el in ab.select('a, button'):
                colors.append(el.get('aria-label') or el.get('data-attr-value') or el.get_text(strip=True))
        elif da == 'size' or 'size' in cls.lower():
            for el in ab.select('a, button'):
                val = el.get('data-attr-value') or el.get_text(strip=True)
                el_cls = ' '.join(el.get('class', []))
                dis = el.has_attr('disabled') or 'unselectable' in el_cls or 'disabled' in el_cls or 'out-of-stock' in el_cls
                sizes.append(f"{val}:{'OOS' if dis else 'IN'}")
    # Also fallback check for size-attribute buttons
    if not sizes:
        for el in soup.select('button.color-attribute, a.color-attribute'):
            val = el.get_text(strip=True)
            el_cls = ' '.join(el.get('class', []))
            dis = el.has_attr('disabled') or 'unselectable' in el_cls or 'disabled' in el_cls
            sizes.append(f"{val}:{'OOS' if dis else 'IN'}")
    # Check color links in swatch-container
    if not colors:
        for el in soup.select('.swatch-circle, .color-swatch, [class*="color"] a[data-url]'):
            colors.append(el.get('aria-label') or el.get('title') or el.get('data-attr-value') or 'swatch')
    price_el = soup.select_one('.prices .price')
    price_txt = ' '.join(price_el.get_text().split()) if price_el else ''
    print(f"[{cat}] {r.status_code} | colors={len(colors)} {colors[:5]} | sizes={sizes} | price={price_txt} | {url}")
