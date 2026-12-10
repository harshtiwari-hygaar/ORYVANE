"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { hy } from "@/lib/hy";

export interface CartItem {
  /** Catalog SKU: the ID AttributeIQ knows the product by (sales are matched to products with it). */
  sku?: string;
  ean: string;
  mpn: string;
  url_path: string;
  title: string;
  colour: string;
  size: string;
  price: number;
  mrp: number | null;
  image: string;
  quantity: number;
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: string;
  };
  items: CartItem[];
  subtotal: number;
  mrpTotal: number;
  savings: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (ean: string, colour: string, size: string, qty: number) => void;
  removeItem: (ean: string, colour: string, size: string) => void;
  clearCart: () => void;
  lastOrder: OrderRecord | null;
  saveOrder: (order: OrderRecord) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_KEY = "oryvane_cart_v1";
const ORDER_KEY = "oryvane_last_order_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      if (saved) setItems(JSON.parse(saved));
      const ord = localStorage.getItem(ORDER_KEY);
      if (ord) setLastOrder(JSON.parse(ord));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    hy("add_to_cart", { item_id: item.sku || item.ean, value: item.price * qty, currency: "INR",
      items: [{ item_id: item.sku || item.ean, quantity: qty, price: item.price }] });
    setItems((prev) => {
      const idx = prev.findIndex(
        (x) =>
          x.ean === item.ean &&
          x.colour === item.colour &&
          x.size === item.size
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { ...item, quantity: qty }];
    });
  };

  const updateQty = (
    ean: string,
    colour: string,
    size: string,
    qty: number
  ) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter(
            (x) => !(x.ean === ean && x.colour === colour && x.size === size)
          )
        : prev.map((x) =>
            x.ean === ean && x.colour === colour && x.size === size
              ? { ...x, quantity: qty }
              : x
          )
    );
  };

  const removeItem = (ean: string, colour: string, size: string) => {
    setItems((prev) =>
      prev.filter(
        (x) => !(x.ean === ean && x.colour === colour && x.size === size)
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const saveOrder = (order: OrderRecord) => {
    hy("purchase", {
      order_id: order.orderId, value: order.subtotal, currency: "INR",
      items: order.items.map((i) => ({ item_id: i.sku || i.ean, quantity: i.quantity, price: i.price })),
    });
    setLastOrder(order);
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    } catch {
      // ignore
    }
  };

  const totalCount = items.reduce((sum, x) => sum + x.quantity, 0);
  const subtotal = items.reduce((sum, x) => sum + x.price * x.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        lastOrder,
        saveOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
