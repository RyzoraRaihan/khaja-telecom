import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getOrderByNo } from "@/lib/data/admin";
import { getSettings } from "@/lib/settings";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { BRAND, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, ORDER_STATUS_LABEL } from "@/lib/constants";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ orderNo: string }> }) {
  await requireAdmin("orders");
  const { orderNo } = await params;
  if (!dbReady()) notFound();
  const [order, settings] = await Promise.all([getOrderByNo(decodeURIComponent(orderNo)), getSettings()]);
  if (!order) notFound();

  const invoiceNo = `${settings.invoice_prefix || "RYZ-"}${order.order_no}`;
  const storeName = String(settings.store_name || BRAND.invoiceName);
  const phone = String(settings.store_phone || BRAND.phone);
  const address = String(settings.store_address || BRAND.address);

  return (
    <div className="min-h-screen bg-neutral-100 py-4 print:bg-white print:py-0">
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          .invoice-sheet { box-shadow: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; border: none !important; }
          .no-print { display: none !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3 px-3">
        <Link href={`/admin/orders/${order.id}`} className="btn btn-outline btn-sm h-10">← Back to order</Link>
        <PrintButton label="Print invoice" />
      </div>

      <article className="invoice-sheet mx-auto w-full max-w-[210mm] border border-neutral-200 bg-white p-6 text-[12.5px] leading-relaxed text-neutral-900 shadow-sm sm:p-10">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-neutral-900 pb-5">
          <div>
            <Image src="/brand/ryzora-logo.svg" alt={storeName} width={170} height={43} className="h-10 w-auto" />
            <p className="mt-2 text-[13px] font-semibold tracking-wide">Smart Choice Better Life</p>
            <p className="mt-1 text-neutral-600">Phone: {phone}</p>
            <p className="max-w-xs text-neutral-600">{address}</p>
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-semibold tracking-[0.18em]">INVOICE</h1>
            <table className="mt-3 ml-auto text-left text-[12px]">
              <tbody>
                <tr><td className="pr-4 text-neutral-500">Invoice number</td><td className="font-semibold">{invoiceNo}</td></tr>
                <tr><td className="pr-4 text-neutral-500">Order number</td><td className="font-semibold">{order.order_no}</td></tr>
                <tr><td className="pr-4 text-neutral-500">Order date</td><td>{formatDate(order.created_at)}</td></tr>
                <tr><td className="pr-4 text-neutral-500">Order status</td><td>{ORDER_STATUS_LABEL[order.status] ?? order.status}</td></tr>
              </tbody>
            </table>
          </div>
        </header>

        {/* Customer */}
        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Bill to / Deliver to</p>
            <p className="mt-1.5 font-semibold">{order.customer_name}</p>
            <p>{order.customer_phone}</p>
            {order.customer_email ? <p>{order.customer_email}</p> : null}
            <p className="mt-1 max-w-sm text-neutral-700">
              {order.address}, {order.upazila}, {order.district}, {order.division}
            </p>
            {order.note ? <p className="mt-1 text-neutral-500">Note: {order.note}</p> : null}
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Payment</p>
            <p className="mt-1.5 font-semibold">{PAYMENT_LABEL[order.payment_method] ?? order.payment_method}</p>
            <p>Status: {PAYMENT_STATUS_LABEL[order.payment_status] ?? order.payment_status}</p>
            {order.payment_ref ? <p>Reference: {order.payment_ref}</p> : null}
            <p className="text-neutral-500">Printed {formatDateTime(new Date())}</p>
          </div>
        </section>

        {/* Items */}
        <table className="mt-6 w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-neutral-100 text-left">
              <th className="border border-neutral-300 px-2 py-2 text-center w-8">#</th>
              <th className="border border-neutral-300 px-3 py-2">Product</th>
              <th className="border border-neutral-300 px-2 py-2 text-center w-16">Qty</th>
              <th className="border border-neutral-300 px-3 py-2 text-right w-24">Price</th>
              <th className="border border-neutral-300 px-3 py-2 text-right w-28">Total</th>
            </tr>
          </thead>
          <tbody>
            {(order.items ?? []).map((it, i) => (
              <tr key={it.id}>
                <td className="border border-neutral-300 px-2 py-2 text-center">{i + 1}</td>
                <td className="border border-neutral-300 px-3 py-2">
                  {it.name}
                  {it.variant_label ? <span className="text-neutral-500"> · {it.variant_label}</span> : null}
                  {it.sku ? <span className="block text-[10.5px] text-neutral-500">SKU: {it.sku}</span> : null}
                </td>
                <td className="border border-neutral-300 px-2 py-2 text-center">{it.qty}</td>
                <td className="border border-neutral-300 px-3 py-2 text-right">{formatMoney(it.price)}</td>
                <td className="border border-neutral-300 px-3 py-2 text-right">{formatMoney(it.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <section className="mt-5 flex flex-col items-end">
          <table className="w-full max-w-xs text-[12px]">
            <tbody>
              <tr><td className="py-1 text-neutral-600">Subtotal</td><td className="py-1 text-right">{formatMoney(order.subtotal)}</td></tr>
              {Number(order.discount) > 0 ? (
                <tr><td className="py-1 text-neutral-600">Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</td><td className="py-1 text-right">− {formatMoney(order.discount)}</td></tr>
              ) : null}
              <tr><td className="py-1 text-neutral-600">Delivery charge</td><td className="py-1 text-right">{Number(order.delivery_charge) === 0 ? "Free" : formatMoney(order.delivery_charge)}</td></tr>
              <tr className="border-t-2 border-neutral-900">
                <td className="pt-2 text-[14px] font-semibold">Grand total</td>
                <td className="pt-2 text-right text-[14px] font-semibold">{formatMoney(order.total)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <footer className="mt-8 border-t border-neutral-300 pt-4 text-[11px] text-neutral-600">
          <p className="font-medium text-neutral-900">Thank you for shopping with {storeName}.</p>
          <p className="mt-1">
            Goods are checked before dispatch. Report any faulty or wrong item within 7 days of delivery. Delivery inside Dhaka is
            normally 1–2 working days and outside Dhaka 2–5 working days.
          </p>
          <p className="mt-2">{storeName} · {phone} · {address}</p>
        </footer>
      </article>
    </div>
  );
}
