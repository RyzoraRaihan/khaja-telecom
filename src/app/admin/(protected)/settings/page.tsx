import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel, StatusBadge } from "@/components/admin/ui";
import { changeAdminPassword, saveSettings, updateAdminProfile } from "@/app/actions/admin/settings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const ctx = await requireAdmin("settings");
  const settings = await getSettings();

  const integration = [
    { name: "Supabase database", ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) },
    { name: "Supabase service role (admin writes)", ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) },
    { name: "Transactional email (EMAIL_API_KEY)", ok: Boolean(process.env.EMAIL_API_KEY) },
    { name: "SSLCommerz (store id + password)", ok: Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD) },
    { name: "Meta Pixel (NEXT_PUBLIC_META_PIXEL_ID)", ok: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID) },
    { name: "Owner bootstrap email (ADMIN_EMAIL)", ok: Boolean(process.env.ADMIN_EMAIL) },
  ];

  return (
    <>
      <PageHeader title="Settings" description="Business information, delivery charges, SEO defaults, your profile and password." />

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Store settings" description="Saved to the existing ryzora_settings table (key/value).">
          <div className="p-5">
            <ActionForm action={saveSettings} buttonLabel="Save settings" pendingText="Saving…" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Store name *</label>
                  <input name="store_name" defaultValue={String(settings.store_name)} required className="field h-10" maxLength={60} />
                </div>
                <div>
                  <label className="label">Tagline</label>
                  <input name="store_tagline" defaultValue={String(settings.store_tagline)} className="field h-10" maxLength={160} />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input name="store_phone" defaultValue={String(settings.store_phone)} className="field h-10" maxLength={40} />
                </div>
                <div>
                  <label className="label">WhatsApp number (international)</label>
                  <input name="store_whatsapp" defaultValue={String(settings.store_whatsapp)} className="field h-10" maxLength={40} placeholder="8801XXXXXXXXX" />
                </div>
                <div>
                  <label className="label">Support email</label>
                  <input name="store_email" type="email" defaultValue={String(settings.store_email)} className="field h-10" maxLength={120} />
                </div>
                <div>
                  <label className="label">Invoice prefix</label>
                  <input name="invoice_prefix" defaultValue={String(settings.invoice_prefix)} className="field h-10" maxLength={12} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Store address</label>
                  <input name="store_address" defaultValue={String(settings.store_address)} className="field h-10" maxLength={300} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Announcement bar text</label>
                  <input name="announcement_text" defaultValue={String(settings.announcement_text)} className="field h-10" maxLength={200} />
                </div>
                <div>
                  <label className="label">Dhaka delivery charge (৳)</label>
                  <input name="delivery_dhaka_charge" type="number" min="0" defaultValue={Number(settings.delivery_dhaka_charge)} className="field h-10" />
                </div>
                <div>
                  <label className="label">Outside Dhaka charge (৳)</label>
                  <input name="delivery_outside_charge" type="number" min="0" defaultValue={Number(settings.delivery_outside_charge)} className="field h-10" />
                </div>
                <div>
                  <label className="label">Free delivery threshold (৳)</label>
                  <input name="delivery_free_threshold" type="number" min="0" defaultValue={Number(settings.delivery_free_threshold)} className="field h-10" />
                </div>
                <div>
                  <label className="label">Flash sale ends at (ISO date/time)</label>
                  <input name="flash_sale_ends_at" type="datetime-local" defaultValue={String(settings.flash_sale_ends_at || "").slice(0, 16)} className="field h-10" />
                  <p className="mt-1 text-xs text-muted">Leave empty to count down to midnight each day.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Default meta title</label>
                  <input name="meta_title" defaultValue={String(settings.meta_title)} className="field h-10" maxLength={160} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Default meta description</label>
                  <textarea name="meta_description" defaultValue={String(settings.meta_description)} rows={2} className="field" maxLength={300} />
                </div>
              </div>
            </ActionForm>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="Your admin profile">
            <div className="p-5">
              <ActionForm action={updateAdminProfile} buttonLabel="Save profile" pendingText="Saving…" className="space-y-3">
                <div>
                  <label className="label">Name</label>
                  <input name="full_name" defaultValue={ctx.member.full_name ?? ""} required className="field h-10" maxLength={80} />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input value={ctx.member.email ?? ""} disabled className="field h-10 bg-mist opacity-80" />
                </div>
                <p className="text-xs text-muted">Role: <span className="font-medium capitalize">{ctx.member.role}</span></p>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Change password">
            <div className="p-5">
              <ActionForm action={changeAdminPassword} buttonLabel="Change password" pendingText="Saving…" className="space-y-3">
                <div>
                  <label className="label">Current password</label>
                  <input name="current" type="password" required autoComplete="current-password" className="field h-10" />
                </div>
                <div>
                  <label className="label">New password</label>
                  <input name="password" type="password" required minLength={8} autoComplete="new-password" className="field h-10" />
                </div>
                <div>
                  <label className="label">Confirm new password</label>
                  <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field h-10" />
                </div>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Integrations" description="Set these as environment variables. Secrets are never shown in the panel.">
            <ul className="divide-y divide-line text-sm">
              {integration.map((i) => (
                <li key={i.name} className="flex items-center justify-between gap-2 px-5 py-2.5">
                  <span>{i.name}</span>
                  <StatusBadge status={i.ok ? "active" : "inactive"} label={i.ok ? "Configured" : "Not set"} />
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-3 text-xs leading-relaxed text-muted">
              WhatsApp support: 01886-996632 · Facebook: facebook.com/ryzorabd · Meta Pixel: 995589793050198 (set by default in
              NEXT_PUBLIC_META_PIXEL_ID).
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
