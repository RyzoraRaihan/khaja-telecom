import { requireAdmin } from "@/lib/auth";
import { dbReady, getPaymentMethodsAdmin, getPayments, getRefunds } from "@/lib/data/adminPayments";
import { formatDateTime, formatMoney } from "@/lib/format";
import { PAYMENT_LABEL } from "@/lib/constants";
import { sslcommerzEnabled } from "@/lib/sslcommerz";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { savePaymentMethod } from "@/app/actions/admin/settings";
import { verifyPayment } from "@/app/actions/admin/orders";

export const dynamic = "force-dynamic";

type PaymentRow = {
  id: string;
  order_id: string;
  method: string;
  amount: number;
  txn_id: string | null;
  sender_number: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  order: { order_no: string; customer_name: string; payment_status: string; total: number } | null;
};

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ctx = await requireAdmin("payments");
  const sp = await searchParams;
  const ready = dbReady();
  const [methods, payments, refunds] = await Promise.all([
    ready ? getPaymentMethodsAdmin() : Promise.resolve([]),
    ready ? getPayments() : Promise.resolve([]),
    ready ? getRefunds() : Promise.resolve([]),
  ]);
  const canVerify = ["owner", "admin", "manager"].includes(ctx.member.role);
  const list = payments as PaymentRow[];
  const sslReady = sslcommerzEnabled();

  return (
    <>
      <PageHeader title="Payments" description="Payment method settings, transactions, verification and refunds." />
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <Panel title="Payment methods" description="Only enabled methods appear at checkout. Wallets need an account number.">
          <ul className="divide-y divide-line">
            {methods.map((m) => (
              <li key={m.code} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mist text-xs font-semibold uppercase">{m.code.slice(0, 2)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{m.name}</p>
                    <p className="text-xs text-muted">
                      {m.account_number ? `${m.account_type ? m.account_type + ": " : ""}${m.account_number}` : "No account number set"}
                    </p>
                  </div>
                  <StatusBadge status={m.enabled ? "active" : "inactive"} label={m.enabled ? "Enabled" : "Disabled"} />
                </div>
                {m.code === "sslcommerz" ? (
                  <p className="mt-2 text-xs text-muted">
                    SSLCommerz credentials: {sslReady ? "configured in environment" : "not set (SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWORD)"}
                  </p>
                ) : null}
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-ink-soft hover:text-ink">Configure</summary>
                  <div className="mt-3 rounded-xl bg-mist/50 p-4">
                    <ActionForm action={savePaymentMethod} buttonLabel="Save method" buttonClassName="btn btn-dark btn-sm" pendingText="Saving…" className="space-y-3">
                      <input type="hidden" name="code" value={m.code} />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="label">Display name</label>
                          <input name="name" defaultValue={m.name} required className="field h-10" maxLength={80} />
                        </div>
                        <div>
                          <label className="label">Sort order</label>
                          <input name="sort_order" type="number" defaultValue={m.sort_order} className="field h-10" />
                        </div>
                        <div>
                          <label className="label">Account number</label>
                          <input name="account_number" defaultValue={m.account_number ?? ""} className="field h-10" maxLength={60} />
                        </div>
                        <div>
                          <label className="label">Account type</label>
                          <input name="account_type" defaultValue={m.account_type ?? ""} className="field h-10" maxLength={40} placeholder="Personal / Merchant" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="label">Customer instructions</label>
                          <textarea name="instructions" defaultValue={m.instructions ?? ""} rows={2} className="field" maxLength={500} />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="enabled" value="1" defaultChecked={m.enabled} className="h-4 w-4 accent-black" /> Enabled at checkout
                      </label>
                    </ActionForm>
                  </div>
                </details>
              </li>
            ))}
            {methods.length === 0 ? <li className="px-5 py-6 text-sm text-muted">Payment methods appear after the migration is applied.</li> : null}
          </ul>
        </Panel>

        <Panel title="Refunds" description="Created when an order is marked refunded">
          {refunds.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No refunds recorded.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {refunds.map((r) => (
                <li key={String(r.id)} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="font-medium">{formatMoney(Number(r.amount ?? 0))}</span>
                    <span className="block text-xs text-muted">{String(r.reason ?? "")} · {formatDateTime(String(r.created_at ?? ""))}</span>
                  </span>
                  <StatusBadge status={String(r.status ?? "pending")} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={`Transactions (${list.length})`} description="Wallet payments submitted at checkout. Verify the TrxID in your wallet app before approving.">
        {list.length === 0 ? (
          <div className="p-6"><EmptyState title="No transactions yet" hint="bKash, Nagad, Rocket and Upay payments appear here when customers pay with a wallet." /></div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Order</th>
                <th className={thCls}>Method</th>
                <th className={thCls}>Amount</th>
                <th className={thCls}>TrxID / Sender</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Submitted</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className={tdCls}>
                    {p.order ? <span className="font-medium">{p.order.order_no}</span> : "—"}
                    <span className="block text-xs text-muted">{p.order?.customer_name}</span>
                  </td>
                  <td className={tdCls}>{PAYMENT_LABEL[p.method] ?? p.method}</td>
                  <td className={`${tdCls} font-medium`}>{formatMoney(p.amount)}</td>
                  <td className={`${tdCls} text-xs text-ink-soft`}>
                    {p.txn_id || "—"}
                    <span className="block text-muted">{p.sender_number || "No sender number"}</span>
                  </td>
                  <td className={tdCls}><StatusBadge status={p.status} /></td>
                  <td className={`${tdCls} whitespace-nowrap text-xs text-muted`}>{formatDateTime(p.created_at)}</td>
                  <td className={tdCls}>
                    {p.status === "pending" && canVerify ? (
                      <ActionForm action={verifyPayment} hideButton className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="payment_id" value={p.id} />
                        <input type="hidden" name="order_id" value={p.order_id} />
                        <button type="submit" name="decision" value="approve" className="text-xs font-medium text-emerald-700 underline underline-offset-2">Approve</button>
                        <button type="submit" name="decision" value="reject" className="text-xs font-medium text-red-700 underline underline-offset-2">Reject</button>
                      </ActionForm>
                    ) : (
                      <span className="text-xs text-muted">{p.status === "pending" ? "Manager+ only" : "—"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </>
  );
}
