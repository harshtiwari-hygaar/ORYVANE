"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { hy } from "@/lib/hy";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart, saveOrder } = useCart();
  // HyGaar attribution: checkout started (once per visit to this page, only with something in the bag).
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !items.length) return;
    checkoutTracked.current = true;
    hy("begin_checkout", { value: items.reduce((n, i) => n + i.price * i.quantity, 0), currency: "INR",
      items: items.map((i) => ({ item_id: i.sku || i.ean, quantity: i.quantity, price: i.price })) });
  }, [items]);

  const [fullName, setFullName] = useState("Aarav Sharma");
  const [email, setEmail] = useState("aarav.sharma@example.com");
  const [phone, setPhone] = useState("9876543210");
  const [address, setAddress] = useState("42 Linking Road, Bandra West");
  const [city, setCity] = useState("Mumbai");
  const [state, setState] = useState("Maharashtra");
  const [pincode, setPincode] = useState("400050");
  const [paymentMethod, setPaymentMethod] = useState("UPI / Card (Demo)");

  const mrpTotal = items.reduce(
    (sum, it) => sum + (it.mrp && it.mrp > it.price ? it.mrp : it.price) * it.quantity,
    0
  );
  const savings = Math.max(0, mrpTotal - subtotal);
  const shippingFee = subtotal > 0 && subtotal < 1000 ? 99 : 0;
  const grandTotal = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-gray-600">
          Add an item to your shopping bag before checking out.
        </p>
        <Link
          href="/new-arrivals/men"
          className="mt-6 inline-block rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const orderId = `ORY-${Date.now().toString().slice(-6)}`;
    saveOrder({
      orderId,
      createdAt: new Date().toISOString(),
      customer: {
        fullName,
        email,
        phone,
        address,
        city,
        state,
        pincode,
        paymentMethod,
      },
      items: [...items],
      subtotal: grandTotal,
      mrpTotal,
      savings,
    });
    clearCart();
    router.push("/order-confirmation");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">
        Checkout
      </h1>
      <p className="mt-1 text-xs text-gray-500">
        Demo storefront checkout — clicking &ldquo;Proceed to Pay&rdquo; completes the order immediately without charging a card.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Customer & Shipping */}
          <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
              1. Customer &amp; Shipping Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Mobile Number
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  PIN Code
                </label>
                <input
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Street Address
                </label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  City
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  State
                </label>
                <input
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Payment Method (Demo) */}
          <section className="rounded-lg border border-gray-200 bg-white p-6 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
              2. Payment Method (Demo)
            </h2>
            {["UPI / Card (Demo)", "Net Banking (Demo)", "Cash on Delivery (Demo)"].map(
              (method) => (
                <label
                  key={method}
                  className={`flex items-center gap-3 rounded border p-3 text-sm cursor-pointer ${
                    paymentMethod === method
                      ? "border-black bg-gray-50 font-semibold"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                  />
                  <span>{method}</span>
                </label>
              )
            )}
          </section>
        </div>

        {/* Summary & CTA */}
        <div className="h-fit rounded-lg border border-gray-200 bg-gray-50 p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">
            Order Summary ({items.length})
          </h2>
          <div className="max-h-60 overflow-y-auto space-y-3 border-b border-gray-200 pb-4">
            {items.map((item) => (
              <div
                key={`${item.ean}-${item.colour}-${item.size}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-12 w-10 rounded object-cover shrink-0 bg-gray-200"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{item.title}</p>
                    <p className="text-gray-500">
                      {item.colour} · Size {item.size} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-gray-900 shrink-0">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">Subtotal</dt>
              <dd className="font-medium">₹{subtotal.toLocaleString("en-IN")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Delivery</dt>
              <dd className="font-medium">
                {shippingFee === 0 ? "FREE" : `₹${shippingFee}`}
              </dd>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
              <dt>Total</dt>
              <dd>₹{grandTotal.toLocaleString("en-IN")}</dd>
            </div>
          </dl>

          <button
            type="submit"
            className="w-full rounded bg-black py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            Proceed to Pay ₹{grandTotal.toLocaleString("en-IN")}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
            <ShieldCheck className="h-4 w-4 text-green-700" />
            Instant demo confirmation
          </p>
        </div>
      </form>
    </div>
  );
}
