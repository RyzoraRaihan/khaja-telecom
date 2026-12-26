import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getCouponById } from "@/lib/data/admin";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { saveCoupon } from "@/app/actions/admin/marketing";

export const dynamic = "force-dynamic";

function toLocalInput(value: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("coupons");
  const { id } = await params;
  if (!dbReady()) notFound();
  const coupon = await getCouponById(id);
  if (!coupon) notFound();

  return (
    <>
      <PageHeader title={`Edit coupon ${coupon.code}`} description={`Used ${coupon.used_count} time${coupon.used_count === 1 ? "" : "s"}.`}>
        <Link href="/admin/coupons" className="btn btn-outline btn-sm">All coupons</Link>
      </PageHeader>
      <div className="max-w-2xl">
        <Panel title="Coupon settings">
          <div className="p-5">
            <ActionForm action={saveCoupon} buttonLabel="Save changes" pendingText="Saving…" className="space-y-3">
              <input type="hidden" name="id" value={coupon.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Code *</label>
                  <input name="code" defaultValue={coupon.code} required minLength={3} maxLength={30} className="field h-10 uppercase" />
                </div>
                <div>
                  <label className="label">Type *</label>
                  <select name="type" defaultValue={coupon.type} className="field h-10">
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed amount (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="label">Value *</label>
                  <input name="value" type="number" step="0.01" min="0.01" defaultValue={coupon.value} required className="field h-10" />
                </div>
                <div>
                  <label className="label">Minimum order (৳)</label>
                  <input name="min_order" type="number" step="0.01" min="0" defaultValue={coupon.min_order} className="field h-10" />
                </div>
                <div>
                  <label className="label">Max discount (৳, percent only)</label>
                  <input name="max_discount" type="number" step="0.01" min="0" defaultValue={coupon.max_discount ?? ""} className="field h-10" />
                </div>
                <div>
                  <label className="label">Usage limit (total)</label>
                  <input name="usage_limit" type="number" min="1" step="1" defaultValue={coupon.usage_limit ?? ""} className="field h-10" />
                </div>
                <div>
                  <label className="label">Starts at</label>
                  <input name="starts_at" type="datetime-local" defaultValue={toLocalInput(coupon.starts_at)} className="field h-10" />
                </div>
                <div>
                  <label className="label">Expires at</label>
                  <input name="expires_at" type="datetime-local" defaultValue={toLocalInput(coupon.expires_at)} className="field h-10" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Description (internal)</label>
                  <input name="description" defaultValue={coupon.description ?? ""} maxLength={200} className="field h-10" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="active" value="1" defaultChecked={coupon.active} className="h-4 w-4 accent-black" /> Active
              </label>
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
