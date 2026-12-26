import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { getCategories, getProducts, getPublishedPosts } from "@/lib/data/catalog";
import { STATIC_PAGES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/track`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];
  for (const p of STATIC_PAGES) {
    if (p.slug === "contact") continue;
    entries.push({ url: `${SITE_URL}/${p.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.4 });
  }

  try {
    const [categories, posts] = await Promise.all([getCategories(), getPublishedPosts(100)]);
    for (const c of categories) {
      entries.push({ url: `${SITE_URL}/category/${c.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
    }
    for (const p of posts) {
      entries.push({
        url: `${SITE_URL}/blog/${p.slug}`,
        lastModified: p.published_at ? new Date(p.published_at) : now,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (let page = 1; page <= 10; page++) {
      const res = await getProducts({ page, perPage: 60, sort: "newest" });
      if (res.items.length === 0) break;
      for (const p of res.items) {
        entries.push({
          url: `${SITE_URL}/product/${p.slug}`,
          lastModified: p.updated_at ? new Date(p.updated_at) : p.created_at ? new Date(p.created_at) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
      if (page >= res.pages) break;
    }
  } catch (error) {
    console.error("sitemap generation partial", error);
  }

  return entries;
}
