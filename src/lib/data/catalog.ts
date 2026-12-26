import "server-only";
import { cache } from "react";
import { firstImage, sanitizeSearch } from "../format";
import { createPublicClient, isSupabaseConfigured } from "../supabase/server";
import type {
  Banner,
  Category,
  District,
  PaymentMethod,
  Post,
  Product,
  Review,
  Subcategory,
  Upazila,
  Variant,
} from "../types";

type Row = Record<string, unknown>;

export function mapProduct(row: Row, categories?: Map<string, Category>): Product {
  const cat = row.category_id ? categories?.get(String(row.category_id)) : undefined;
  const images = Array.isArray(row.images) ? (row.images as unknown[]).filter((x): x is string => typeof x === "string") : [];
  return {
    id: String(row.id),
    name: String(row.name ?? "Untitled product"),
    slug: String(row.slug ?? row.id),
    sku: (row.sku as string | null) ?? null,
    brand: (row.brand as string | null) ?? null,
    category_id: (row.category_id as string | null) ?? null,
    subcategory_id: (row.subcategory_id as string | null) ?? null,
    short_description: (row.short_description as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    images,
    sale_price: Number(row.sale_price ?? 0),
    purchase_price: row.purchase_price == null ? null : Number(row.purchase_price),
    offer_price: row.offer_price == null ? null : Number(row.offer_price),
    stock: Number(row.stock ?? 0),
    min_stock: Number(row.min_stock ?? 0),
    featured: Boolean(row.featured),
    is_active: row.is_active === undefined || row.is_active === null ? true : Boolean(row.is_active),
    badge: (row.badge as string | null) ?? null,
    warranty: (row.warranty as string | null) ?? null,
    meta_title: (row.meta_title as string | null) ?? null,
    meta_description: (row.meta_description as string | null) ?? null,
    weight_grams: row.weight_grams == null ? null : Number(row.weight_grams),
    created_at: (row.created_at as string | null) ?? null,
    updated_at: (row.updated_at as string | null) ?? null,
    category_name: cat?.name ?? null,
    category_slug: cat?.slug ?? null,
  };
}

export const getCategories = cache(async (includeInactive = false): Promise<Category[]> => {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    let query = sb.from("ryzora_categories").select("*").order("sort_order", { ascending: true }).order("name");
    if (!includeInactive) query = query.eq("is_active", true);
    const { data, error } = await query;
    if (error) {
      // Fresh install before migration: fall back to legacy columns.
      const legacy = await sb.from("ryzora_categories").select("*").order("name");
      if (legacy.error) return [];
      return (legacy.data ?? []).map((r: Row) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug ?? r.id),
        icon: (r.icon as string | null) ?? null,
        description: null,
        image_url: null,
        sort_order: 0,
        is_active: true,
      }));
    }
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug ?? r.id),
      icon: (r.icon as string | null) ?? null,
      description: (r.description as string | null) ?? null,
      image_url: (r.image_url as string | null) ?? null,
      sort_order: Number(r.sort_order ?? 0),
      is_active: r.is_active === undefined ? true : Boolean(r.is_active),
    }));
  } catch (error) {
    console.error("getCategories failed", error);
    return [];
  }
});

async function categoryMap(): Promise<Map<string, Category>> {
  const cats = await getCategories(true);
  return new Map(cats.map((c) => [c.id, c]));
}

export async function getSubcategories(categoryId?: string, includeInactive = false): Promise<Subcategory[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    let q = sb.from("ryzora_subcategories").select("*").order("sort_order").order("name");
    if (categoryId) q = q.eq("category_id", categoryId);
    if (!includeInactive) q = q.eq("is_active", true);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      category_id: (r.category_id as string | null) ?? null,
      name: String(r.name),
      slug: String(r.slug ?? r.id),
      icon: (r.icon as string | null) ?? null,
      image_url: (r.image_url as string | null) ?? null,
      sort_order: Number(r.sort_order ?? 0),
      is_active: r.is_active === undefined ? true : Boolean(r.is_active),
    }));
  } catch {
    return [];
  }
}

export type ProductQuery = {
  q?: string;
  category?: string; // slug
  subcategory?: string; // slug
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  onSale?: boolean;
  featured?: boolean;
  badge?: string;
  includeInactive?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "name" | "rating" | "stock";
  page?: number;
  perPage?: number;
  limit?: number;
  excludeId?: string;
};

const SORTS: Record<NonNullable<ProductQuery["sort"]>, { column: string; ascending: boolean }> = {
  newest: { column: "created_at", ascending: false },
  price_asc: { column: "sale_price", ascending: true },
  price_desc: { column: "sale_price", ascending: false },
  name: { column: "name", ascending: true },
  rating: { column: "created_at", ascending: false },
  stock: { column: "stock", ascending: false },
};

export async function getProducts(
  params: ProductQuery = {},
): Promise<{ items: Product[]; total: number; page: number; perPage: number; pages: number }> {
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(60, Math.max(1, params.perPage ?? 12));
  const empty = { items: [] as Product[], total: 0, page, perPage, pages: 0 };
  if (!isSupabaseConfigured()) return empty;

  try {
    const sb = createPublicClient();
    const cats = await categoryMap();
    let categoryId: string | undefined;
    if (params.category) {
      const cat = [...cats.values()].find((c) => c.slug === params.category);
      if (!cat) return empty;
      categoryId = cat.id;
    }
    let subcategoryId: string | undefined;
    if (params.subcategory) {
      const { data: subs } = await sb
        .from("ryzora_subcategories")
        .select("id")
        .eq("slug", params.subcategory)
        .limit(1);
      if (!subs || subs.length === 0) return empty;
      subcategoryId = String(subs[0].id);
    }

    let q = sb.from("ryzora_products").select("*", { count: "exact" });
    if (!params.includeInactive) q = q.eq("is_active", true);
    if (categoryId) q = q.eq("category_id", categoryId);
    if (subcategoryId) q = q.eq("subcategory_id", subcategoryId);
    if (params.brand) q = q.eq("brand", params.brand);
    if (params.featured) q = q.eq("featured", true);
    if (params.onSale) q = q.not("offer_price", "is", null).gt("offer_price", 0);
    if (params.inStock) q = q.gt("stock", 0);
    if (params.excludeId) q = q.neq("id", params.excludeId);
    if (params.maxPrice != null) q = q.lte("offer_price", params.maxPrice).lte("sale_price", params.maxPrice);
    const search = params.q ? sanitizeSearch(params.q) : "";
    if (search) q = q.or(`name.ilike.%${search}%,brand.ilike.%${search}%,sku.ilike.%${search}%`);

    const sort = SORTS[params.sort ?? "newest"];
    const size = params.limit ? Math.min(params.limit, perPage) : perPage;
    q = q.order(sort.column, { ascending: sort.ascending }).range((page - 1) * size, page * size - 1);

    let { data, count, error } = await q;
    if (error) {
      // The database may not have the migration yet. Retry on legacy columns.
      let legacy = sb.from("ryzora_products").select("*", { count: "exact" });
      if (categoryId) legacy = legacy.eq("category_id", categoryId);
      if (params.brand) legacy = legacy.eq("brand", params.brand);
      if (search) legacy = legacy.ilike("name", `%${search}%`);
      legacy = legacy.order(sort.column === "is_active" ? "created_at" : sort.column, { ascending: sort.ascending });
      legacy = legacy.range((page - 1) * perPage, page * perPage - 1);
      const retry = await legacy;
      if (retry.error) return empty;
      data = retry.data;
      count = retry.count;
    }

    let items = (data ?? []).map((r: Row) => mapProduct(r, cats));
    // offer_price filtering when only offer_price matches maxPrice in mixed rows
    if (params.minPrice != null || params.maxPrice != null) {
      items = items.filter((p) => {
        const price = p.offer_price && p.offer_price > 0 && p.offer_price < p.sale_price ? p.offer_price : p.sale_price;
        if (params.minPrice != null && price < params.minPrice) return false;
        if (params.maxPrice != null && price > params.maxPrice) return false;
        return true;
      });
    }
    if (params.onSale) {
      items = items.filter((p) => p.offer_price && p.offer_price > 0 && p.offer_price < p.sale_price);
    }
    if (params.inStock) items = items.filter((p) => p.stock > 0);
    if (params.badge) items = items.filter((p) => p.badge === params.badge);

    const total = count ?? items.length;
    return { items, total, page, perPage, pages: Math.max(0, Math.ceil(total / perPage)) };
  } catch (error) {
    console.error("getProducts failed", error);
    return empty;
  }
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  const clean = ids.filter(Boolean).slice(0, 40);
  if (!isSupabaseConfigured() || clean.length === 0) return [];
  try {
    const sb = createPublicClient();
    const cats = await categoryMap();
    const { data, error } = await sb.from("ryzora_products").select("*").in("id", clean);
    if (error) return [];
    return (data ?? []).map((r: Row) => mapProduct(r, cats));
  } catch {
    return [];
  }
}

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  if (!isSupabaseConfigured()) return null;
  try {
    const sb = createPublicClient();
    const cats = await categoryMap();
    let { data, error } = await sb.from("ryzora_products").select("*").eq("slug", slug).limit(1);
    if (error || !data || data.length === 0) {
      const fallback = await sb.from("ryzora_products").select("*").eq("id", slug).limit(1);
      if (fallback.error || !fallback.data || fallback.data.length === 0) return null;
      data = fallback.data;
    }
    return mapProduct(data[0] as Row, cats);
  } catch (error) {
    console.error("getProductBySlug failed", error);
    return null;
  }
});

export async function getProductById(id: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const sb = createPublicClient();
    const cats = await categoryMap();
    const { data, error } = await sb.from("ryzora_products").select("*").eq("id", id).limit(1);
    if (error || !data || data.length === 0) return null;
    return mapProduct(data[0] as Row, cats);
  } catch {
    return null;
  }
}

export async function getVariants(productId: string, includeInactive = false): Promise<Variant[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    let q = sb.from("ryzora_product_variants").select("*").eq("product_id", productId).order("sort_order");
    if (!includeInactive) q = q.eq("active", true);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      product_id: String(r.product_id),
      label: String(r.label),
      sku: (r.sku as string | null) ?? null,
      price_delta: Number(r.price_delta ?? 0),
      sort_order: Number(r.sort_order ?? 0),
      active: r.active === undefined ? true : Boolean(r.active),
    }));
  } catch {
    return [];
  }
}

export async function getApprovedReviews(productId: string): Promise<Review[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_reviews")
      .select("*")
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return [];
    return (data ?? []).map(mapReview);
  } catch {
    return [];
  }
}

export function mapReview(r: Row): Review {
  return {
    id: String(r.id),
    product_id: String(r.product_id),
    reviewer_name: String(r.reviewer_name ?? "Customer"),
    rating: Number(r.rating ?? 5),
    title: (r.title as string | null) ?? null,
    body: (r.body as string | null) ?? null,
    status: String(r.status ?? "pending"),
    created_at: String(r.created_at ?? ""),
  };
}

export async function getLatestReviews(limit = 6): Promise<Review[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_reviews")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) return [];
    return (data ?? []).map(mapReview);
  } catch {
    return [];
  }
}

export async function getRatingSummary(productId: string): Promise<{ rating: number; count: number }> {
  if (!isSupabaseConfigured()) return { rating: 0, count: 0 };
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_reviews")
      .select("rating")
      .eq("product_id", productId)
      .eq("status", "approved");
    if (error || !data || data.length === 0) return { rating: 0, count: 0 };
    const sum = data.reduce((s, r: Row) => s + Number(r.rating ?? 0), 0);
    return { rating: Math.round((sum / data.length) * 10) / 10, count: data.length };
  } catch {
    return { rating: 0, count: 0 };
  }
}

export async function getAllBrands(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb.from("ryzora_products").select("brand").not("brand", "is", null).limit(1000);
    if (error) return [];
    const set = new Set<string>();
    for (const r of data ?? []) {
      const b = String((r as Row).brand ?? "").trim();
      if (b) set.add(b);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

export async function getBanners(placement?: Banner["placement"], includeInactive = false): Promise<Banner[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    let q = sb.from("ryzora_banners").select("*").order("sort_order").order("created_at", { ascending: false });
    if (placement) q = q.eq("placement", placement);
    if (!includeInactive) q = q.eq("active", true);
    const { data, error } = await q;
    if (error) return [];
    const now = Date.now();
    return (data ?? [])
      .map(
        (r: Row): Banner => ({
          id: String(r.id),
          placement: (r.placement as Banner["placement"]) ?? "hero",
          title: (r.title as string | null) ?? null,
          subtitle: (r.subtitle as string | null) ?? null,
          eyebrow: (r.eyebrow as string | null) ?? null,
          image_url: (r.image_url as string | null) ?? null,
          link_url: (r.link_url as string | null) ?? null,
          cta_label: (r.cta_label as string | null) ?? null,
          sort_order: Number(r.sort_order ?? 0),
          active: r.active === undefined ? true : Boolean(r.active),
          starts_at: (r.starts_at as string | null) ?? null,
          ends_at: (r.ends_at as string | null) ?? null,
        }),
      )
      .filter((b) => {
        if (includeInactive) return true;
        if (b.starts_at && new Date(b.starts_at).getTime() > now) return false;
        if (b.ends_at && new Date(b.ends_at).getTime() < now) return false;
        return true;
      });
  } catch {
    return [];
  }
}

export async function getPaymentMethods(includeInactive = false): Promise<PaymentMethod[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    let q = sb.from("ryzora_payment_methods").select("*").order("sort_order");
    if (!includeInactive) q = q.eq("enabled", true);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      code: String(r.code),
      name: String(r.name),
      account_number: (r.account_number as string | null) ?? null,
      account_type: (r.account_type as string | null) ?? null,
      instructions: (r.instructions as string | null) ?? null,
      enabled: Boolean(r.enabled),
      sort_order: Number(r.sort_order ?? 0),
    }));
  } catch {
    return [];
  }
}

export async function getDeliveryLocations(): Promise<{ districts: District[]; upazilas: Upazila[] }> {
  if (!isSupabaseConfigured()) return { districts: [], upazilas: [] };
  try {
    const sb = createPublicClient();
    const [d, u] = await Promise.all([
      sb.from("ryzora_districts").select("*").eq("active", true).order("division").order("name"),
      sb.from("ryzora_upazilas").select("*").order("name"),
    ]);
    return {
      districts:
        d.error || !d.data
          ? []
          : d.data.map((r: Row) => ({
              id: Number(r.id),
              division: String(r.division),
              name: String(r.name),
              charge: r.charge == null ? null : Number(r.charge),
              active: Boolean(r.active ?? true),
            })),
      upazilas:
        u.error || !u.data
          ? []
          : u.data.map((r: Row) => ({ id: Number(r.id), district_id: Number(r.district_id), name: String(r.name) })),
    };
  } catch {
    return { districts: [], upazilas: [] };
  }
}

export async function getPublishedPosts(limit = 20): Promise<Post[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_posts")
      .select("*")
      .eq("published", true)
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error) return [];
    return (data ?? []).map(mapPost);
  } catch {
    return [];
  }
}

export function mapPost(r: Row): Post {
  return {
    id: String(r.id),
    title: String(r.title),
    slug: String(r.slug),
    excerpt: (r.excerpt as string | null) ?? null,
    cover_url: (r.cover_url as string | null) ?? null,
    content: (r.content as string | null) ?? null,
    author: (r.author as string | null) ?? null,
    published: Boolean(r.published),
    published_at: (r.published_at as string | null) ?? null,
    meta_title: (r.meta_title as string | null) ?? null,
    meta_description: (r.meta_description as string | null) ?? null,
    created_at: String(r.created_at ?? ""),
  };
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const sb = createPublicClient();
    const { data, error } = await sb.from("ryzora_posts").select("*").eq("slug", slug).eq("published", true).limit(1);
    if (error || !data || data.length === 0) return null;
    return mapPost(data[0] as Row);
  } catch {
    return null;
  }
}

export async function getPageOverride(slug: string): Promise<{ title: string; content: string } | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const sb = createPublicClient();
    const { data, error } = await sb.from("ryzora_pages").select("title,content").eq("slug", slug).limit(1);
    if (error || !data || data.length === 0) return null;
    const row = data[0] as Row;
    if (!row.content) return null;
    return { title: String(row.title ?? ""), content: String(row.content ?? "") };
  } catch {
    return null;
  }
}

/** Best-seller ids from real order items (delivered/processing/shipped/confirmed). */
export async function getBestSellerIds(limit = 8): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_order_items")
      .select("product_id, qty")
      .not("product_id", "is", null)
      .limit(2000);
    if (error || !data) return [];
    const totals = new Map<string, number>();
    for (const r of data as Row[]) {
      const id = String(r.product_id);
      totals.set(id, (totals.get(id) ?? 0) + Number(r.qty ?? 0));
    }
    return [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);
  } catch {
    return [];
  }
}

export function productImage(p: Pick<Product, "images">): string | null {
  return firstImage(p.images);
}

/** Product ids that have at least one active variant (single query for cards). */
export async function getVariantProductIds(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const sb = createPublicClient();
    const { data, error } = await sb
      .from("ryzora_product_variants")
      .select("product_id")
      .eq("active", true)
      .limit(2000);
    if (error) return [];
    return [...new Set((data ?? []).map((r: Row) => String(r.product_id)))];
  } catch {
    return [];
  }
}
