"use client";

import React, { useState } from "react";
import Link from "next/link";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const onSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <footer id="footercontent" className="mt-16 border-t border-gray-200 bg-gray-950 text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-gray-800 pb-10 md:flex-row md:items-center">
          <div>
            <h2 className="subscribe-title text-xl font-black tracking-wide text-white">
              ORYVANE Newsletter
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Be the first to hear about new denim arrivals, seasonal drops, and exclusive offers.
            </p>
          </div>
          <form onSubmit={onSubscribe} className="flex w-full max-w-md gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Newsletter email"
              className="w-full rounded-md border border-gray-700 bg-gray-900 px-3.5 py-2 text-sm text-white placeholder:text-gray-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-white px-5 py-2 text-sm font-bold text-gray-900 transition hover:bg-gray-200"
            >
              {subscribed ? "Subscribed" : "Subscribe"}
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
              Shop Men
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/new-arrivals/men" className="hover:text-white">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals/men?category=jeans" className="hover:text-white">
                  Men&apos;s Jeans
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals/men?category=shirt" className="hover:text-white">
                  Men&apos;s Shirts
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals/men?category=t-shirt" className="hover:text-white">
                  T-Shirts &amp; Polos
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals/men?category=jacket" className="hover:text-white">
                  Jackets
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals/men?category=trouser" className="hover:text-white">
                  Chinos &amp; Cargos
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
              Customer Care
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/contact-us.html" className="hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/deliveries-and-returns.html" className="hover:text-white">
                  Deliveries and returns
                </Link>
              </li>
              <li>
                <Link href="/Terms-and-Conditions-exchange.html" className="hover:text-white">
                  Exchange Policy
                </Link>
              </li>
              <li>
                <Link href="/faq.html" className="hover:text-white">
                  FAQs
                </Link>
              </li>
              <li>
                <Link href="/all-about-the-fit" className="hover:text-white">
                  Jeans Fit Guide
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
              Company &amp; Legal
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about-us.html" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/terms-and-conditions.html" className="hover:text-white">
                  Terms Of Use
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy.html" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy.html" className="hover:text-white">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
              Support
            </p>
            <p className="text-sm text-gray-400">
              Toll-Free: <span className="font-semibold text-white">1800-203-0543</span>
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Email: <span className="font-semibold text-white">support@oryvane.example</span>
            </p>
            <p className="mt-3 text-xs text-gray-500">
              ORYVANE Apparel Pvt. Ltd. &bull; India
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-gray-800 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} ORYVANE. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/sitemap_index.xml" className="hover:text-gray-300">
              Sitemap Index
            </Link>
            <Link href="/llms.txt" className="hover:text-gray-300">
              llms.txt
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
