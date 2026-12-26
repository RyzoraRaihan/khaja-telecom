"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut, MapPin, Package, User } from "lucide-react";
import { logout } from "@/app/actions/auth";

const links = [
  { href: "/account", label: "Profile", icon: User },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account navigation" className="card p-2 lg:w-56">
      <ul className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col">
        {links.map((l) => {
          const active = l.href === "/account" ? pathname === "/account" : pathname.startsWith(l.href);
          const Icon = l.icon;
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                  active ? "bg-ink text-white" : "text-ink-soft hover:bg-mist hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} /> {l.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0">
          <form action={logout}>
            <button type="submit" className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-ink-soft hover:bg-mist hover:text-ink">
              <LogOut className="h-4 w-4" strokeWidth={1.75} /> Sign out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
