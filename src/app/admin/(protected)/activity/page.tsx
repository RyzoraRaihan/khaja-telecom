import { requireAdmin } from "@/lib/auth";
import { dbReady, getActivityLogs } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { EmptyState, PageHeader, Panel, TableWrap, tdCls, thCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  await requireAdmin("activity");
  const logs = dbReady() ? await getActivityLogs(150) : [];

  return (
    <>
      <PageHeader title="Activity logs" description="Audit trail of sensitive admin actions: products, orders, payments, settings and staff." />
      <Panel>
        {logs.length === 0 ? (
          <div className="p-6"><EmptyState title="No activity recorded yet" hint="Actions such as product saves, order status changes and payment approvals appear here." /></div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>When</th>
                <th className={thCls}>Admin</th>
                <th className={thCls}>Action</th>
                <th className={thCls}>Entity</th>
                <th className={thCls}>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l, i) => {
                const meta = l.meta && typeof l.meta === "object" ? (l.meta as Record<string, unknown>) : null;
                return (
                  <tr key={String(l.id ?? i)}>
                    <td className={`${tdCls} whitespace-nowrap text-xs text-muted`}>{formatDateTime(String(l.created_at ?? ""))}</td>
                    <td className={tdCls}>
                      {String(l.actor_name ?? "system")}
                      <span className="block text-xs text-muted">{String(l.actor_email ?? "")}</span>
                    </td>
                    <td className={`${tdCls} font-mono text-xs`}>{String(l.action ?? "")}</td>
                    <td className={`${tdCls} text-xs text-ink-soft`}>
                      {String(l.entity ?? "—")}
                      {l.entity_id ? <span className="block text-muted">{String(l.entity_id)}</span> : null}
                    </td>
                    <td className={`${tdCls} max-w-xs break-words text-xs text-muted`}>
                      {meta ? JSON.stringify(meta) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </>
  );
}
