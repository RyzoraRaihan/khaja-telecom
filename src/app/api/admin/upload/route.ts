import { NextResponse } from "next/server";
import { getAdmin, canAccessSection } from "@/lib/auth";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const BUCKET = "ryzora-products";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

/** Admin-only image upload to Supabase Storage. Validates session, role, type and size. */
export async function POST(request: Request) {
  try {
    if (!hasServiceRole()) return NextResponse.json({ error: "Uploads are not configured." }, { status: 503 });
    const ctx = await getAdmin();
    if (!ctx) return NextResponse.json({ error: "Not signed in as admin." }, { status: 401 });
    if (!canAccessSection(ctx.member.role, "products") && !canAccessSection(ctx.member.role, "content")) {
      return NextResponse.json({ error: "Your role cannot upload images." }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
    if (file.size <= 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be smaller than 5 MB." }, { status: 400 });
    const ext = TYPES[file.type];
    if (!ext) return NextResponse.json({ error: "Only JPG, PNG, WEBP, AVIF or GIF images are allowed." }, { status: 400 });

    // Check the magic bytes so the declared type is not trusted alone.
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
    const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45;
    const isAvif = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    if (!isJpg && !isPng && !isGif && !isWebp && !isAvif) {
      return NextResponse.json({ error: "The file is not a valid image." }, { status: 400 });
    }

    const db = createAdminClient();
    const now = new Date();
    const path = `uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
    const buffer = await file.arrayBuffer();

    let { error } = await db.storage.from(BUCKET).upload(path, buffer, { contentType: file.type, upsert: false, cacheControl: "31536000" });
    if (error && /bucket/i.test(error.message)) {
      // Create the public bucket on first use.
      await db.storage.createBucket(BUCKET, { public: true });
      const retry = await db.storage.from(BUCKET).upload(path, buffer, { contentType: file.type, upsert: false, cacheControl: "31536000" });
      error = retry.error;
    }
    if (error) return NextResponse.json({ error: `Upload failed: ${error.message}` }, { status: 500 });

    const { data } = db.storage.from(BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl });
  } catch (error) {
    console.error("upload failed", error);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
