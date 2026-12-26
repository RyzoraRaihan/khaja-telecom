"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/audit";
import { bannerSchema, couponSchema, firstError, pageSchema, postSchema } from "@/lib/validators";
import { slugify } from "@/lib/format";
import type { ActionState } from "@/components/action-form";

const isRedirect = (e: unknown) => Boolean((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT"));

/* ───────────── Coupons ───────────── */

export async function saveCoupon(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("coupons");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = couponSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    code: formData.get("code"),
    description: String(formData.get("description") ?? ""),
    type: formData.get("type"),
    value: formData.get("value"),
    min_order: formData.get("min_order") ?? 0,
    max_discount: String(formData.get("max_discount") ?? ""),
    starts_at: String(formData.get("starts_at") ?? ""),
    expires_at: String(formData.get("expires_at") ?? ""),
    usage_limit: String(formData.get("usage_limit") ?? ""),
    active: formData.get("active") === "1",
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const d = parsed.data;
  if (d.type === "percent" && d.value > 100) return { ok: false, message: "Percentage discount cannot be more than 100." };
  const toIso = (v: string) => {
    if (!v) return null;
    const date = new Date(v);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  };
  if (d.starts_at && !toIso(d.starts_at)) return { ok: false, message: "Start date is not valid." };
  if (d.expires_at && !toIso(d.expires_at)) return { ok: false, message: "Expiry date is not valid." };

  const db = createAdminClient();
  const payload = {
    code: d.code,
    description: d.description || null,
    type: d.type,
    value: d.value,
    min_order: d.min_order ?? 0,
    max_discount: d.max_discount ?? null,
    starts_at: toIso(d.starts_at),
    expires_at: toIso(d.expires_at),
    usage_limit: d.usage_limit ?? null,
    active: d.active ?? true,
  };
  try {
    const { error } = d.id
      ? await db.from("ryzora_coupons").update(payload).eq("id", d.id)
      : await db.from("ryzora_coupons").insert(payload);
    if (error) {
      if (error.code === "23505") return { ok: false, message: "A coupon with this code already exists." };
      return { ok: false, message: `Could not save the coupon: ${error.message}` };
    }
    await logActivity(ctx, d.id ? "coupon.update" : "coupon.create", "ryzora_coupons", d.id || null, { code: d.code });
    revalidatePath("/admin/coupons");
    redirect("/admin/coupons?notice=saved");
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { ok: false, message: "Could not save the coupon." };
  }
}

export async function deleteCoupon(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("coupons");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/coupons?error=Missing+coupon+id");
  const db = createAdminClient();
  const { error } = await db.from("ryzora_coupons").delete().eq("id", id);
  await logActivity(ctx, "coupon.delete", "ryzora_coupons", id, { error: error?.message ?? null });
  revalidatePath("/admin/coupons");
  redirect(error ? `/admin/coupons?error=${encodeURIComponent(error.message)}` : "/admin/coupons?notice=deleted");
}

/* ───────────── Banners ───────────── */

export async function saveBanner(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("content");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = bannerSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    placement: formData.get("placement"),
    title: String(formData.get("title") ?? ""),
    subtitle: String(formData.get("subtitle") ?? ""),
    eyebrow: String(formData.get("eyebrow") ?? ""),
    image_url: String(formData.get("image_url") ?? ""),
    link_url: String(formData.get("link_url") ?? ""),
    cta_label: String(formData.get("cta_label") ?? ""),
    sort_order: formData.get("sort_order") ?? 0,
    active: formData.get("active") === "1",
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const d = parsed.data;
  const payload = {
    placement: d.placement,
    title: d.title || null,
    subtitle: d.subtitle || null,
    eyebrow: d.eyebrow || null,
    image_url: d.image_url || null,
    link_url: d.link_url || null,
    cta_label: d.cta_label || null,
    sort_order: d.sort_order ?? 0,
    active: d.active ?? true,
  };
  const db = createAdminClient();
  try {
    const { error } = d.id ? await db.from("ryzora_banners").update(payload).eq("id", d.id) : await db.from("ryzora_banners").insert(payload);
    if (error) return { ok: false, message: `Could not save the banner: ${error.message}` };
    await logActivity(ctx, d.id ? "banner.update" : "banner.create", "ryzora_banners", d.id || null, { placement: d.placement });
    revalidatePath("/admin/content");
    revalidatePath("/");
    redirect("/admin/content?tab=banners&notice=saved");
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { ok: false, message: "Could not save the banner." };
  }
}

export async function deleteBanner(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("content");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/content?tab=banners&error=Missing+banner+id");
  const db = createAdminClient();
  await db.from("ryzora_banners").delete().eq("id", id);
  await logActivity(ctx, "banner.delete", "ryzora_banners", id);
  revalidatePath("/admin/content");
  revalidatePath("/");
  redirect("/admin/content?tab=banners&notice=deleted");
}

/* ───────────── Blog posts ───────────── */

export async function savePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("content");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = postSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    title: formData.get("title"),
    slug: String(formData.get("slug") ?? ""),
    excerpt: String(formData.get("excerpt") ?? ""),
    cover_url: String(formData.get("cover_url") ?? ""),
    content: String(formData.get("content") ?? ""),
    author: String(formData.get("author") ?? ""),
    published: formData.get("published") === "1",
    meta_title: String(formData.get("meta_title") ?? ""),
    meta_description: String(formData.get("meta_description") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const d = parsed.data;
  const db = createAdminClient();
  try {
    const baseSlug = slugify(d.slug || d.title) || `post-${Date.now()}`;
    let slug = baseSlug;
    for (let i = 2; i <= 50; i++) {
      const { data: taken } = await db.from("ryzora_posts").select("id").eq("slug", slug).neq("id", d.id || "00000000-0000-0000-0000-000000000000").limit(1);
      if (!taken || taken.length === 0) break;
      slug = `${baseSlug}-${i}`;
    }
    let publishedAt: string | null = null;
    if (d.published) {
      if (d.id) {
        const { data: existing } = await db.from("ryzora_posts").select("published_at").eq("id", d.id).limit(1);
        publishedAt = (existing?.[0]?.published_at as string | null) ?? new Date().toISOString();
      } else {
        publishedAt = new Date().toISOString();
      }
    }
    const payload = {
      title: d.title,
      slug,
      excerpt: d.excerpt || null,
      cover_url: d.cover_url || null,
      content: d.content || null,
      author: d.author || "RYZORA",
      published: Boolean(d.published),
      published_at: publishedAt,
      meta_title: d.meta_title || null,
      meta_description: d.meta_description || null,
      updated_at: new Date().toISOString(),
    };
    const { error } = d.id ? await db.from("ryzora_posts").update(payload).eq("id", d.id) : await db.from("ryzora_posts").insert(payload);
    if (error) return { ok: false, message: `Could not save the post: ${error.message}` };
    await logActivity(ctx, d.id ? "post.update" : "post.create", "ryzora_posts", d.id || null, { title: d.title, published: Boolean(d.published) });
    revalidatePath("/admin/content/posts");
    revalidatePath("/blog");
    redirect("/admin/content/posts?notice=saved");
  } catch (error) {
    if (isRedirect(error)) throw error;
    return { ok: false, message: "Could not save the post." };
  }
}

export async function deletePost(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("content");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/content/posts?error=Missing+post+id");
  const db = createAdminClient();
  await db.from("ryzora_posts").delete().eq("id", id);
  await logActivity(ctx, "post.delete", "ryzora_posts", id);
  revalidatePath("/admin/content/posts");
  revalidatePath("/blog");
  redirect("/admin/content/posts?notice=deleted");
}

/* ───────────── Static pages ───────────── */

export async function savePage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("content");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = pageSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    content: String(formData.get("content") ?? ""),
    meta_title: String(formData.get("meta_title") ?? ""),
    meta_description: String(formData.get("meta_description") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const d = parsed.data;
  const db = createAdminClient();
  try {
    const { error } = await db
      .from("ryzora_pages")
      .upsert(
        {
          slug: d.slug,
          title: d.title,
          content: d.content || null,
          meta_title: d.meta_title || null,
          meta_description: d.meta_description || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" },
      );
    if (error) return { ok: false, message: `Could not save the page: ${error.message}` };
    await logActivity(ctx, "page.update", "ryzora_pages", d.slug, { title: d.title });
    revalidatePath("/admin/content");
    revalidatePath(`/${d.slug}`);
    return { ok: true, message: "Page saved. The storefront now uses this content." };
  } catch {
    return { ok: false, message: "Could not save the page." };
  }
}

/* ───────────── Reviews and messages ───────────── */

export async function moderateReview(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("content");
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!id) redirect("/admin/content?tab=reviews&error=Missing+review+id");
  const db = createAdminClient();
  if (decision === "approve") await db.from("ryzora_reviews").update({ status: "approved" }).eq("id", id);
  else if (decision === "reject") await db.from("ryzora_reviews").update({ status: "rejected" }).eq("id", id);
  else if (decision === "delete") await db.from("ryzora_reviews").delete().eq("id", id);
  await logActivity(ctx, `review.${decision}`, "ryzora_reviews", id);
  revalidatePath("/admin/content");
  redirect(`/admin/content?tab=reviews&notice=review_${decision}`);
}

export async function toggleMessageHandled(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("content");
  const id = String(formData.get("id") ?? "");
  const handled = String(formData.get("handled") ?? "") === "1";
  if (!id) redirect("/admin/content?tab=messages&error=Missing+message+id");
  const db = createAdminClient();
  await db.from("ryzora_contact_messages").update({ handled }).eq("id", id);
  await logActivity(ctx, "message.handled", "ryzora_contact_messages", id, { handled });
  redirect("/admin/content?tab=messages&notice=message_updated");
}
