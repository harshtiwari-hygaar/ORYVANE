"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Ruler, Truck, Check, ShoppingBag } from "lucide-react";
import { Product } from "@/lib/catalog";
import { useCart } from "./CartContext";

const COLOR_HEX_MAP: Record<string, string> = {
  RAW: "#1e293b",
  "DARK USED": "#1f3a5f",
  "BLASTED USED": "#5b82b0",
  "GREY WORN": "#6b7280",
  YELLOW: "#eab308",
  "PEACH ORANGE": "#fb923c",
  ORANGE: "#f97316",
  "AQUA BLUE": "#38bdf8",
  "MINT GREEN": "#6ee7b7",
  "OLIVE GREEN": "#4d7c0f",
  "NATURAL BEIGE": "#d6c7b2",
  BEIGE: "#d6c7b2",
  BLUE: "#2563eb",
  RED: "#dc2626",
  NAVY: "#1e3a8a",
  PINK: "#ec4899",
  WHITE: "#f9fafb",
  BLACK: "#111827",
  "SKY BLUE": "#7dd3fc",
  "TOBACCO BROWN": "#78350f",
  "LIGHT KHAKI GREEN": "#a3b18a",
  "DARK BROWN": "#451a03",
  "DARK GREY": "#374151",
  "DEEP GREEN": "#14532d",
};

function resolveSwatchColor(name: string): string {
  const upper = name.toUpperCase();
  if (COLOR_HEX_MAP[upper]) return COLOR_HEX_MAP[upper];
  for (const [k, v] of Object.entries(COLOR_HEX_MAP)) {
    if (upper.includes(k)) return v;
  }
  return "#64748b";
}

export function PdpView({
  product,
  attributeIqHtml,
}: {
  product: Product;
  attributeIqHtml?: string | null;
}) {

  const router = useRouter();
  const { addItem } = useCart();

  const initialColour =
    product.colours.find((c) => c.selected)?.name ||
    product.colours[0]?.name ||
    "Default";
  const initialSize =
    product.sizes.find((s) => s.selected && s.in_stock)?.size ||
    product.sizes.find((s) => s.in_stock)?.size ||
    product.default_size;

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedColour, setSelectedColour] = useState(initialColour);
  const [selectedSize, setSelectedSize] = useState(initialSize);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    "Product Description": true,
  });
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [sizeUnit, setSizeUnit] = useState<"in" | "cm">("in");
  const [pincode, setPincode] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [addedToast, setAddedToast] = useState(false);

  const hasDiscount =
    product.pricing.mrp !== null &&
    product.pricing.mrp > product.pricing.sale_price;

  const toggleAccordion = (title: string) => {
    setOpenAccordions((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleAddToCart = () => {
    addItem({
      sku: product.sku,
      ean: product.ean,
      mpn: product.mpn,
      url_path: product.url_path,
      title: product.title,
      colour: selectedColour,
      size: selectedSize,
      price: product.pricing.sale_price,
      mrp: product.pricing.mrp,
      image: product.images[0]?.local_path || "",
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);
  };

  const handleBuyNow = () => {
    addItem({
      sku: product.sku,
      ean: product.ean,
      mpn: product.mpn,
      url_path: product.url_path,
      title: product.title,
      colour: selectedColour,
      size: selectedSize,
      price: product.pricing.sale_price,
      mrp: product.pricing.mrp,
      image: product.images[0]?.local_path || "",
    });
    router.push("/checkout");
  };

  const checkPincode = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincode.trim())) {
      setPinMsg(`Free delivery available to ${pincode.trim()} by 3 - 5 business days.`);
    } else {
      setPinMsg("Please enter a valid 6-digit Indian PIN code.");
    }
  };

  return (
    <div
      className="container-fluid product-detail product-detail-wrapper mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      data-pid={product.ean}
    >
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="breadcrumb mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
          <li>
            <Link href="/" className="hover:text-gray-900 hover:underline">
              Home
            </Link>
            <span className="mx-1">/</span>
          </li>
          {product.breadcrumbs.map((bc, idx) => {
            const targetHref =
              bc.text.toLowerCase() === "men"
                ? "/new-arrivals/men"
                : bc.href
                ? `/new-arrivals/men?category=${encodeURIComponent(product.category)}`
                : null;
            return (
              <li key={`${bc.text}-${idx}`} className="flex items-center">
                {targetHref ? (
                  <>
                    <Link
                      href={targetHref}
                      className="hover:text-gray-900 hover:underline"
                    >
                      {bc.text}
                    </Link>
                    <span className="mx-1.5">/</span>
                  </>
                ) : (
                  <span className="font-semibold text-gray-800">{bc.text}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Product Gallery */}
        <div className="primary-images lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {product.images.map((im, idx) => (
              <div
                key={im.order}
                onClick={() => setActiveImgIdx(idx)}
                className={`relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border bg-gray-100 ${
                  activeImgIdx === idx ? "border-gray-900 ring-1 ring-gray-900" : "border-gray-200"
                }`}
              >
                <img
                  src={im.local_path}
                  alt={im.alt}
                  loading={im.loading === "eager" ? "eager" : "lazy"}
                  itemProp="image"
                  className="d-block img-fluid zoom-img h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Product Info, Variants, CTA, Accordions */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
              <span>ORYVANE &bull; {product.category}</span>
              <span className="product-id">SKU: {product.ean}</span>
            </div>

            <h1 className="product-name text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
              {product.title}
            </h1>

            {/* Pricing */}
            <div className="prices mt-4 rounded-lg border border-gray-100 bg-gray-50 p-4">
              <div className="price flex flex-wrap items-baseline gap-3">
                {hasDiscount && product.pricing.mrp_formatted && (
                  <del>
                    <span className="strike-through list text-base text-gray-400">
                      <span className="value" content={`${product.pricing.mrp}.00`}>
                        <span className="sr-only">Price reduced from </span>
                        <h3 className="inline font-semibold">
                          {product.pricing.mrp_formatted}
                        </h3>
                        <span className="sr-only"> to</span>
                      </span>
                    </span>
                  </del>
                )}
                <span className="sales discount-sales text-2xl font-black text-gray-900">
                  <span className="value" content={product.pricing.sale_price_decimal}>
                    <h3 className="inline">{product.pricing.sale_price_formatted}</h3>
                  </span>
                </span>
                {hasDiscount && product.pricing.discount_label && (
                  <span className="discount-percentage rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                    {product.pricing.discount_label}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-gray-500">
                {product.pricing.tax_label}
              </p>
            </div>

            {/* Colour Swatches */}
            {product.colours.length > 0 && (
              <div className="attribute mt-6" data-attr="color">
                <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-700">
                  <span>
                    Colour: <span className="text-gray-900">{selectedColour}</span>
                  </span>
                  <span className="text-gray-500">
                    {product.colours.length} option{product.colours.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colours.map((c) => {
                    const isSelected = c.name === selectedColour;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        aria-label={`Select color ${c.name}`}
                        data-attr-value={c.name}
                        onClick={() => setSelectedColour(c.name)}
                        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          isSelected
                            ? "selected border-gray-900 bg-gray-900 text-white"
                            : "border-gray-300 bg-white text-gray-800 hover:border-gray-900"
                        }`}
                      >
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: resolveSwatchColor(c.name) }}
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes + Size Guide trigger */}
            <div className="attribute mt-6" data-attr="size">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Select Size: <span className="text-gray-900">{selectedSize}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeModalOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-gray-900 underline hover:text-gray-600"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  Size Guide
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {product.sizes.map((s) => {
                  const isSelected = s.size === selectedSize;
                  return (
                    <button
                      key={s.size}
                      type="button"
                      disabled={!s.in_stock}
                      aria-disabled={!s.in_stock}
                      data-attr-value={s.size}
                      onClick={() => s.in_stock && setSelectedSize(s.size)}
                      className={`color-attribute last-attribute-button rounded-md border py-2.5 text-xs font-bold transition ${
                        !s.in_stock
                          ? "unselectable disabled cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through"
                          : isSelected
                          ? "selected border-gray-900 bg-gray-900 text-white"
                          : "border-gray-300 bg-white text-gray-900 hover:border-gray-900"
                      }`}
                    >
                      {s.size}
                      {isSelected && <span className="sr-only"> selected</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                data-pid={product.ean}
                data-available={String(product.sizes.some((s) => s.in_stock))}
                className="add-to-cart flex items-center justify-center gap-2 rounded-md border border-gray-900 bg-white px-5 py-3 text-sm font-bold text-gray-900 transition hover:bg-gray-100"
              >
                {addedToast ? (
                  <>
                    <Check className="h-4 w-4 text-green-600" />
                    Added to Bag
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Add to Bag
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                data-pid={product.ean}
                className="buy-now rounded-md bg-gray-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-gray-800"
              >
                Buy Now
              </button>
            </div>

            {attributeIqHtml && (
              <div
                className="attributeiq-details mt-4 text-sm text-gray-900"
                dangerouslySetInnerHTML={{ __html: attributeIqHtml }}
              />
            )}

            {/* Delivery PIN Checker */}
            <div className="delivery-box mt-6 rounded-lg border border-gray-200 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-gray-900">
                <Truck className="h-4 w-4" />
                <span>{product.delivery_text}</span>
              </div>
              <form onSubmit={checkPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter PIN code (e.g. 400059)"
                  className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-xs focus:border-gray-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-md bg-gray-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-gray-800"
                >
                  Check
                </button>
              </form>
              {pinMsg && <p className="mt-2 text-xs font-medium text-gray-700">{pinMsg}</p>}
            </div>

            {/* Size Chart Section (always in SSR HTML; expandable modal/drawer toggle) */}
            <div className="size-chart mt-6 rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-900">
                  {product.size_chart.title}
                </h2>
                <div className="flex items-center gap-1 rounded-md bg-gray-100 p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setSizeUnit("in")}
                    className={`rounded px-2.5 py-1 ${
                      sizeUnit === "in" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                    }`}
                  >
                    IN
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizeUnit("cm")}
                    className={`rounded px-2.5 py-1 ${
                      sizeUnit === "cm" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                    }`}
                  >
                    CM
                  </button>
                </div>
              </div>

              <div className={`size-charts mt-3 ${sizeModalOpen ? "block" : "block"}`}>
                <div
                  id="casualclothing"
                  className={`sizechart tab-pane overflow-x-auto ${
                    sizeUnit === "in" ? "active block" : "hidden"
                  }`}
                >
                  {product.size_chart.in.length > 0 && (
                    <table className="sizecharttable w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          {product.size_chart.in[0].map((col, ci) => (
                            <th key={ci} className="px-2 py-1.5 font-bold text-gray-700">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {product.size_chart.in.slice(1).map((row, ri) => (
                          <tr key={ri} className="border-b border-gray-100">
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-2 py-1.5 text-gray-700">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div
                  id="outdoorclothing"
                  className={`sizechart tab-pane overflow-x-auto ${
                    sizeUnit === "cm" ? "active block" : "hidden"
                  }`}
                >
                  {product.size_chart.cm.length > 0 && (
                    <table className="sizecharttable w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          {product.size_chart.cm[0].map((col, ci) => (
                            <th key={ci} className="px-2 py-1.5 font-bold text-gray-700">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {product.size_chart.cm.slice(1).map((row, ri) => (
                          <tr key={ri} className="border-b border-gray-100">
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-2 py-1.5 text-gray-700">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>

            {/* Product Specifications Table (always in SSR HTML) */}
            {Object.keys(product.attributes).length > 0 && (
              <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
                <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-gray-900">
                  Specifications
                </h2>
                <table className="pdp-attributes-table w-full text-left text-xs">
                  <tbody>
                    {Object.entries(product.attributes).map(([key, val]) => (
                      <tr key={key} className="border-b border-gray-100 last:border-b-0">
                        <th className="w-2/5 py-2 pr-3 font-semibold text-gray-600">
                          {key}
                        </th>
                        <td className="py-2 text-gray-900">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Accordions (#productAccordian — all contents in SSR HTML) */}
            <div
              id="productAccordian"
              className="accordion md-accordion mt-6 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white"
            >
              {product.accordions.map((acc) => {
                const isOpen = Boolean(openAccordions[acc.title]);
                return (
                  <div key={acc.title} className="product-details-info px-4">
                    <div role="tab">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleAccordion(acc.title)}
                        className="title flex w-full items-center justify-between py-3.5 text-left"
                      >
                        <h3 className="text-sm font-extrabold text-gray-900">
                          {acc.title}
                        </h3>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-gray-500" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-gray-500" />
                        )}
                      </button>
                    </div>
                    <div
                      role="tabpanel"
                      className={`accordion-content pb-4 text-sm leading-relaxed text-gray-700 ${
                        isOpen ? "show block" : "hidden"
                      }`}
                    >
                      {acc.title === "Product Description" ? (
                        <div
                          className="space-y-2 [&>ul]:ml-5 [&>ul]:list-disc [&>ul]:space-y-1"
                          dangerouslySetInnerHTML={{
                            __html: product.description_html,
                          }}
                        />
                      ) : acc.items.length > 0 ? (
                        <ul className="ml-5 list-disc space-y-1">
                          {acc.items.map((item, ii) => (
                            <li key={ii}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="whitespace-pre-line">{acc.content}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
