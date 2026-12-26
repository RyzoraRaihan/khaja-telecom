"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { useCart } from "./cart-provider";
import { formatMoney } from "@/lib/format";

export function WishlistView() {
  const { wishlist, toggleWishlist, ready } = useCart();

  if (!ready) return <div className="card h-48 animate-pulse bg-mist" aria-hidden="true" />;

  if (wishlist.length === 0) {
    return (
      <div className="card flex flex-col items-center px-6 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mist">
          <Heart className="h-7 w-7 text-ink-soft" strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 text-xl font-semibold">Your wishlist is empty</h2>
        <p className="mt-2 max-w-md text-sm text-muted">Tap the heart on any product to save it here for later.</p>
        <Link href="/products" className="btn btn-dark mt-6">Browse products</Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {wishlist.map((w) => (
        <li key={w.productId} className="card overflow-hidden">
          <Link href={`/product/${w.slug}`} className="relative block aspect-square bg-mist">
            {w.image ? (
              <Image src={w.image} alt={w.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-2xl font-semibold text-line">{w.name.slice(0, 1)}</span>
            )}
          </Link>
          <div className="p-3">
            <Link href={`/product/${w.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:underline">
              {w.name}
            </Link>
            <p className="mt-1.5 text-sm font-semibold">{formatMoney(w.price)}</p>
            <div className="mt-3 flex gap-2">
              <Link href={`/product/${w.slug}`} className="btn btn-dark btn-sm flex-1">View</Link>
              <button
                type="button"
                onClick={() => toggleWishlist(w)}
                aria-label={`Remove ${w.name} from wishlist`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted hover:border-ink hover:text-ink"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
