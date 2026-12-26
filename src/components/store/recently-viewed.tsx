"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/format";

type RecentItem = { id: string; name: string; slug: string; price: number; image: string | null };
const KEY = "ryzora_recent_v1";

export function RecentlyViewedTracker({ product }: { product: RecentItem }) {
  useEffect(() => {
    try {
      const prev = JSON.parse(localStorage.getItem(KEY) ?? "[]") as RecentItem[];
      const next = [product, ...(Array.isArray(prev) ? prev : []).filter((p) => p && p.id !== product.id)].slice(0, 12);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, [product]);
  return null;
}

export function RecentlyViewed({ excludeId, title = "Recently viewed" }: { excludeId?: string; title?: string }) {
  const [items, setItems] = useState<RecentItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) ?? "[]") as RecentItem[];
      if (Array.isArray(list)) setItems(list.filter((p) => p && p.id && p.id !== excludeId).slice(0, 8));
    } catch {
      // ignore
    }
    setReady(true);
  }, [excludeId]);

  if (!ready || items.length === 0) return null;

  return (
    <section className="wrap mt-14">
      <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
      <div className="mt-5 flex gap-3 overflow-x-auto pb-2 no-scrollbar">
        {items.map((p) => (
          <Link
            key={p.id}
            href={`/product/${p.slug}`}
            className="group w-40 shrink-0 rounded-2xl border border-line bg-white p-2.5 transition-shadow hover:shadow-md sm:w-44"
          >
            <div className="relative aspect-square overflow-hidden rounded-xl bg-mist">
              {p.image ? (
                <Image src={p.image} alt={p.name} fill sizes="176px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
              ) : (
                <span className="flex h-full items-center justify-center text-2xl font-semibold text-line">
                  {p.name.slice(0, 1)}
                </span>
              )}
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug">{p.name}</p>
            <p className="mt-1 text-sm font-semibold">{formatMoney(p.price)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
