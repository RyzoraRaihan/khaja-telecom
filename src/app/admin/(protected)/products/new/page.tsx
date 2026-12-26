import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady } from "@/lib/data/admin";
import { getCategories, getSubcategories } from "@/lib/data/catalog";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdmin("products");
  const [categories, subcategories] = await Promise.all([getCategories(true), getSubcategories(undefined, true)]);

  const initial: ProductFormValues = {
    name: "",
    slug: "",
    sku: "",
    brand: "",
    category_id: "",
    subcategory_id: "",
    short_description: "",
    description: "",
    sale_price: 0,
    purchase_price: 0,
    offer_price: null,
    stock: 0,
    min_stock: 5,
    badge: "",
    warranty: "",
    meta_title: "",
    meta_description: "",
    weight_grams: null,
    featured: false,
    is_active: true,
    images: [],
    variants: [],
  };

  return (
    <>
      <PageHeader title="Add product" description="Create a product in the RYZORA catalogue.">
        <Link href="/admin/products" className="btn btn-outline btn-sm">Back to products</Link>
      </PageHeader>
      {!dbReady() ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          Saving is disabled until the Supabase environment variables are set.
        </p>
      ) : null}
      <ProductForm
        initial={initial}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        subcategories={subcategories.map((s) => ({ id: s.id, name: s.name, category_id: s.category_id }))}
      />
    </>
  );
}
