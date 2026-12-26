import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPageOverride } from "@/lib/data/catalog";
import { BUILT_IN_PAGES } from "@/lib/content/pages";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { savePage } from "@/app/actions/admin/marketing";

export const dynamic = "force-dynamic";

export default async function EditStaticPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin("content");
  const { slug } = await params;
  const builtin = BUILT_IN_PAGES[slug];
  if (!builtin) notFound();
  const override = await getPageOverride(slug);

  return (
    <>
      <PageHeader title={`Edit page: ${builtin.title}`} description={`Shown at /${slug}`}>
        <Link href="/admin/content" className="btn btn-outline btn-sm">Website content</Link>
        <Link href={`/${slug}`} target="_blank" className="btn btn-outline btn-sm">View page</Link>
      </PageHeader>
      <div className="max-w-3xl">
        <Panel title={override ? "Custom content is active" : "Built-in content is active"} description="Saving replaces the page text with your version. HTML is allowed.">
          <div className="p-5">
            <ActionForm action={savePage} buttonLabel="Save page" pendingText="Saving…" className="space-y-4">
              <input type="hidden" name="slug" value={slug} />
              <div>
                <label className="label" htmlFor="pg-title">Title *</label>
                <input id="pg-title" name="title" defaultValue={override?.title || builtin.title} required maxLength={160} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="pg-content">Content</label>
                <textarea
                  id="pg-content"
                  name="content"
                  defaultValue={override?.content || builtin.html}
                  rows={18}
                  maxLength={30000}
                  className="field font-mono text-[13px]"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="pg-mt">Meta title</label>
                  <input id="pg-mt" name="meta_title" maxLength={160} className="field" />
                </div>
                <div>
                  <label className="label" htmlFor="pg-md">Meta description</label>
                  <input id="pg-md" name="meta_description" maxLength={300} className="field" />
                </div>
              </div>
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
