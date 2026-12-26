import { requireAdmin } from "@/lib/auth";
import { dbReady, getAdminStaff, getActivityLogs } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { ADMIN_ROLES, ROLE_ACCESS } from "@/lib/constants";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { removeStaff, saveStaff, updateStaff } from "@/app/actions/admin/settings";

export const dynamic = "force-dynamic";

const ROLE_DESC: Record<string, string> = {
  owner: "Full access including staff and settings",
  admin: "Full access except owner-only safeguards",
  manager: "Orders, products, inventory, customers, coupons, content, payments, delivery",
  staff: "Orders, products, inventory, customers, delivery",
};

export default async function AdminStaffPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const ctx = await requireAdmin("staff");
  const sp = await searchParams;
  const staff = dbReady() ? await getAdminStaff() : [];
  void getActivityLogs;

  return (
    <>
      <PageHeader title="Staff and roles" description="Admin access uses Supabase Auth accounts listed here. Roles control which sections open." />

      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Updated.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Panel title={`Team (${staff.length})`}>
          {staff.length === 0 ? (
            <div className="p-6"><EmptyState title="No admin members yet" hint="You are signed in through owner bootstrap. Add yourself or your team on the right to save access explicitly." /></div>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Member</th>
                  <th className={thCls}>Role & access</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m.user_id}>
                    <td className={tdCls}>
                      <p className="font-medium">{m.full_name || "Admin"}{m.user_id === ctx.user.id ? <span className="ml-1.5 text-xs text-muted">(you)</span> : null}</p>
                      <p className="text-xs text-muted">{m.email}</p>
                      <p className="text-xs text-muted">Added {formatDateTime(m.created_at)}</p>
                    </td>
                    <td className={tdCls}>
                      <ActionForm action={updateStaff} hideButton className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="user_id" value={m.user_id} />
                        <select name="role" defaultValue={m.role} className="field h-9 w-32 text-[13px]">
                          {ADMIN_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input type="checkbox" name="active" value="1" defaultChecked={m.active} className="h-4 w-4 accent-black" /> Active
                        </label>
                        <button type="submit" className="btn btn-outline btn-sm h-9">Save</button>
                      </ActionForm>
                    </td>
                    <td className={tdCls}><StatusBadge status={m.active ? "active" : "inactive"} /></td>
                    <td className={tdCls}>
                      {m.user_id === ctx.user.id ? (
                        <span className="text-xs text-muted">—</span>
                      ) : (
                        <form action={removeStaff}>
                          <input type="hidden" name="user_id" value={m.user_id} />
                          <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Remove access</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
          <div className="border-t border-line p-4">
            <p className="eyebrow mb-2">Role permissions</p>
            <ul className="space-y-1 text-xs text-ink-soft">
              {ADMIN_ROLES.map((r) => (
                <li key={r}>
                  <span className="font-medium capitalize">{r}:</span> {ROLE_DESC[r]}
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel title="Add staff member" description="Creates a Supabase Auth login when the email is new.">
          <div className="p-5">
            <ActionForm action={saveStaff} buttonLabel="Add staff" pendingText="Saving…" className="space-y-3">
              <div>
                <label className="label">Full name</label>
                <input name="full_name" className="field h-10" maxLength={80} />
              </div>
              <div>
                <label className="label">Email *</label>
                <input name="email" type="email" required className="field h-10" />
              </div>
              <div>
                <label className="label">Role *</label>
                <select name="role" className="field h-10" defaultValue="staff">
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Temporary password (optional)</label>
                <input name="password" type="password" minLength={8} className="field h-10" autoComplete="new-password" />
                <p className="mt-1 text-xs text-muted">Leave empty to generate a one-time password. It is shown once after saving.</p>
              </div>
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
