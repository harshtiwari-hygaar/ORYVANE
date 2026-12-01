"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useCart } from "@/components/CartContext";

export default function OrderConfirmationPage() {
  const { lastOrder } = useCart();

  if (!lastOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          Thank You for Shopping with ORYVANE
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Your demo order has been recorded. Continue exploring our latest menswear collection.
        </p>
        <Link
          href="/new-arrivals/men"
          className="mt-6 inline-block rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h1 className="mt-3 text-2xl font-bold text-gray-900">
          Order Confirmed — #{lastOrder.orderId}
        </h1>
        <p className="mt-1 text-sm text-gray-700">
          Thank you, <span className="font-semibold">{lastOrder.customer.fullName}</span>! Your order will be delivered within 3–5 days.
        </p>
      </div>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-700 border-b border-gray-200 pb-4">
          <div>
            <h2 className="font-bold uppercase tracking-wider text-gray-900 mb-1">
              Shipping Address
            </h2>
            <p>{lastOrder.customer.fullName}</p>
            <p>{lastOrder.customer.address}</p>
            <p>
              {lastOrder.customer.city}, {lastOrder.customer.state} — {lastOrder.customer.pincode}
            </p>
            <p className="mt-1">Phone: {lastOrder.customer.phone}</p>
          </div>
          <div>
            <h2 className="font-bold uppercase tracking-wider text-gray-900 mb-1">
              Payment &amp; Summary
            </h2>
            <p>Method: {lastOrder.customer.paymentMethod}</p>
            <p>Confirmation Email: {lastOrder.customer.email}</p>
            <p className="mt-1 font-bold text-gray-900">
              Total Paid: ₹{lastOrder.subtotal.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900">
            Items Ordered
          </h2>
          {lastOrder.items.map((item) => (
            <div
              key={`${item.ean}-${item.colour}-${item.size}`}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-14 w-12 rounded object-cover bg-gray-100"
                />
                <div>
                  <p className="font-semibold text-gray-900">{item.title}</p>
                  <p className="text-gray-500">
                    Colour: {item.colour} · Size: {item.size} · Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-bold text-gray-900">
                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/new-arrivals/men"
            className="rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            Continue Shopping
          </Link>
          <Link
            href="/"
            className="rounded border border-gray-300 px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-800 hover:border-black"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
