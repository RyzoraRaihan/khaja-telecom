import type { Metadata } from "next";
import { WishlistView } from "@/components/store/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Products you saved at RYZORA.",
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <div className="wrap py-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Wishlist</h1>
      <p className="mt-2 text-sm text-ink-soft">Saved on this device. Tap the heart on a product to add or remove it.</p>
      <div className="mt-8">
        <WishlistView />
      </div>
    </div>
  );
}
