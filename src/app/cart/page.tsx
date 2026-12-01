"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/CartContext";

export default function CartPage() {
  const { items, totalCount, subtotal, updateQty, removeItem } = useCart();

  const mrpTotal = items.reduce(
    (sum, it) => sum + (it.mrp && it.mrp > it.price ? it.mrp : it.price) * it.quantity,
    0
  );
  const totalSavings = Math.max(0, mrpTotal - subtotal);
  const shippingFee = subtotal > 0 && subtotal < 1000 ? 99 : 0;
  const grandTotal = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-gray-300" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-gray-600">
          Explore our latest jeans, shirts, T-shirts, jackets, and trousers to add styles to your bag.
        </p>
        <Link
          href="/new-arrivals/men"
          className="mt-6 inline-block rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
        >
          Shop New Arrivals
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">
        Shopping Bag ({totalCount} {totalCount === 1 ? "Item" : "Items"})
      </h1>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Bag Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={`${item.ean}-${item.colour}-${item.size}`}
              className="flex gap-4 rounded-lg border border-gray-200 bg-white p-4"
            >
              <Link href={item.url_path} className="shrink-0">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-32 w-24 rounded object-cover bg-gray-100"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={item.url_path}
                      className="text-sm font-bold text-gray-900 hover:underline"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.ean, item.colour, item.size)}
                      aria-label="Remove item"
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-600">
                    Colour: <span className="font-medium text-gray-800">{item.colour}</span> | Size:{" "}
                    <span className="font-medium text-gray-800">{item.size}</span>
                  </p>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-gray-900">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                    {item.mrp && item.mrp > item.price && (
                      <span className="text-xs text-gray-400 line-through">
                        ₹{item.mrp.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="inline-flex items-center rounded border border-gray-300">
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.ean, item.colour, item.size, item.quantity - 1)
                      }
                      aria-label="Decrease quantity"
                      className="px-2.5 py-1 text-gray-700 hover:bg-gray-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-bold text-gray-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQty(item.ean, item.colour, item.size, item.quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className="px-2.5 py-1 text-gray-700 hover:bg-gray-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-sm font-bold text-gray-900">
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Price Summary */}
        <div className="h-fit rounded-lg border border-gray-200 bg-gray-50 p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
            Order Summary
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Total MRP</dt>
              <dd className="font-medium text-gray-900">
                ₹{mrpTotal.toLocaleString("en-IN")}
              </dd>
            </div>
            {totalSavings > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Bag Discount</dt>
                <dd className="font-medium">-₹{totalSavings.toLocaleString("en-IN")}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-600">Delivery</dt>
              <dd className="font-medium text-gray-900">
                {shippingFee === 0 ? "FREE" : `₹${shippingFee}`}
              </dd>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
              <dt>Total Payable</dt>
              <dd>₹{grandTotal.toLocaleString("en-IN")}</dd>
            </div>
          </dl>

          <Link
            href="/checkout"
            className="mt-6 block w-full rounded bg-black py-3 text-center text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            Proceed to Checkout
          </Link>
          <p className="mt-3 text-center text-xs text-gray-500">
            Free delivery on orders above ₹999 across India.
          </p>
        </div>
      </div>
    </div>
  );
}
