"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Boxes,
  ClipboardList,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tags,
  Ticket,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AdminRole } from "@/lib/constants";
import { canAccessPath } from "@/lib/constants";
import { adminLogout } from "@/app/actions/admin-auth";

const NAV: { group: string; items: { href: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] }[] = [
  {
    group: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Tags },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
      { href: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    group: "Marketing",
    items: [
      { href: "/admin/coupons", label: "Coupons", icon: Ticket },
      { href: "/admin/content", label: "Website content", icon: ImageIcon },
      { href: "/admin/content/posts", label: "Blog posts", icon: FileText },
    ],
  },
  {
    group: "Operations",
    items: [
      { href: "/admin/payments", label: "Payments", icon: Wallet },
      { href: "/admin/delivery", label: "Delivery", icon: Truck },
    ],
  },
  {
    group: "Administration",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/staff", label: "Staff & roles", icon: ShieldCheck },
      { href: "/admin/activity", label: "Activity logs", icon: ClipboardList },
      { href: "/admin/help", label: "Setup guide", icon: Store },
    ],
  },
];

export function AdminSidebar({ member }: { member: { full_name: string | null; email: string | null; role: AdminRole } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const initials = (member.full_name || member.email || "A").slice(0, 1).toUpperCase();

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-ink">R</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-wide">RYZORA</span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-white/50">Admin panel</span>
          </span>
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="text-white/60 hover:text-white lg:hidden" aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => {
          const items = group.items.filter((it) => canAccessPath(member.role, it.href));
          if (items.length === 0) return null;
          return (
            <div key={group.group}>
              <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">{group.group}</p>
              <ul className="space-y-0.5">
                {items.map((it) => {
                  const active = it.href === "/admin" ? pathname === "/admin" : pathname === it.href || pathname.startsWith(it.href + "/");
                  const Icon = it.icon;
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                          active ? "bg-white text-ink font-medium" : "text-white/75 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        <div className="px-2.5 pt-2">
          <Link href="/" target="_blank" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-white/70 hover:bg-white/10 hover:text-white">
            <Store className="h-4 w-4" strokeWidth={1.75} /> View storefront
          </Link>
        </div>
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{member.full_name || member.email}</p>
            <p className="truncate text-[11px] capitalize text-white/50">{member.role} · {member.email}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Link href="/admin/settings" className="flex-1 rounded-lg border border-white/15 px-3 py-1.5 text-center text-xs text-white/80 hover:bg-white/10">
            My profile
          </Link>
          <form action={adminLogout}>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10" aria-label="Sign out">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 bg-ink text-white lg:block">{content}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white px-4 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line" aria-label="Open admin menu">
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/admin" className="flex items-center gap-2 text-sm font-semibold">
          RYZORA <span className="text-xs font-normal text-muted">Admin</span>
        </Link>
        <span className="ml-auto text-xs capitalize text-muted">{member.role}</span>
      </div>
      {open ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 bg-ink text-white shadow-2xl">{content}</div>
        </div>
      ) : null}
    </>
  );
}

export { BarChart3 };
