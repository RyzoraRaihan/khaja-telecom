"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useCart } from "./cart-provider";
import { formatMoney } from "@/lib/format";

const COUPON_KEY = "ryzora_coupon_v1";

type Applied = { code: string; discount: number };

export function CartView() {
  const { items, ready, setQty, removeItem, subtotal, count } = useCart();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<Applied | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      if (raw) setApplied(JSON.parse(raw) as Applied);
    } catch {
      // ignore
    }
  }, []);

  // Re-check the saved coupon when the subtotal changes.
  useEffect(() => {
    if (!ready || !applied) return;
    let cancel = false;
    (async () => {
      try {
        const res = await fetch("/api/coupon/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: applied.code, subtotal }),
        });
        const json = (await res.json()) as { ok: boolean; discount?: number; reason?: string };
        if (cancel) return;
        if (json.ok && json.discount !== undefined) {
          const next = { code: applied.code, discount: json.discount };
          setApplied(next);
          localStorage.setItem(COUPON_KEY, JSON.stringify(next));
        } else {
          setApplied(null);
          localStorage.removeItem(COUPON_KEY);
          setCouponMsg(json.reason || "Coupon removed.");
        }
      } catch {
        // keep the saved coupon; the server validates again at checkout
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, subtotal]);

  useEffect(() => {
    if (ready && items.length === 0 && applied) {
      setApplied(null);
      localStorage.removeItem(COUPON_KEY);
    }
  }, [ready, items.length, applied]);

  const applyCoupon = async () => {
    const value = code.trim().toUpperCase();
    if (!value) return;
    setChecking(true);
    setCouponMsg("");
    try {
      const res = await fetch("/api/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value, subtotal }),
      });
      const json = (await res.json()) as { ok: boolean; code?: string; discount?: number; reason?: string };
      if (json.ok && json.discount !== undefined) {
        const next = { code: json.code || value, discount: json.discount };
        setApplied(next);
        localStorage.setItem(COUPON_KEY, JSON.stringify(next));
        setCode("");
        setCouponMsg("");
      } else {
        setCouponMsg(json.reason || "This coupon code is not valid.");
      }
    } catch {
      setCouponMsg("Could not check the coupon right now.");
    }
    setChecking(false);
  };

  const removeCoupon = () => {
    setApplied(null);
    localStorage.removeItem(COUPON_KEY);
    setCouponMsg("");
  };

  if (!ready) {
    return <div className="card h-56 animate-pulse bg-mist" aria-hidden="true" />;
  }

  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mist">
          <ShoppingBag className="h-7 w-7 text-ink-soft" strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 text-xl font-semibold">Your cart is empty</h2>
        <p className="mt-2 max-w-md text-sm text-muted">
          Explore our products and add something you like. Free delivery applies on orders of ৳1,000 or more.
        </p>
        <Link href="/products" className="btn btn-dark mt-6">
          Start shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const discount = applied?.discount ?? 0;
  const payable = Math.max(0, subtotal - discount);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-muted">{count} item{count === 1 ? "" : "s"} in cart</p>
          <Link href="/products" className="text-sm link-quiet">Continue shopping</Link>
        </div>
        <ul className="space-y-3">
          {items.map((it) => {
            const key = `${it.productId}:${it.variantId ?? ""}`;
            const lineTotal = it.price * it.qty;
            const max = it.stock && it.stock > 0 ? Math.min(50, it.stock) : 50;
            return (
              <li key={key} className="card flex gap-3 p-3 sm:gap-4 sm:p-4">
                <Link href={`/product/${it.slug ?? ""}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist sm:h-24 sm:w-24">
                  {it.image ? (
                    <Image src={it.image} alt={it.name} fill sizes="96px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xl font-semibold text-line">{it.name.slice(0, 1)}</span>
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/product/${it.slug ?? ""}`} className="line-clamp-2 text-sm font-medium leading-snug hover:underline">
                        {it.name}
                      </Link>
                      {it.variantLabel ? <p className="mt-0.5 text-xs text-muted">{it.variantLabel}</p> : null}
                      <p className="mt-1 text-xs text-muted">{formatMoney(it.price)} each</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(it.productId, it.variantId)}
                      aria-label={`Remove ${it.name}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="inline-flex h-9 items-center rounded-full border border-line bg-white">
                      <button
                        type="button"
                        className="inline-flex h-9 w-9 items-center justify-center disabled:opacity-40"
                        onClick={() => setQty(it.productId, it.variantId, it.qty - 1)}
                        disabled={it.qty <= 1}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-7 text-center text-sm font-medium">{it.qty}</span>
                      <button
                        type="button"
                        className="inline-flex h-9 w-9 items-center justify-center disabled:opacity-40"
                        onClick={() => setQty(it.productId, it.variantId, it.qty + 1)}
                        disabled={it.qty >= max}
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold">{formatMoney(lineTotal)}</span>
                  </div>
                  {it.stock !== undefined && it.qty > it.stock ? (
                    <p className="mt-1.5 text-xs text-ember">Only {it.stock} in stock. Reduce the quantity to continue.</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold">Order summary</h2>
        <dl className="space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="font-medium">{formatMoney(subtotal)}</dd>
          </div>
          {applied ? (
            <div className="flex justify-between text-ember">
              <dt>Discount ({applied.code})</dt>
              <dd>−{formatMoney(discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd className="text-right text-xs text-muted">Calculated at checkout</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>Estimated total</dt>
            <dd>{formatMoney(payable)}</dd>
          </div>
        </dl>
        <p className="rounded-xl bg-mist px-3.5 py-2.5 text-xs leading-relaxed text-ink-soft">
          Free delivery on orders of ৳1,000+. Dhaka delivery ৳100, outside Dhaka ৳130.
        </p>

        <div>
          <label className="label" htmlFor="coupon">Coupon code</label>
          {applied ? (
            <div className="flex items-center justify-between rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Tag className="h-3.5 w-3.5" /> {applied.code}
              </span>
              <button type="button" onClick={removeCoupon} className="text-xs text-muted underline hover:text-ink">
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                id="coupon"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="field h-11 flex-1 uppercase"
                placeholder="Enter code"
                maxLength={30}
              />
              <button type="button" onClick={applyCoupon} disabled={checking || !code.trim()} className="btn btn-outline h-11 px-4">
                {checking ? "…" : "Apply"}
              </button>
            </div>
          )}
          {couponMsg ? <p className="mt-1.5 text-xs text-ember">{couponMsg}</p> : null}
        </div>

        <Link
          href="/checkout"
          className={`btn btn-dark h-12 w-full ${items.some((i) => i.stock !== undefined && i.qty > i.stock) ? "pointer-events-none opacity-50" : ""}`}
        >
          Proceed to checkout <ArrowRight className="h-4 w-4" />
        </Link>
        <p className="text-center text-[11px] text-muted">Secure checkout · Cash on Delivery available</p>
      </aside>
    </div>
  );
}
