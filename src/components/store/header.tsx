"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, User, X, ShoppingBag, ChevronRight } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { useCart } from "./cart-provider";

type NavCategory = { id: string; name: string; slug: string; icon: string | null };

export function Header({
  categories,
  announcement,
  phone,
  loggedIn,
}: {
  categories: NavCategory[];
  announcement: string;
  phone: string;
  loggedIn: boolean;
}) {
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const lastY = useRef(0);
  const router = useRouter();
  const pathname = usePathname();
  const { count } = useCart();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const goingDown = y > lastY.current && y > 120;
      setHidden(goingDown && !menuOpen && !searchOpen);
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(term ? `/products?q=${encodeURIComponent(term)}` : "/products");
  };

  return (
    <>
      <div className="bg-ink text-white">
        <div className="wrap flex h-9 items-center justify-between gap-4 text-[11px] tracking-wide sm:text-xs">
          <p className="truncate text-white/85">{announcement}</p>
          <div className="hidden shrink-0 items-center gap-4 text-white/75 sm:flex">
            <a href={`tel:${phone}`} className="hover:text-white">
              Call {phone}
            </a>
            <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur transition-transform duration-300 ${
          hidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="wrap flex h-16 items-center gap-2 sm:gap-4">
          <button
            type="button"
            className="-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-mist lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <Link href="/" className="flex shrink-0 items-center" aria-label="RYZORA home">
            <Image
              src="/brand/ryzora-logo.svg"
              alt="RYZORA · Smart Choice"
              width={132}
              height={33}
              priority
              className="h-7 w-auto sm:h-8"
            />
          </Link>

          <form onSubmit={submitSearch} className="relative ml-auto hidden max-w-xl flex-1 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              placeholder="Search products, brands and more"
              aria-label="Search products"
              className="field h-10 rounded-full border-line bg-white pl-10 pr-24 text-[13px]"
            />
            <button type="submit" className="btn btn-dark btn-sm absolute right-1 top-1 h-8 rounded-full px-4">
              Search
            </button>
          </form>

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-mist md:hidden"
              aria-label={searchOpen ? "Close search" : "Search"}
            >
              {searchOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Search className="h-5 w-5" strokeWidth={1.75} />}
            </button>
            <Link
              href="/wishlist"
              className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-mist sm:inline-flex"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            <Link
              href={loggedIn ? "/account" : "/login"}
              className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-mist sm:inline-flex"
              aria-label={loggedIn ? "Account" : "Login"}
            >
              <User className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-mist lg:inline-flex"
            >
              {loggedIn ? "Account" : "Sign in"}
            </Link>
            <Link href="/cart" className="btn btn-dark btn-sm ml-1 hidden h-10 rounded-full px-4 lg:inline-flex">
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
              Cart
              {count > 0 ? (
                <span className="ml-0.5 rounded-full bg-white px-1.5 py-0.5 text-[11px] font-semibold leading-none text-ink">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>

        {searchOpen ? (
          <div className="border-t border-line bg-paper px-4 py-3 md:hidden">
            <form onSubmit={submitSearch} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                type="search"
                autoFocus
                placeholder="Search products, brands and more"
                aria-label="Search products"
                className="field h-11 rounded-full bg-white pl-10 pr-20 text-sm"
              />
              <button type="submit" className="btn btn-dark btn-sm absolute right-1 top-1 h-9 rounded-full px-4">
                Go
              </button>
            </form>
          </div>
        ) : null}

        <nav aria-label="Categories" className="hidden border-t border-line lg:block">
          <div className="wrap flex h-11 items-center gap-1 overflow-x-auto no-scrollbar">
            <Link
              href="/products"
              className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-mist"
            >
              All Products
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] text-ink-soft transition-colors hover:bg-mist hover:text-ink"
              >
                {c.icon ? <span className="mr-1">{c.icon}</span> : null}
                {c.name}
              </Link>
            ))}
            <span className="mx-2 h-4 w-px bg-line" />
            <Link href="/products?sort=newest" className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
              Just Arrived
            </Link>
            <Link href="/products?onSale=1" className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
              Offers
            </Link>
            <Link href="/track" className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
              Track Order
            </Link>
            <Link href="/blog" className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
              Articles
            </Link>
          </div>
        </nav>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={110} height={28} className="h-6 w-auto" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <p className="eyebrow mb-2">Shop by category</p>
              <ul className="mb-6 divide-y divide-line">
                <li>
                  <Link href="/products" className="flex items-center justify-between py-3 text-[15px] font-medium">
                    All Products <ChevronRight className="h-4 w-4 text-muted" />
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/category/${c.slug}`}
                      className="flex items-center justify-between py-3 text-[15px]"
                    >
                      <span>
                        {c.icon ? <span className="mr-2">{c.icon}</span> : null}
                        {c.name}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="eyebrow mb-2">Help & account</p>
              <ul className="divide-y divide-line text-[15px]">
                <li><Link href="/track" className="block py-3">Track Order</Link></li>
                <li><Link href="/wishlist" className="block py-3">Wishlist</Link></li>
                <li><Link href={loggedIn ? "/account" : "/login"} className="block py-3">{loggedIn ? "My Account" : "Sign in / Register"}</Link></li>
                <li><Link href="/blog" className="block py-3">Articles</Link></li>
                <li><Link href="/about" className="block py-3">About Us</Link></li>
                <li><Link href="/contact" className="block py-3">Contact Us</Link></li>
                <li><Link href="/faq" className="block py-3">FAQ</Link></li>
              </ul>
            </div>
            <div className="border-t border-line px-5 py-4 text-sm text-ink-soft">
              <a href={`tel:${phone}`} className="font-medium text-ink">Call {phone}</a>
              <p className="mt-1 text-xs text-muted">Cash on Delivery across Bangladesh</p>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
