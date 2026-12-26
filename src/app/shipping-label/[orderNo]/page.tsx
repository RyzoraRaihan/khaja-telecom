import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getOrderByNo } from "@/lib/data/admin";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/format";
import { BRAND, PAYMENT_LABEL } from "@/lib/constants";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Shipping label", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ShippingLabelPage({ params }: { params: Promise<{ orderNo: string }> }) {
  await requireAdmin("orders");
  const { orderNo } = await params;
  if (!dbReady()) notFound();
  const [order, settings] = await Promise.all([getOrderByNo(decodeURIComponent(orderNo)), getSettings()]);
  if (!order) notFound();

  const storeName = String(settings.store_name || BRAND.name);
  const phone = String(settings.store_phone || BRAND.phone);
  const address = String(settings.store_address || BRAND.address);
  const cod = order.payment_method === "cod" && order.payment_status !== "paid";
  const pieces = (order.items ?? []).reduce((s, i) => s + i.qty, 0);

  return (
    <div className="min-h-screen bg-neutral-100 py-4 print:bg-white print:py-0">
      <style>{`
        @page { size: 100mm 150mm; margin: 4mm; }
        @media print {
          .label-sheet { box-shadow: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; border: none !important; }
          .no-print { display: none !important; }
          body { background: #fff !important; }
        }
      `}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[100mm] items-center justify-between gap-3">
        <Link href={`/admin/orders/${order.id}`} className="btn btn-outline btn-sm h-10">← Back</Link>
        <PrintButton label="Print label" />
      </div>

      <article className="label-sheet mx-auto w-full max-w-[100mm] border border-neutral-400 bg-white p-4 text-[12px] text-neutral-900">
        <div className="flex items-center justify-between border-b-2 border-neutral-900 pb-2">
          <p className="text-sm font-bold tracking-wider">{storeName}</p>
          <p className="text-[10px] uppercase tracking-widest text-neutral-500">Shipping label</p>
        </div>

        <div className="border-b border-neutral-300 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-widest text-neutral-500">From</p>
          <p className="font-semibold">{storeName}</p>
          <p>{phone}</p>
          <p className="text-[10.5px] text-neutral-600">{address}</p>
        </div>

        <div className="border-b-2 border-neutral-900 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-widest text-neutral-500">Deliver to</p>
          <p className="text-[14px] font-bold">{order.customer_name}</p>
          <p className="text-[13px] font-semibold">{order.customer_phone}</p>
          <p className="mt-1">{order.address}</p>
          <p>{order.upazila}, {order.district}, {order.division}</p>
          {order.note ? <p className="mt-1 text-[10.5px] text-neutral-600">Note: {order.note}</p> : null}
        </div>

        <div className="flex items-stretch justify-between gap-2 border-b border-neutral-300 py-2">
          <div>
            <p className="text-[9px] uppercase tracking-widest text-neutral-500">Order</p>
            <p className="font-mono text-[13px] font-bold">{order.order_no}</p>
            <p className="mt-1 text-[10.5px]">Pieces: {pieces}</p>
            <p className="text-[10.5px]">{PAYMENT_LABEL[order.payment_method] ?? order.payment_method}</p>
          </div>
          <div className="flex min-w-[34mm] flex-col items-center justify-center rounded border-2 border-neutral-900 px-2 py-1.5 text-center">
            <p className="text-[9px] font-semibold uppercase tracking-widest">{cod ? "Collect cash" : "Prepaid"}</p>
            <p className="text-[16px] font-bold leading-tight">{cod ? formatMoney(order.total) : "৳0"}</p>
          </div>
        </div>

        <div className="mt-3 flex gap-0.5" aria-hidden="true">
          {Array.from({ length: 46 }, (_, i) => (
            <span key={i} className="block h-8 bg-neutral-900" style={{ width: `${order.order_no.charCodeAt(i % order.order_no.length) % 3 === 0 ? 2 : 1}px`, opacity: i % 2 === 0 ? 1 : 0.55 }} />
          ))}
        </div>
        <p className="mt-1 text-center font-mono text-[11px] tracking-[0.2em]">{order.order_no}</p>
      </article>
    </div>
  );
}
