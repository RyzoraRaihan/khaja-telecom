import Link from "next/link";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { getAllBrands, getCategories, getProducts, getSubcategories, getVariantProductIds } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/format";
import { ProductCard } from "./product-card";

export type CatalogParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "");

function buildUrl(basePath: string, params: Record<string, string>, overrides: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  const merged = { ...params, ...overrides };
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== "" && v !== null) sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export async function CatalogListing({
  basePath,
  params,
  lockedCategory,
}: {
  basePath: string;
  params: CatalogParams;
  lockedCategory?: { id: string; slug: string; name: string };
}) {
  const q = first(params.q);
  const categorySlug = lockedCategory?.slug ?? first(params.category);
  const subcategorySlug = first(params.subcategory);
  const brand = first(params.brand);
  const minPrice = first(params.minPrice) ? Number(first(params.minPrice)) : undefined;
  const maxPrice = first(params.maxPrice) ? Number(first(params.maxPrice)) : undefined;
  const inStock = first(params.inStock) === "1";
  const onSale = first(params.onSale) === "1";
  const sortParam = first(params.sort);
  const sort = (["newest", "price_asc", "price_desc", "name"] as const).includes(sortParam as never)
    ? (sortParam as "newest" | "price_asc" | "price_desc" | "name")
    : "newest";
  const page = Math.max(1, Number(first(params.page)) || 1);

  const [result, categories, brands, variantIds] = await Promise.all([
    getProducts({
      q,
      category: categorySlug || undefined,
      subcategory: subcategorySlug || undefined,
      brand: brand || undefined,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      inStock,
      onSale,
      sort,
      page,
      perPage: 12,
    }),
    getCategories(),
    getAllBrands(),
    getVariantProductIds(),
  ]);
  const subs = lockedCategory ? await getSubcategories(lockedCategory.id) : [];
  const variantSet = new Set(variantIds);

  const clean: Record<string, string> = {};
  for (const key of ["q", "category", "subcategory", "brand", "minPrice", "maxPrice", "inStock", "onSale", "sort"]) {
    const v = first(params[key]);
    if (v) clean[key] = v;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      <aside className="h-fit space-y-6 lg:sticky lg:top-24">
        <form action={basePath} className="card space-y-4 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </p>
          <div>
            <label className="label" htmlFor="f-q">Search</label>
            <input id="f-q" name="q" defaultValue={q} className="field h-10" placeholder="Product or brand" />
          </div>
          {!lockedCategory ? (
            <div>
              <label className="label" htmlFor="f-cat">Category</label>
              <select id="f-cat" name="category" defaultValue={categorySlug} className="field h-10">
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="label" htmlFor="f-brand">Brand</label>
            <select id="f-brand" name="brand" defaultValue={brand} className="field h-10">
              <option value="">All brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="label">Price range (৳)</p>
            <div className="flex items-center gap-2">
              <input name="minPrice" type="number" min={0} defaultValue={minPrice} className="field h-10" placeholder="Min" aria-label="Minimum price" />
              <span className="text-muted">–</span>
              <input name="maxPrice" type="number" min={0} defaultValue={maxPrice} className="field h-10" placeholder="Max" aria-label="Maximum price" />
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="inStock" value="1" defaultChecked={inStock} className="h-4 w-4 accent-black" /> In stock only
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="onSale" value="1" defaultChecked={onSale} className="h-4 w-4 accent-black" /> On sale
            </label>
          </div>
          <div>
            <label className="label" htmlFor="f-sort">Sort by</label>
            <select id="f-sort" name="sort" defaultValue={sort} className="field h-10">
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
          {subcategorySlug ? <input type="hidden" name="subcategory" value={subcategorySlug} /> : null}
          <div className="flex gap-2">
            <button type="submit" className="btn btn-dark btn-sm flex-1">Apply</button>
            <Link href={basePath} className="btn btn-outline btn-sm">Clear</Link>
          </div>
        </form>

        {!lockedCategory ? (
          <div className="card p-5">
            <p className="eyebrow mb-3">Categories</p>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link href="/products" className={`block rounded-lg px-2 py-1.5 hover:bg-mist ${!categorySlug ? "bg-mist font-medium" : ""}`}>
                  All products
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/category/${c.slug}`}
                    className={`block rounded-lg px-2 py-1.5 hover:bg-mist ${categorySlug === c.slug ? "bg-mist font-medium" : ""}`}
                  >
                    {c.icon ? <span className="mr-1.5">{c.icon}</span> : null}
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>

      <div>
        {subs.length > 0 ? (
          <div className="mb-5 flex flex-wrap gap-2">
            <Link
              href={buildUrl(basePath, clean, { subcategory: undefined, page: undefined })}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] ${!subcategorySlug ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
            >
              All
            </Link>
            {subs.map((s) => (
              <Link
                key={s.id}
                href={buildUrl(basePath, clean, { subcategory: s.slug, page: undefined })}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] ${subcategorySlug === s.slug ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
              >
                {s.name}
              </Link>
            ))}
          </div>
        ) : null}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">
            {result.total} product{result.total === 1 ? "" : "s"}
            {q ? ` for “${q}”` : ""}
            {result.total > 0 ? ` · Page ${result.page} of ${Math.max(1, Math.ceil(result.total / result.perPage))}` : ""}
          </p>
          {(q || brand || minPrice || maxPrice || inStock || onSale || subcategorySlug) && (
            <p className="text-sm text-muted">
              Active filters ·{" "}
              <Link href={basePath} className="link-quiet">Clear all</Link>
            </p>
          )}
        </div>

        {result.items.length === 0 ? (
          <div className="card px-6 py-14 text-center">
            <h2 className="text-lg font-semibold">No products found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Try a different search word, clear a filter, or browse all categories.
            </p>
            {(minPrice || maxPrice) && (
              <p className="mt-1 text-xs text-muted">
                Current price filter: {minPrice ? formatMoney(minPrice) : "any"} – {maxPrice ? formatMoney(maxPrice) : "any"}
              </p>
            )}
            <Link href="/products" className="btn btn-dark mt-6">View all products</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {result.items.map((p, i) => (
              <ProductCard key={p.id} product={p} hasVariants={variantSet.has(p.id)} priority={i < 4} />
            ))}
          </div>
        )}

        {result.total > result.perPage ? (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
            {page > 1 ? (
              <Link href={buildUrl(basePath, clean, { page: page - 1 })} className="btn btn-outline btn-sm">
                <ChevronLeft className="h-4 w-4" /> Previous
              </Link>
            ) : null}
            {Array.from({ length: Math.ceil(result.total / result.perPage) }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === page || n === page - 1 || n === page + 1 || n === Math.ceil(result.total / result.perPage))
              .map((n, idx, arr) => (
                <span key={n} className="flex items-center gap-2">
                  {idx > 0 && n - arr[idx - 1] > 1 ? <span className="text-muted">…</span> : null}
                  <Link
                    href={buildUrl(basePath, clean, { page: n })}
                    aria-current={n === page ? "page" : undefined}
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm ${
                      n === page ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"
                    }`}
                  >
                    {n}
                  </Link>
                </span>
              ))}
            {page < Math.ceil(result.total / result.perPage) ? (
              <Link href={buildUrl(basePath, clean, { page: page + 1 })} className="btn btn-outline btn-sm">
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
