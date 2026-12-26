"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, Upload } from "lucide-react";
import type { ActionState } from "@/components/action-form";
import { FormMessage } from "@/components/action-form";
import { saveProduct } from "@/app/actions/admin/products";

type CategoryOption = { id: string; name: string };
type SubOption = { id: string; name: string; category_id: string | null };
type VariantRow = { id?: string; label: string; sku: string; price_delta: number };

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  category_id: string;
  subcategory_id: string;
  short_description: string;
  description: string;
  sale_price: number;
  purchase_price: number;
  offer_price: number | null;
  stock: number;
  min_stock: number;
  badge: string;
  warranty: string;
  meta_title: string;
  meta_description: string;
  weight_grams: number | null;
  featured: boolean;
  is_active: boolean;
  images: string[];
  variants: VariantRow[];
};

function ImageManager({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file: File) => {
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) setError(json.error || "Upload failed.");
      else onChange([...value, json.url]);
    } catch {
      setError("Upload failed. Check your connection.");
    }
    setUploading(false);
  };

  const move = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <label className={`btn btn-outline btn-sm cursor-pointer ${uploading ? "opacity-60" : ""}`}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "Uploading…" : "Upload image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </label>
        <div className="flex min-w-[220px] flex-1 gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://… image URL"
            className="field h-9 flex-1 text-[13px]"
            aria-label="Image URL"
          />
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => {
              const v = url.trim();
              if (v.startsWith("https://") || v.startsWith("http://") || v.startsWith("/")) {
                onChange([...value, v]);
                setUrl("");
                setError("");
              } else setError("Enter a full image URL starting with https://");
            }}
          >
            <ImagePlus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {value.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-xs text-muted">
          No images yet. Upload or paste an image URL. JPG, PNG, WEBP, AVIF or GIF up to 5 MB.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {value.map((src, i) => (
            <li key={`${src}-${i}`} className="group relative overflow-hidden rounded-xl border border-line bg-mist">
              <div className="relative aspect-square">
                <Image src={src} alt={`Product image ${i + 1}`} fill sizes="140px" className="object-cover" />
                {i === 0 ? (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-white">Main</span>
                ) : null}
              </div>
              <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow disabled:opacity-40" aria-label="Move left">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-700 shadow" aria-label="Remove image">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow disabled:opacity-40" aria-label="Move right">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VariantsManager({ value, onChange }: { value: VariantRow[]; onChange: (next: VariantRow[]) => void }) {
  const update = (i: number, patch: Partial<VariantRow>) => {
    onChange(value.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  };
  return (
    <div className="space-y-2.5">
      {value.map((v, i) => (
        <div key={v.id ?? `new-${i}`} className="grid grid-cols-1 gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1.4fr_1fr_0.8fr_auto]">
          <input value={v.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Option label (e.g. 128GB / Black)" className="field h-10" aria-label="Variant label" />
          <input value={v.sku} onChange={(e) => update(i, { sku: e.target.value })} placeholder="SKU (optional)" className="field h-10" aria-label="Variant SKU" />
          <input
            type="number"
            step="0.01"
            value={v.price_delta}
            onChange={(e) => update(i, { price_delta: Number(e.target.value) || 0 })}
            placeholder="Price +/-"
            className="field h-10"
            aria-label="Price difference"
          />
          <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-red-700 hover:bg-red-50" aria-label="Remove variant">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { label: "", sku: "", price_delta: 0 }])} className="btn btn-outline btn-sm">
        <Plus className="h-4 w-4" /> Add option
      </button>
      <p className="text-xs text-muted">Price difference is added to (or subtracted from) the selling price. Leave 0 for the same price.</p>
    </div>
  );
}

export function ProductForm({
  initial,
  categories,
  subcategories,
}: {
  initial: ProductFormValues;
  categories: CategoryOption[];
  subcategories: SubOption[];
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveProduct, null);
  const [images, setImages] = useState<string[]>(initial.images);
  const [variants, setVariants] = useState<VariantRow[]>(initial.variants);
  const [categoryId, setCategoryId] = useState(initial.category_id);
  const subs = subcategories.filter((s) => !categoryId || s.category_id === categoryId);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={initial.id ?? ""} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="text-sm font-semibold">Basics</h2>
            <div>
              <label className="label" htmlFor="p-name">Product name *</label>
              <input id="p-name" name="name" defaultValue={initial.name} required maxLength={160} className="field" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="p-slug">URL slug (optional)</label>
                <input id="p-slug" name="slug" defaultValue={initial.slug} maxLength={100} className="field" placeholder="auto from name" />
              </div>
              <div>
                <label className="label" htmlFor="p-brand">Brand</label>
                <input id="p-brand" name="brand" defaultValue={initial.brand} maxLength={80} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="p-sku">SKU</label>
                <input id="p-sku" name="sku" defaultValue={initial.sku} maxLength={60} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="p-badge">Badge (optional)</label>
                <input id="p-badge" name="badge" defaultValue={initial.badge} maxLength={40} className="field" placeholder="New, Hot, Limited" />
              </div>
              <div>
                <label className="label" htmlFor="p-cat">Category</label>
                <select id="p-cat" name="category_id" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="field">
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="p-sub">Subcategory</label>
                <select id="p-sub" name="subcategory_id" defaultValue={initial.subcategory_id} className="field" disabled={subs.length === 0}>
                  <option value="">{subs.length ? "No subcategory" : "Add subcategories in Categories"}</option>
                  {subs.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="p-short">Short description</label>
              <textarea id="p-short" name="short_description" defaultValue={initial.short_description} rows={2} maxLength={300} className="field" placeholder="One or two lines shown under the product name." />
            </div>
            <div>
              <label className="label" htmlFor="p-desc">Full description</label>
              <textarea id="p-desc" name="description" defaultValue={initial.description} rows={8} maxLength={8000} className="field" placeholder="Product details, features, box contents." />
            </div>
          </section>

          <section className="card space-y-3 p-5">
            <div>
              <h2 className="text-sm font-semibold">Images</h2>
              <p className="mt-0.5 text-xs text-muted">The first image is the main product photo.</p>
            </div>
            <ImageManager value={images} onChange={setImages} />
          </section>

          <section className="card space-y-3 p-5">
            <div>
              <h2 className="text-sm font-semibold">Variants / options</h2>
              <p className="mt-0.5 text-xs text-muted">For example storage size or colour. Stock is tracked on the product.</p>
            </div>
            <VariantsManager value={variants} onChange={setVariants} />
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="text-sm font-semibold">SEO</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="p-mt">Meta title</label>
                <input id="p-mt" name="meta_title" defaultValue={initial.meta_title} maxLength={160} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="p-md">Meta description</label>
                <input id="p-md" name="meta_description" defaultValue={initial.meta_description} maxLength={300} className="field" />
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="text-sm font-semibold">Pricing</h2>
            <div>
              <label className="label" htmlFor="p-sale">Regular selling price (৳) *</label>
              <input id="p-sale" name="sale_price" type="number" step="0.01" min="0" defaultValue={initial.sale_price || ""} required className="field" />
            </div>
            <div>
              <label className="label" htmlFor="p-offer">Offer price (৳)</label>
              <input id="p-offer" name="offer_price" type="number" step="0.01" min="0" defaultValue={initial.offer_price ?? ""} className="field" placeholder="Leave empty for no offer" />
              <p className="mt-1 text-xs text-muted">Must be lower than the regular price.</p>
            </div>
            <div>
              <label className="label" htmlFor="p-buy">Purchase price (৳)</label>
              <input id="p-buy" name="purchase_price" type="number" step="0.01" min="0" defaultValue={initial.purchase_price || ""} className="field" />
              <p className="mt-1 text-xs text-muted">Internal cost. Never shown to customers.</p>
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="text-sm font-semibold">Stock</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="p-stock">Stock quantity *</label>
                <input id="p-stock" name="stock" type="number" min="0" step="1" defaultValue={initial.stock} required className="field" />
              </div>
              <div>
                <label className="label" htmlFor="p-min">Low stock alert</label>
                <input id="p-min" name="min_stock" type="number" min="0" step="1" defaultValue={initial.min_stock} className="field" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="p-warranty">Warranty</label>
              <input id="p-warranty" name="warranty" defaultValue={initial.warranty} maxLength={80} className="field" placeholder="e.g. 6 months" />
            </div>
            <div>
              <label className="label" htmlFor="p-weight">Weight (grams)</label>
              <input id="p-weight" name="weight_grams" type="number" min="0" defaultValue={initial.weight_grams ?? ""} className="field" />
            </div>
          </section>

          <section className="card space-y-3 p-5">
            <h2 className="text-sm font-semibold">Visibility</h2>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" name="is_active" value="1" defaultChecked={initial.is_active} className="h-4 w-4 accent-black" />
              Active (visible in the store)
            </label>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" name="featured" value="1" defaultChecked={initial.featured} className="h-4 w-4 accent-black" />
              Featured product
            </label>
          </section>

          <div className="space-y-3">
            <FormMessage state={state} />
            <button type="submit" className="btn btn-dark w-full" disabled={pending}>
              {pending ? "Saving…" : initial.id ? "Save changes" : "Create product"}
            </button>
            <Link href="/admin/products" className="btn btn-outline w-full">Cancel</Link>
          </div>
        </aside>
      </div>
    </form>
  );
}
