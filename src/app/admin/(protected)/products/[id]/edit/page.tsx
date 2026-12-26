import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/server";
import { getCategories, getSubcategories } from "@/lib/data/catalog";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormValues } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("products");
  const { id } = await params;
  if (!dbReady()) notFound();
  const db = createAdminClient();
  const { data } = await db.from("ryzora_products").select("*").eq("id", id).limit(1);
  const row = data?.[0] as Row | undefined;
  if (!row) notFound();

  const [{ data: variants }, categories, subcategories] = await Promise.all([
    db.from("ryzora_product_variants").select("*").eq("product_id", id).order("sort_order"),
    getCategories(true),
    getSubcategories(undefined, true),
  ]);

  const initial: ProductFormValues = {
    id: String(row.id),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    sku: String(row.sku ?? ""),
    brand: String(row.brand ?? ""),
    category_id: String(row.category_id ?? ""),
    subcategory_id: String(row.subcategory_id ?? ""),
    short_description: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    sale_price: Number(row.sale_price ?? 0),
    purchase_price: Number(row.purchase_price ?? 0),
    offer_price: row.offer_price == null ? null : Number(row.offer_price),
    stock: Number(row.stock ?? 0),
    min_stock: Number(row.min_stock ?? 5),
    badge: String(row.badge ?? ""),
    warranty: String(row.warranty ?? ""),
    meta_title: String(row.meta_title ?? ""),
    meta_description: String(row.meta_description ?? ""),
    weight_grams: row.weight_grams == null ? null : Number(row.weight_grams),
    featured: Boolean(row.featured),
    is_active: row.is_active === undefined ? true : Boolean(row.is_active),
    images: Array.isArray(row.images) ? (row.images as unknown[]).filter((x): x is string => typeof x === "string") : [],
    variants: (variants ?? []).map((v: Row) => ({
      id: String(v.id),
      label: String(v.label ?? ""),
      sku: String(v.sku ?? ""),
      price_delta: Number(v.price_delta ?? 0),
    })),
  };

  return (
    <>
      <PageHeader title="Edit product" description={initial.name}>
        <Link href={`/product/${initial.slug}`} target="_blank" className="btn btn-outline btn-sm">View on store</Link>
        <Link href="/admin/products" className="btn btn-outline btn-sm">Back to products</Link>
      </PageHeader>
      <ProductForm
        initial={initial}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        subcategories={subcategories.map((s) => ({ id: s.id, name: s.name, category_id: s.category_id }))}
      />
    </>
  );
}
