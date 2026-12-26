import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-sky-50 text-sky-800 border-sky-200",
  processing: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-violet-50 text-violet-800 border-violet-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-neutral-100 text-neutral-700 border-neutral-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  unpaid: "bg-neutral-100 text-neutral-700 border-neutral-200",
  pending_verification: "bg-amber-50 text-amber-800 border-amber-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  inactive: "bg-neutral-100 text-neutral-700 border-neutral-200",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const cls = STATUS_STYLE[status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint ? <p className="mt-1 max-w-md text-sm text-muted">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "warn" | "danger" | "good";
}) {
  const toneCls =
    tone === "warn" ? "text-amber-700" : tone === "danger" ? "text-red-700" : tone === "good" ? "text-emerald-700" : "text-ink";
  return (
    <div className="card p-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold tracking-tight ${toneCls}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function AdminPagination({
  basePath,
  params,
  page,
  pages,
  total,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  pages: number;
  total: number;
}) {
  if (pages <= 1) {
    return <p className="mt-4 text-xs text-muted">{total} record{total === 1 ? "" : "s"}</p>;
  }
  const url = (p: number) => {
    const sp = new URLSearchParams(params);
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted">Page {page} of {pages} · {total} records</p>
      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link href={url(page - 1)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-xs hover:border-ink">
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Link>
        ) : null}
        {nums.map((n, i) => (
          <span key={n} className="flex items-center gap-1.5">
            {i > 0 && n - nums[i - 1] > 1 ? <span className="text-xs text-muted">…</span> : null}
            <Link
              href={url(n)}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs ${
                n === page ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"
              }`}
            >
              {n}
            </Link>
          </span>
        ))}
        {page < pages ? (
          <Link href={url(page + 1)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-xs hover:border-ink">
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/** Lightweight server-rendered bar chart (no client JS). */
export function BarChart({ data }: { data: { label: string; revenue: number; orders: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div>
      <div className="flex h-44 items-end gap-1.5 sm:gap-2.5" role="img" aria-label="Revenue for the last 14 days">
        {data.map((d) => {
          const h = Math.max(2, Math.round((d.revenue / max) * 100));
          return (
            <div key={d.label + d.revenue} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[9px] text-muted opacity-0 transition-opacity group-hover:opacity-100">
                {d.revenue > 0 ? `৳${Math.round(d.revenue).toLocaleString()}` : "0"}
              </span>
              <div className="w-full rounded-t-md bg-ink/85 transition-colors group-hover:bg-ink" style={{ height: `${h}%` }} title={`${d.label}: ৳${Math.round(d.revenue).toLocaleString()} · ${d.orders} orders`} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2.5">
        {data.map((d, i) => (
          <span key={d.label + i} className="flex-1 text-center text-[9px] text-muted sm:text-[10px]">
            {i % 2 === 0 || data.length <= 8 ? d.label.split(" ")[0] : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">{children}</table>
    </div>
  );
}

export const thCls = "whitespace-nowrap border-b border-line bg-mist/60 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted";
export const tdCls = "border-b border-line/70 px-4 py-3 align-middle";
