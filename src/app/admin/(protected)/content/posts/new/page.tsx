import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { savePost } from "@/app/actions/admin/marketing";
import { PostFields } from "./post-fields";

export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  await requireAdmin("content");
  return (
    <>
      <PageHeader title="New blog post" description="Write in plain text or simple HTML.">
        <Link href="/admin/content/posts" className="btn btn-outline btn-sm">All posts</Link>
      </PageHeader>
      <div className="max-w-3xl">
        <Panel>
          <div className="p-5">
            <ActionForm action={savePost} buttonLabel="Save post" pendingText="Saving…" className="space-y-4">
              <PostFields />
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
