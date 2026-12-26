"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/audit";
import { firstError, productSchema, categorySchema, subcategorySchema } from "@/lib/validators";
import { slugify } from "@/lib/format";
import type { ActionState } from "@/components/action-form";

type VariantInput = { id?: string; label: string; sku?: string; price_delta?: number };

function safeImageList(raw: unknown): string[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter((x) => x.startsWith("https://") || x.startsWith("http://") || x.startsWith("/"))
    .slice(0, 12);
}

function parseVariants(raw: unknown): VariantInput[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  const out: VariantInput[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const v = item as Record<string, unknown>;
    const label = String(v.label ?? "").trim().slice(0, 80);
    if (!label) continue;
    const delta = Number(v.price_delta ?? 0);
    out.push({
      id: typeof v.id === "string" && v.id ? v.id : undefined,
      label,
      sku: String(v.sku ?? "").trim().slice(0, 60) || undefined,
      price_delta: Number.isFinite(delta) ? delta : 0,
    });
    if (out.length >= 30) break;
  }
  return out;
}

function fail(message: string, redirectTo?: string): ActionState {
  if (redirectTo) redirect(`${redirectTo}?error=${encodeURIComponent(message)}`);
  return { ok: false, message };
}

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("products");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = productSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    name: formData.get("name"),
    slug: String(formData.get("slug") ?? ""),
    sku: String(formData.get("sku") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    category_id: String(formData.get("category_id") ?? ""),
    subcategory_id: String(formData.get("subcategory_id") ?? ""),
    short_description: String(formData.get("short_description") ?? ""),
    description: String(formData.get("description") ?? ""),
    sale_price: formData.get("sale_price"),
    purchase_price: formData.get("purchase_price") ? Number(formData.get("purchase_price")) : 0,
    offer_price: String(formData.get("offer_price") ?? ""),
    stock: formData.get("stock"),
    min_stock: formData.get("min_stock") ?? 5,
    badge: String(formData.get("badge") ?? ""),
    warranty: String(formData.get("warranty") ?? ""),
    meta_title: String(formData.get("meta_title") ?? ""),
    meta_description: String(formData.get("meta_description") ?? ""),
    weight_grams: String(formData.get("weight_grams") ?? ""),
    images: "[]",
    featured: formData.get("featured") === "1",
    is_active: formData.get("is_active") === "1",
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;
  if (d.offer_price !== null && d.offer_price > 0 && d.sale_price > 0 && d.offer_price >= d.sale_price) {
    return fail("Offer price must be lower than the regular price.");
  }
  const images = safeImageList(formData.get("images"));
  const variants = parseVariants(formData.get("variants"));
  const variantIdsInForm = new Set(variants.map((v) => v.id).filter(Boolean));
  const db = createAdminClient();

  try {
    const baseSlug = slugify(d.slug || d.name) || `product-${Date.now()}`;
    let slug = baseSlug;
    for (let i = 2; i <= 50; i++) {
      const { data: taken } = await db.from("ryzora_products").select("id").eq("slug", slug).neq("id", d.id || "00000000-0000-0000-0000-000000000000").limit(1);
      if (!taken || taken.length === 0) break;
      slug = `${baseSlug}-${i}`;
    }

    const payload = {
      name: d.name,
      slug,
      sku: d.sku || null,
      brand: d.brand || null,
      category_id: d.category_id || null,
      subcategory_id: d.subcategory_id || null,
      short_description: d.short_description || null,
      description: d.description || null,
      images,
      sale_price: d.sale_price,
      purchase_price: d.purchase_price ?? 0,
      offer_price: d.offer_price && d.offer_price > 0 ? d.offer_price : null,
      stock: d.stock,
      min_stock: d.min_stock,
      featured: Boolean(d.featured),
      is_active: d.is_active ?? true,
      badge: d.badge || null,
      warranty: d.warranty || null,
      meta_title: d.meta_title || null,
      meta_description: d.meta_description || null,
      weight_grams: d.weight_grams ?? null,
      updated_at: new Date().toISOString(),
    };

    let productId = d.id;
    let previousStock: number | null = null;
    if (productId) {
      const { data: before } = await db.from("ryzora_products").select("stock,name").eq("id", productId).limit(1);
      if (!before || before.length === 0) return fail("Product not found.");
      previousStock = Number(before[0].stock ?? 0);
      const { error } = await db.from("ryzora_products").update(payload).eq("id", productId);
      if (error) return fail(`Could not save: ${error.message}`);
    } else {
      const { data: created, error } = await db
        .from("ryzora_products")
        .insert({ ...payload, store_id: null, created_at: new Date().toISOString() })
        .select("id")
        .single();
      if (error || !created) return fail(`Could not create the product: ${error?.message ?? "unknown error"}`);
      productId = String(created.id);
    }

    // Variant sync
    const { data: existingVariants } = await db.from("ryzora_product_variants").select("id").eq("product_id", productId);
    const existingIds = new Set((existingVariants ?? []).map((v: { id: string }) => v.id));
    const removed = [...existingIds].filter((id) => !variantIdsInForm.has(id));
    if (removed.length) await db.from("ryzora_product_variants").delete().in("id", removed);
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      if (v.id && existingIds.has(v.id)) {
        await db
          .from("ryzora_product_variants")
          .update({ label: v.label, sku: v.sku ?? null, price_delta: v.price_delta ?? 0, sort_order: i, active: true })
          .eq("id", v.id);
      } else {
        await db.from("ryzora_product_variants").insert({
          product_id: productId,
          label: v.label,
          sku: v.sku ?? null,
          price_delta: v.price_delta ?? 0,
          sort_order: i,
          active: true,
        });
      }
    }

    // Stock history
    if (!d.id && d.stock > 0) {
      await db.from("ryzora_stock_logs").insert({
        product_id: productId,
        product_name: d.name,
        type: "IN",
        qty: d.stock,
        stock_before: 0,
        stock_after: d.stock,
        note: "Opening stock (product created)",
      });
    } else if (d.id && previousStock !== null && previousStock !== d.stock) {
      const diff = d.stock - previousStock;
      await db.from("ryzora_stock_logs").insert({
        product_id: productId,
        product_name: d.name,
        type: diff > 0 ? "IN" : "OUT",
        qty: diff,
        stock_before: previousStock,
        stock_after: d.stock,
        note: "Stock changed in product editor",
      });
    }

    await logActivity(ctx, d.id ? "product.update" : "product.create", "ryzora_products", productId, { name: d.name, stock: d.stock });
    for (const p of ["/", "/products", "/admin/products", `/admin/products/${productId}/edit`]) revalidatePath(p);
    redirect(`/admin/products?notice=${d.id ? "updated" : "created"}`);
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    console.error("saveProduct failed", error);
    return fail("Could not save the product. Check the database migration and try again.");
  }
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("products");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/products?error=Missing+product+id");
  const db = createAdminClient();
  const { count } = await db.from("ryzora_order_items").select("id", { count: "exact", head: true }).eq("product_id", id);
  if ((count ?? 0) > 0) {
    // Keep history intact: deactivate instead of deleting.
    await db.from("ryzora_products").update({ is_active: false }).eq("id", id);
    await logActivity(ctx, "product.deactivate_instead_of_delete", "ryzora_products", id, { order_items: count });
    revalidatePath("/admin/products");
    redirect("/admin/products?notice=deactivated_has_orders");
  }
  const { error } = await db.from("ryzora_products").delete().eq("id", id);
  await logActivity(ctx, "product.delete", "ryzora_products", id, { error: error?.message ?? null });
  revalidatePath("/admin/products");
  redirect(error ? `/admin/products?error=${encodeURIComponent("Delete failed: " + error.message)}` : "/admin/products?notice=deleted");
}

export async function bulkProducts(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("products");
  const ids = formData.getAll("ids").map(String).filter(Boolean).slice(0, 200);
  const action = String(formData.get("bulk_action") ?? "");
  if (ids.length === 0) redirect("/admin/products?error=Select+at+least+one+product");
  const db = createAdminClient();
  let notice = "";
  if (action === "activate") {
    await db.from("ryzora_products").update({ is_active: true }).in("id", ids);
    notice = "bulk_activated";
  } else if (action === "deactivate") {
    await db.from("ryzora_products").update({ is_active: false }).in("id", ids);
    notice = "bulk_deactivated";
  } else if (action === "feature") {
    await db.from("ryzora_products").update({ featured: true }).in("id", ids);
    notice = "bulk_featured";
  } else if (action === "unfeature") {
    await db.from("ryzora_products").update({ featured: false }).in("id", ids);
    notice = "bulk_unfeatured";
  } else if (action === "delete") {
    const { data: used } = await db.from("ryzora_order_items").select("product_id").in("product_id", ids);
    const usedSet = new Set((used ?? []).map((r: { product_id: string }) => r.product_id));
    const safeIds = ids.filter((id) => !usedSet.has(id));
    if (usedSet.size) await db.from("ryzora_products").update({ is_active: false }).in("id", [...usedSet]);
    if (safeIds.length) await db.from("ryzora_products").delete().in("id", safeIds);
    notice = `bulk_deleted_${safeIds.length}_deactivated_${usedSet.size}`;
  } else {
    redirect("/admin/products?error=Choose+a+bulk+action");
  }
  await logActivity(ctx, `product.bulk_${action}`, "ryzora_products", null, { ids, count: ids.length });
  revalidatePath("/admin/products");
  redirect(`/admin/products?notice=${notice}`);
}

export async function adjustStock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("inventory");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const productId = String(formData.get("product_id") ?? "");
  const mode = String(formData.get("mode") ?? "in");
  const qty = Math.floor(Number(formData.get("qty") ?? 0));
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  if (!productId) return { ok: false, message: "Select a product." };
  if (!Number.isFinite(qty) || qty < 0 || (mode !== "set" && qty < 1)) {
    return { ok: false, message: "Enter a valid quantity (1 or more)." };
  }
  const db = createAdminClient();
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: rows } = await db.from("ryzora_products").select("id,name,stock").eq("id", productId).limit(1);
    const product = rows?.[0] as { id: string; name: string; stock: number } | undefined;
    if (!product) return { ok: false, message: "Product not found." };
    const before = Number(product.stock ?? 0);
    const after = mode === "in" ? before + qty : mode === "out" ? before - qty : qty;
    if (after < 0) return { ok: false, message: `Cannot remove ${qty}. Only ${before} in stock.` };
    const { data: updated } = await db.from("ryzora_products").update({ stock: after }).eq("id", productId).eq("stock", before).select("id");
    if (updated && updated.length > 0) {
      await db.from("ryzora_stock_logs").insert({
        product_id: productId,
        product_name: product.name,
        type: mode === "in" ? "IN" : mode === "out" ? "OUT" : "ADJUST",
        qty: after - before,
        stock_before: before,
        stock_after: after,
        note: note || (mode === "set" ? "Stock set by admin" : mode === "in" ? "Stock added by admin" : "Stock removed by admin"),
      });
      await logActivity(ctx, `stock.${mode}`, "ryzora_products", productId, { before, after, note });
      revalidatePath("/admin/inventory");
      revalidatePath("/admin/products");
      return { ok: true, message: `${product.name}: stock is now ${after}.` };
    }
  }
  return { ok: false, message: "Stock changed at the same time. Please try again." };
}

export async function saveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("categories");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = categorySchema.safeParse({
    id: String(formData.get("id") ?? ""),
    name: formData.get("name"),
    slug: String(formData.get("slug") ?? ""),
    icon: String(formData.get("icon") ?? ""),
    description: String(formData.get("description") ?? ""),
    image_url: String(formData.get("image_url") ?? ""),
    sort_order: formData.get("sort_order") ?? 0,
    is_active: formData.get("is_active") === "1",
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;
  const db = createAdminClient();
  try {
    const baseSlug = slugify(d.slug || d.name) || `category-${Date.now()}`;
    let slug = baseSlug;
    for (let i = 2; i <= 50; i++) {
      const { data: taken } = await db.from("ryzora_categories").select("id").eq("slug", slug).neq("id", d.id || "00000000-0000-0000-0000-000000000000").limit(1);
      if (!taken || taken.length === 0) break;
      slug = `${baseSlug}-${i}`;
    }
    const payload = {
      name: d.name,
      slug,
      icon: d.icon || null,
      description: d.description || null,
      image_url: d.image_url || null,
      sort_order: d.sort_order ?? 0,
      is_active: d.is_active ?? true,
    };
    if (d.id) {
      const { error } = await db.from("ryzora_categories").update(payload).eq("id", d.id);
      if (error) return fail(`Could not save category: ${error.message}`);
    } else {
      const { error } = await db.from("ryzora_categories").insert(payload);
      if (error) return fail(`Could not add category: ${error.message}`);
    }
    await logActivity(ctx, d.id ? "category.update" : "category.create", "ryzora_categories", d.id || null, { name: d.name });
    revalidatePath("/admin/categories");
    revalidatePath("/");
    redirect("/admin/categories?notice=saved");
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return fail("Could not save the category.");
  }
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("categories");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/categories?error=Missing+category+id");
  const db = createAdminClient();
  const { count } = await db.from("ryzora_products").select("id", { count: "exact", head: true }).eq("category_id", id);
  if ((count ?? 0) > 0) {
    redirect(`/admin/categories?error=${encodeURIComponent(`This category still has ${count} products. Move them first.`)}`);
  }
  const { error } = await db.from("ryzora_categories").delete().eq("id", id);
  await logActivity(ctx, "category.delete", "ryzora_categories", id, { error: error?.message ?? null });
  revalidatePath("/admin/categories");
  redirect(error ? `/admin/categories?error=${encodeURIComponent(error.message)}` : "/admin/categories?notice=deleted");
}

export async function saveSubcategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("categories");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = subcategorySchema.safeParse({
    id: String(formData.get("id") ?? ""),
    category_id: String(formData.get("category_id") ?? ""),
    name: formData.get("name"),
    slug: String(formData.get("slug") ?? ""),
    sort_order: formData.get("sort_order") ?? 0,
    is_active: formData.get("is_active") === "1",
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  const d = parsed.data;
  const db = createAdminClient();
  try {
    const baseSlug = slugify(d.slug || d.name) || `sub-${Date.now()}`;
    let slug = baseSlug;
    for (let i = 2; i <= 50; i++) {
      const { data: taken } = await db.from("ryzora_subcategories").select("id").eq("slug", slug).neq("id", d.id || "00000000-0000-0000-0000-000000000000").limit(1);
      if (!taken || taken.length === 0) break;
      slug = `${baseSlug}-${i}`;
    }
    const payload = { category_id: d.category_id, name: d.name, slug, sort_order: d.sort_order ?? 0, is_active: d.is_active ?? true };
    const { error } = d.id
      ? await db.from("ryzora_subcategories").update(payload).eq("id", d.id)
      : await db.from("ryzora_subcategories").insert(payload);
    if (error) return fail(`Could not save subcategory: ${error.message}`);
    await logActivity(ctx, d.id ? "subcategory.update" : "subcategory.create", "ryzora_subcategories", d.id || null, { name: d.name });
    revalidatePath("/admin/categories");
    redirect("/admin/categories?notice=sub_saved");
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    return fail("Could not save the subcategory.");
  }
}

export async function deleteSubcategory(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("categories");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/categories?error=Missing+subcategory+id");
  const db = createAdminClient();
  await db.from("ryzora_products").update({ subcategory_id: null }).eq("subcategory_id", id);
  const { error } = await db.from("ryzora_subcategories").delete().eq("id", id);
  await logActivity(ctx, "subcategory.delete", "ryzora_subcategories", id, { error: error?.message ?? null });
  revalidatePath("/admin/categories");
  redirect(error ? `/admin/categories?error=${encodeURIComponent(error.message)}` : "/admin/categories?notice=sub_deleted");
}
