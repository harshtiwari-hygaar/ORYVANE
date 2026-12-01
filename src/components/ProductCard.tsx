import React from "react";
import Link from "next/link";
import { Product } from "@/lib/catalog";

export function ProductCard({ product }: { product: Product }) {
  const firstImg = product.images[0];
  const hasDiscount =
    product.pricing.mrp !== null &&
    product.pricing.mrp > product.pricing.sale_price;

  return (
    <article
      className="product-tile group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-md"
      data-pid={product.ean}
    >
      <div className="image-container relative aspect-[3/4] overflow-hidden bg-gray-100">
        <Link href={product.url_path} className="block h-full w-full">
          {firstImg && (
            <img
              src={firstImg.local_path}
              alt={firstImg.alt}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </Link>
        {hasDiscount && product.pricing.discount_percent && (
          <span className="absolute left-2.5 top-2.5 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
            -{product.pricing.discount_percent}%
          </span>
        )}
        {product.colours.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-gray-800 shadow-sm">
            {product.colours.length} Colours
          </span>
        )}
      </div>

      <div className="tile-body flex flex-1 flex-col justify-between p-3.5">
        <div className="pdp-link">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            ORYVANE &bull; {product.category}
          </p>
          <h3 className="text-sm font-bold leading-snug text-gray-900">
            <Link
              href={product.url_path}
              className="link line-clamp-2 hover:underline"
            >
              {product.title}
            </Link>
          </h3>
        </div>

        <div className="price mt-2.5 flex flex-wrap items-baseline gap-2">
          <span className="sales text-sm font-black text-gray-900">
            {product.pricing.sale_price_formatted}
          </span>
          {hasDiscount && product.pricing.mrp_formatted && (
            <del className="strike-through text-xs text-gray-400">
              {product.pricing.mrp_formatted}
            </del>
          )}
          {hasDiscount && product.pricing.discount_percent && (
            <span className="text-xs font-bold text-red-600">
              ({product.pricing.discount_percent}% off)
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
