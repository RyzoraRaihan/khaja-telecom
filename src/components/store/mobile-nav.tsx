"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, PackageSearch, ShoppingBag, User } from "lucide-react";
import { useCart } from "./cart-provider";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/track", label: "Track", icon: PackageSearch },
  { href: "/cart", label: "Cart", icon: ShoppingBag },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: User },
];

export function MobileNav() {
  const pathname = usePathname();
  const { count, wishlist } = useCart();

  if (pathname.startsWith("/admin") || pathname.startsWith("/invoice")) return null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.href === "/" ? pathname === "/" : pathname === it.href || pathname.startsWith(it.href + "/");
          const Icon = it.icon;
          const badge = it.href === "/cart" ? count : it.href === "/wishlist" ? wishlist.length : 0;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2 : 1.6} />
                  {badge > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold leading-none text-white">
                      {badge}
                    </span>
                  ) : null}
                </span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
