"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, Menu, X } from "lucide-react";
import { useCart } from "./CartContext";

const NAV_LINKS = [
  { label: "New Arrivals", href: "/new-arrivals/men" },
  { label: "Jeans", href: "/new-arrivals/men?category=jeans" },
  { label: "Shirts", href: "/new-arrivals/men?category=shirt" },
  { label: "T-Shirts & Polos", href: "/new-arrivals/men?category=t-shirt" },
  { label: "Jackets", href: "/new-arrivals/men?category=jacket" },
  { label: "Trousers & Cargos", href: "/new-arrivals/men?category=trouser" },
  { label: "Fit Guide", href: "/all-about-the-fit" },
];

export function Header() {
  const { totalCount } = useCart();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search/?q=${encodeURIComponent(trimmed)}`);
      setMobileOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="bg-gray-900 px-4 py-1.5 text-center text-xs font-medium tracking-wide text-white">
        Free shipping across India &bull; Easy 15-day returns &bull; Explore{" "}
        <Link href="/new-arrivals/men" className="underline hover:text-gray-200">
          Men&apos;s New Arrivals
        </Link>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-md p-1.5 text-gray-700 hover:bg-gray-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-gray-900 text-sm font-black tracking-tight text-white">
              O
            </span>
            <span className="text-xl font-black tracking-[0.22em] text-gray-900">
              ORYVANE
            </span>
          </Link>
        </div>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm font-bold text-gray-700 transition-colors hover:text-gray-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <form onSubmit={onSearch} className="hidden items-center sm:flex">
            <div className="relative">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search jeans, shirts..."
                aria-label="Search catalog"
                className="w-44 rounded-full border border-gray-300 bg-gray-50 py-1.5 pl-3.5 pr-9 text-xs text-gray-900 placeholder:text-gray-500 focus:border-gray-900 focus:bg-white focus:outline-none md:w-56"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-900"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          <Link
            href="/contact-us.html"
            className="hidden text-xs font-semibold text-gray-600 hover:text-gray-900 md:inline-block"
          >
            Help
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping Bag"
            className="relative inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-sm font-bold text-gray-900 hover:border-gray-900"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="text-xs">Bag</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-900 px-1 text-[11px] font-bold text-white">
              {totalCount}
            </span>
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-gray-200 bg-white px-4 py-4 lg:hidden">
          <form onSubmit={onSearch} className="mb-4 flex items-center gap-2 sm:hidden">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search jeans, shirts..."
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-gray-900 px-3 py-2 text-sm font-bold text-white"
            >
              Go
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md bg-gray-50 px-3 py-2 text-sm font-bold text-gray-800 hover:bg-gray-100"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
