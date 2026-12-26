import Image from "next/image";
import Link from "next/link";
import { Facebook, MapPin, MessageCircle, Phone } from "lucide-react";
import { BRAND } from "@/lib/constants";
import type { StoreSettings } from "@/lib/types";

export function Footer({ settings, categories }: { settings: StoreSettings; categories: { id: string; name: string; slug: string }[] }) {
  return (
    <footer className="mt-16 bg-ash text-ink-soft">
      <div className="wrap grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={140} height={35} className="h-8 w-auto" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            {settings.store_tagline || BRAND.tagline} RYZORA brings carefully selected products to every doorstep in
            Bangladesh.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <span>{settings.store_address || BRAND.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <a href={`tel:${settings.store_phone}`} className="hover:text-ink">
                {settings.store_phone || BRAND.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                WhatsApp Support
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Facebook className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.75} />
              <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                facebook.com/ryzorabd
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink">Shop</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/products" className="hover:text-ink">All Products</Link></li>
            {categories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="hover:text-ink">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink">Customer Care</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/track" className="hover:text-ink">Track Order</Link></li>
            <li><Link href="/faq" className="hover:text-ink">FAQ</Link></li>
            <li><Link href="/shipping-policy" className="hover:text-ink">Shipping Policy</Link></li>
            <li><Link href="/return-refund-policy" className="hover:text-ink">Return & Refund</Link></li>
            <li><Link href="/contact" className="hover:text-ink">Contact Us</Link></li>
            <li><Link href="/blog" className="hover:text-ink">Articles</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink">Company</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-ink">About Us</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-ink">Privacy Policy</Link></li>
            <li><Link href="/terms-and-conditions" className="hover:text-ink">Terms & Conditions</Link></li>
            <li><Link href="/account/orders" className="hover:text-ink">My Orders</Link></li>
            <li><Link href="/wishlist" className="hover:text-ink">Wishlist</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-black/8">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.store_name || BRAND.name}. All rights reserved.</p>
          <p>Cash on Delivery · bKash · Nagad · Rocket · Upay · Cards via SSLCommerz</p>
        </div>
      </div>
    </footer>
  );
}
