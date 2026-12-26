"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CartItem } from "@/lib/types";

type WishlistItem = {
  productId: string;
  name: string;
  price: number;
  image: string | null;
  slug: string;
};

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  setQty: (productId: string, variantId: string | null | undefined, qty: number) => void;
  clearCart: () => void;
  count: number;
  subtotal: number;
  wishlist: WishlistItem[];
  toggleWishlist: (item: WishlistItem) => void;
  isWishlisted: (productId: string) => boolean;
  flash: string;
  notify: (message: string) => void;
};

const CART_KEY = "ryzora_cart_v1";
const WISH_KEY = "ryzora_wishlist_v1";
const CartContext = createContext<CartContextValue | null>(null);

function sameLine(a: { productId: string; variantId?: string | null }, productId: string, variantId?: string | null) {
  return a.productId === productId && (a.variantId ?? null) === (variantId ?? null);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState("");
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      const parsed = rawCart ? (JSON.parse(rawCart) as CartItem[]) : [];
      if (Array.isArray(parsed)) {
        setItems(
          parsed.filter(
            (i) => i && typeof i.productId === "string" && Number.isFinite(Number(i.qty)) && Number(i.qty) > 0,
          ),
        );
      }
      const rawWish = localStorage.getItem(WISH_KEY);
      const parsedWish = rawWish ? (JSON.parse(rawWish) as WishlistItem[]) : [];
      if (Array.isArray(parsedWish)) setWishlist(parsedWish.filter((w) => w && w.productId));
    } catch {
      // ignore corrupted storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // storage may be full or blocked
    }
  }, [items, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, ready]);

  // Keep tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue);
          if (Array.isArray(next)) setItems(next);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const notify = useCallback((message: string) => {
    setFlash(message);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(""), 2600);
  }, []);

  const addItem = useCallback(
    (item: Omit<CartItem, "qty">, qty = 1) => {
      setItems((prev) => {
        const idx = prev.findIndex((p) => sameLine(p, item.productId, item.variantId));
        if (idx >= 0) {
          const next = [...prev];
          const max = item.stock && item.stock > 0 ? item.stock : 50;
          next[idx] = { ...next[idx], ...item, qty: Math.min(max, next[idx].qty + qty) };
          return next;
        }
        return [...prev, { ...item, qty: Math.max(1, Math.min(qty, item.stock && item.stock > 0 ? item.stock : 50)) }];
      });
      notify(`${item.name} added to cart`);
    },
    [notify],
  );

  const removeItem = useCallback((productId: string, variantId?: string | null) => {
    setItems((prev) => prev.filter((p) => !sameLine(p, productId, variantId)));
  }, []);

  const setQty = useCallback((productId: string, variantId: string | null | undefined, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((p) => !sameLine(p, productId, variantId));
      return prev.map((p) =>
        sameLine(p, productId, variantId)
          ? { ...p, qty: Math.min(50, Math.max(1, Math.floor(qty)), p.stock && p.stock > 0 ? p.stock : 50) }
          : p,
      );
    });
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleWishlist = useCallback(
    (item: WishlistItem) => {
      setWishlist((prev) => {
        const exists = prev.some((w) => w.productId === item.productId);
        if (exists) {
          notify("Removed from wishlist");
          return prev.filter((w) => w.productId !== item.productId);
        }
        notify("Saved to wishlist");
        return [...prev, item];
      });
    },
    [notify],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist],
  );

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    return {
      items,
      ready,
      addItem,
      removeItem,
      setQty,
      clearCart,
      count,
      subtotal,
      wishlist,
      toggleWishlist,
      isWishlisted,
      flash,
      notify,
    };
  }, [items, ready, addItem, removeItem, setQty, clearCart, wishlist, toggleWishlist, isWishlisted, flash, notify]);

  return (
    <CartContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4 transition-opacity duration-200 lg:bottom-8 ${
          flash ? "opacity-100" : "opacity-0"
        }`}
      >
        {flash ? (
          <div className="pointer-events-auto rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg">
            {flash}
          </div>
        ) : null}
      </div>
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
