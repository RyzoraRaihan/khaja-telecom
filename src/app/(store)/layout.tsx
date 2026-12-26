import { getSessionUser } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getSettings } from "@/lib/settings";
import { CartProvider } from "@/components/store/cart-provider";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { MobileNav } from "@/components/store/mobile-nav";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories, user] = await Promise.all([getSettings(), getCategories(), getSessionUser()]);

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <Header
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon }))}
          announcement={settings.announcement_text}
          phone={String(settings.store_phone || "")}
          loggedIn={Boolean(user)}
        />
        <main className="flex-1 pb-24 lg:pb-0">{children}</main>
        <Footer
          settings={settings}
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
        />
      </div>
      <MobileNav />
    </CartProvider>
  );
}
