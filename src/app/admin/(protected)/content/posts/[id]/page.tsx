import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getPostById } from "@/lib/data/admin";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel } from "@/components/admin/ui";
import { savePost } from "@/app/actions/admin/marketing";
import { PostFields } from "../new/post-fields";

export const dynamic = "force-dynamic";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("content");
  const { id } = await params;
  if (!dbReady()) notFound();
  const post = await getPostById(id);
  if (!post) notFound();

  return (
    <>
      <PageHeader title="Edit post" description={post.title}>
        {post.published ? <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-outline btn-sm">View on site</Link> : null}
        <Link href="/admin/content/posts" className="btn btn-outline btn-sm">All posts</Link>
      </PageHeader>
      <div className="max-w-3xl">
        <Panel>
          <div className="p-5">
            <ActionForm action={savePost} buttonLabel="Save post" pendingText="Saving…" className="space-y-4">
              <PostFields post={post} />
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
