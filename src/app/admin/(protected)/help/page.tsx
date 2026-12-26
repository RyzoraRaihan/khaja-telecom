import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminHelpPage() {
  await requireAdmin("dashboard");
  return (
    <>
      <PageHeader title="Setup guide" description="Everything needed to run RYZORA against your existing Supabase project." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="1. Environment variables">
          <div className="prose-ryzora p-5 text-sm">
            <p>Copy <code>.env.example</code> to <code>.env.local</code> and fill in:</p>
            <ul>
              <li><code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> — from Supabase → Project Settings → API.</li>
              <li><code>SUPABASE_SERVICE_ROLE_KEY</code> — server-only. Never put it in a NEXT_PUBLIC variable.</li>
              <li><code>NEXT_PUBLIC_SITE_URL</code> — for example https://ryzorabd.com.</li>
              <li><code>ADMIN_EMAIL</code> — your email, to bootstrap the first owner admin.</li>
            </ul>
            <p>Restart the server after changing environment variables.</p>
          </div>
        </Panel>
        <Panel title="2. Database migration (additive only)">
          <div className="prose-ryzora p-5 text-sm">
            <p>Open Supabase → SQL Editor and run <code>supabase/migrations/20261225000001_ryzora_ecommerce.sql</code>.</p>
            <ul>
              <li>No existing table is dropped or truncated.</li>
              <li>Existing POS tables only get new nullable columns.</li>
              <li>The 64 districts, payment methods and delivery defaults are added once.</li>
              <li>The script is idempotent: running it twice is safe.</li>
            </ul>
            <p>The legacy POS <code>index.html</code> keeps working with the same tables.</p>
          </div>
        </Panel>
        <Panel title="3. First admin login">
          <div className="prose-ryzora p-5 text-sm">
            <ol>
              <li>Create a user in Supabase → Authentication → Users (email + password, confirm the email).</li>
              <li>Set <code>ADMIN_EMAIL</code> to that email and sign in at <code>/admin/login</code>. When no admin member exists, that account becomes the owner.</li>
              <li>Add other team members from <Link href="/admin/staff">Staff and roles</Link>.</li>
              <li>Alternatively insert a row in <code>ryzora_admin_members</code> with the user id and a role.</li>
            </ol>
          </div>
        </Panel>
        <Panel title="4. Store checklist">
          <div className="prose-ryzora p-5 text-sm">
            <ul>
              <li>Replace <code>public/brand/ryzora-logo.svg</code> with your official logo file (same name).</li>
              <li>Add products and categories in <Link href="/admin/products">Products</Link>. Existing rows from the POS show up automatically.</li>
              <li>Enable wallet payments in <Link href="/admin/payments">Payments</Link> after entering the merchant numbers.</li>
              <li>Upload a hero banner in <Link href="/admin/content">Website content</Link>.</li>
              <li>Check the product storage bucket: the first upload creates <code>ryzora-products</code> (public) automatically.</li>
            </ul>
          </div>
        </Panel>
      </div>
    </>
  );
}
