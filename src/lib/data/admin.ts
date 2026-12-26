import "server-only";
import { cache } from "react";
import { createAdminClient, hasServiceRole, isSupabaseConfigured } from "../supabase/server";
import type { AdminMember, Coupon, Order, OrderItem, Post } from "../types";
import { mapPost } from "./catalog";
import type { Product } from "../types";
import { mapProduct } from "./catalog";

type Row = Record<string, unknown>;
export type ActionResult = { ok: boolean; message: string };

export function dbReady(): boolean {
  return isSupabaseConfigured() && hasServiceRole();
}

export function fail(message: string): ActionResult {
  return { ok: false, message };
}

/* ───────────── Dashboard ───────────── */

export type DashboardData = {
  revenue: number;
  todaySales: number;
  todayOrders: number;
  orders: Record<string, number>;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  lowStock: Product[];
  recentOrders: Order[];
  bestSellers: { name: string; qty: number; total: number }[];
  series: { date: string; label: string; revenue: number; orders: number }[];
  unverifiedPayments: number;
};

export async function getDashboardData(): Promise<DashboardData> {
  const empty: DashboardData = {
    revenue: 0,
    todaySales: 0,
    todayOrders: 0,
    orders: {},
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStock: [],
    recentOrders: [],
    bestSellers: [],
    series: [],
    unverifiedPayments: 0,
  };
  if (!dbReady()) return empty;
  try {
    const db = createAdminClient();
    const [ordersRes, productsRes, customersRes, itemsRes, lowRes, paymentsRes] = await Promise.all([
      db.from("ryzora_orders").select("id,status,total,created_at,payment_status").order("created_at", { ascending: false }).limit(5000),
      db.from("ryzora_products").select("id,name,stock,min_stock,category_id,is_active").limit(3000),
      db.from("ryzora_profiles").select("id", { count: "exact", head: true }),
      db.from("ryzora_order_items").select("product_name:name,qty,total").limit(3000),
      db.from("ryzora_products").select("*").order("stock", { ascending: true }).limit(8),
      db.from("ryzora_payments").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ]);

    const orders = (ordersRes.data ?? []) as Row[];
    const counts: Record<string, number> = {};
    let revenue = 0;
    let todaySales = 0;
    let todayOrders = 0;
    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    const seriesMap = new Map<string, { revenue: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      seriesMap.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
    }

    for (const o of orders) {
      const status = String(o.status ?? "pending");
      counts[status] = (counts[status] ?? 0) + 1;
      const total = Number(o.total ?? 0);
      const created = String(o.created_at ?? "");
      const dayKey = created.slice(0, 10);
      const valid = status !== "cancelled" && status !== "refunded";
      if (valid) revenue += total;
      if (dayKey === todayKey) {
        todayOrders += 1;
        if (valid) todaySales += total;
      }
      const bucket = seriesMap.get(dayKey);
      if (bucket) {
        if (valid) bucket.revenue += total;
        bucket.orders += 1;
      }
    }

    const products = (productsRes.data ?? []) as Row[];
    const lowStock = (lowRes.data ?? []).map((r) => mapProduct(r as Row)).filter((p) => p.stock <= (p.min_stock || 5));

    const itemTotals = new Map<string, { qty: number; total: number }>();
    for (const it of (itemsRes.data ?? []) as Row[]) {
      const name = String(it.product_name ?? "Item");
      const cur = itemTotals.get(name) ?? { qty: 0, total: 0 };
      cur.qty += Number(it.qty ?? 0);
      cur.total += Number(it.total ?? 0);
      itemTotals.set(name, cur);
    }
    const bestSellers = [...itemTotals.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    const series = [...seriesMap.entries()].map(([date, v]) => ({
      date,
      label: new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      revenue: v.revenue,
      orders: v.orders,
    }));

    const recentIds = orders.slice(0, 6).map((o) => String(o.id));
    let recentOrders: Order[] = [];
    if (recentIds.length) {
      const { data } = await db.from("ryzora_orders").select("*").in("id", recentIds).order("created_at", { ascending: false });
      recentOrders = (data ?? []) as Order[];
    }

    return {
      revenue,
      todaySales,
      todayOrders,
      orders: counts,
      totalOrders: orders.length,
      totalCustomers: customersRes.count ?? 0,
      totalProducts: products.length,
      lowStock,
      recentOrders,
      bestSellers,
      series,
      unverifiedPayments: paymentsRes.count ?? 0,
    };
  } catch (error) {
    console.error("getDashboardData failed", error);
    return empty;
  }
}

/* ───────────── Orders ───────────── */

export type OrderListParams = {
  q?: string;
  status?: string;
  page?: number;
  perPage?: number;
};

export async function getOrders(params: OrderListParams = {}): Promise<{ items: Order[]; total: number; page: number; pages: number }> {
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(100, Math.max(5, params.perPage ?? 20));
  if (!dbReady()) return { items: [], total: 0, page, pages: 0 };
  try {
    const db = createAdminClient();
    let q = db.from("ryzora_orders").select("*", { count: "exact" });
    if (params.status && params.status !== "all") q = q.eq("status", params.status);
    const term = (params.q ?? "").replace(/[%,()*]/g, " ").trim().slice(0, 60);
    if (term) q = q.or(`order_no.ilike.%${term}%,customer_name.ilike.%${term}%,customer_phone.ilike.%${term}%`);
    q = q.order("created_at", { ascending: false }).range((page - 1) * perPage, page * perPage - 1);
    const { data, count, error } = await q;
    if (error) return { items: [], total: 0, page, pages: 0 };
    const total = count ?? 0;
    return { items: (data ?? []) as Order[], total, page, pages: Math.max(0, Math.ceil(total / perPage)) };
  } catch (error) {
    console.error("getOrders failed", error);
    return { items: [], total: 0, page, pages: 0 };
  }
}

export async function getOrderById(id: string): Promise<Order | null> {
  if (!dbReady()) return null;
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("ryzora_orders").select("*").eq("id", id).limit(1);
    if (error || !data || data.length === 0) return null;
    const order = data[0] as Order;
    const [items, history, payments] = await Promise.all([
      db.from("ryzora_order_items").select("*").eq("order_id", id).order("name"),
      db.from("ryzora_order_status_history").select("*").eq("order_id", id).order("created_at", { ascending: true }),
      db.from("ryzora_payments").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    ]);
    order.items = (items.data ?? []) as OrderItem[];
    order.history = (history.data ?? []) as Order["history"];
    (order as Order & { payments?: Row[] }).payments = payments.data ?? [];
    return order;
  } catch (error) {
    console.error("getOrderById failed", error);
    return null;
  }
}

export async function getOrderByNo(orderNo: string): Promise<Order | null> {
  if (!dbReady()) return null;
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_orders").select("id").eq("order_no", orderNo.trim()).limit(1);
    if (!data || data.length === 0) return null;
    return getOrderById(String(data[0].id));
  } catch {
    return null;
  }
}

/* ───────────── Customers ───────────── */

export type AdminCustomer = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
};

export async function getCustomers(q = ""): Promise<AdminCustomer[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    let query = db.from("ryzora_profiles").select("id,full_name,email,phone,created_at").order("created_at", { ascending: false }).limit(300);
    const term = q.replace(/[%,()*]/g, " ").trim();
    if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    const { data } = await query;
    const profiles = (data ?? []) as Row[];
    const { data: orders } = await db.from("ryzora_orders").select("user_id,customer_phone,total,status").limit(5000);
    const stats = new Map<string, { count: number; total: number }>();
    for (const o of (orders ?? []) as Row[]) {
      const key = (o.user_id as string | null) || `phone:${o.customer_phone}`;
      const cur = stats.get(key) ?? { count: 0, total: 0 };
      cur.count += 1;
      if (o.status !== "cancelled" && o.status !== "refunded") cur.total += Number(o.total ?? 0);
      stats.set(key, cur);
    }
    return profiles.map((p) => {
      const st = stats.get(String(p.id)) ?? { count: 0, total: 0 };
      return {
        id: String(p.id),
        full_name: (p.full_name as string | null) ?? null,
        email: (p.email as string | null) ?? null,
        phone: (p.phone as string | null) ?? null,
        created_at: String(p.created_at ?? ""),
        order_count: st.count,
        total_spent: st.total,
      };
    });
  } catch (error) {
    console.error("getCustomers failed", error);
    return [];
  }
}

export async function getCustomerDetail(id: string): Promise<{ profile: AdminCustomer | null; orders: Order[] }> {
  if (!dbReady()) return { profile: null, orders: [] };
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_profiles").select("id,full_name,email,phone,created_at").eq("id", id).limit(1);
    if (!data || data.length === 0) return { profile: null, orders: [] };
    const p = data[0] as Row;
    const { data: orders } = await db
      .from("ryzora_orders")
      .select("*")
      .or(`user_id.eq.${id}${p.phone ? `,customer_phone.eq.${String(p.phone).replace(/[^0-9+]/g, "")}` : ""}`)
      .order("created_at", { ascending: false });
    const list = (orders ?? []) as Order[];
    return {
      profile: {
        id: String(p.id),
        full_name: (p.full_name as string | null) ?? null,
        email: (p.email as string | null) ?? null,
        phone: (p.phone as string | null) ?? null,
        created_at: String(p.created_at ?? ""),
        order_count: list.length,
        total_spent: list.filter((o) => o.status !== "cancelled" && o.status !== "refunded").reduce((s, o) => s + Number(o.total ?? 0), 0),
      },
      orders: list,
    };
  } catch {
    return { profile: null, orders: [] };
  }
}

/* ───────────── Inventory ───────────── */

export async function getInventory(): Promise<{ products: Product[]; logs: Row[] }> {
  if (!dbReady()) return { products: [], logs: [] };
  try {
    const db = createAdminClient();
    const [{ data: products }, { data: logs }] = await Promise.all([
      db.from("ryzora_products").select("*").order("stock", { ascending: true }).limit(2000),
      db.from("ryzora_stock_logs").select("*").order("created_at", { ascending: false }).limit(60),
    ]);
    return { products: (products ?? []).map((r) => mapProduct(r as Row)), logs: (logs ?? []) as Row[] };
  } catch {
    return { products: [], logs: [] };
  }
}

/* ───────────── Coupons, banners, posts, pages, payments, staff, logs ───────────── */

export async function getCoupons(): Promise<Coupon[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_coupons").select("*").order("created_at", { ascending: false });
    return (data ?? []) as Coupon[];
  } catch {
    return [];
  }
}

export async function getCouponById(id: string): Promise<Coupon | null> {
  if (!dbReady()) return null;
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_coupons").select("*").eq("id", id).limit(1);
    return (data?.[0] as Coupon | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function getPayments(): Promise<Row[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_payments").select("*").order("created_at", { ascending: false }).limit(300);
    const list = (data ?? []) as Row[];
    const ids = [...new Set(list.map((p) => String(p.order_id)))];
    const orderMap = new Map<string, { order_no: string; customer_name: string; payment_status: string; total: number }>();
    if (ids.length) {
      const { data: orders } = await db.from("ryzora_orders").select("id,order_no,customer_name,payment_status,total").in("id", ids);
      for (const o of (orders ?? []) as Row[]) {
        orderMap.set(String(o.id), {
          order_no: String(o.order_no),
          customer_name: String(o.customer_name),
          payment_status: String(o.payment_status),
          total: Number(o.total ?? 0),
        });
      }
    }
    return list.map((p) => ({ ...p, order: orderMap.get(String(p.order_id)) ?? null }));
  } catch {
    return [];
  }
}

export async function getRefunds(): Promise<Row[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_refunds").select("*").order("created_at", { ascending: false }).limit(100);
    return (data ?? []) as Row[];
  } catch {
    return [];
  }
}

export async function getAllPosts(): Promise<Post[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_posts").select("*").order("created_at", { ascending: false });
    return (data ?? []).map((r) => mapPost(r as Row));
  } catch {
    return [];
  }
}

export async function getPostById(id: string): Promise<Post | null> {
  if (!dbReady()) return null;
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_posts").select("*").eq("id", id).limit(1);
    return data && data[0] ? mapPost(data[0] as Row) : null;
  } catch {
    return null;
  }
}

export async function getPagesAdmin(): Promise<{ slug: string; title: string; content: string | null; updated_at: string | null }[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_pages").select("slug,title,content,updated_at").order("slug");
    return (data ?? []) as { slug: string; title: string; content: string | null; updated_at: string | null }[];
  } catch {
    return [];
  }
}

export async function getAdminStaff(): Promise<AdminMember[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_admin_members").select("*").order("created_at", { ascending: false });
    return (data ?? []) as AdminMember[];
  } catch {
    return [];
  }
}

export async function getActivityLogs(limit = 100): Promise<Row[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_activity_logs").select("*").order("created_at", { ascending: false }).limit(limit);
    return (data ?? []) as Row[];
  } catch {
    return [];
  }
}

export async function getContactMessages(): Promise<Row[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_contact_messages").select("*").order("created_at", { ascending: false }).limit(100);
    return (data ?? []) as Row[];
  } catch {
    return [];
  }
}

export const getCachedCategoriesAdmin = cache(async () => {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_categories").select("*").order("sort_order").order("name");
    return (data ?? []) as Row[];
  } catch {
    return [];
  }
});
