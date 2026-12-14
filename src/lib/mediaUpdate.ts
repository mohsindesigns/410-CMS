import { NextRequest, NextResponse } from "next/server";
import Media from "@/models/Media";
import { getSessionUser } from "@/lib/rbac";
import { recordActivity } from "@/lib/logger";
import { mediaKey } from "@/lib/mediaAlt";

const TEXT_FIELDS = ["alt", "title", "caption", "description"] as const;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Finds a Media Library entry by its exact URL, or else by file name (the site rewrites Cloudinary URLs). */
async function findByUrl(url: string) {
  const exact = await Media.findOne({ url });
  if (exact) return exact;
  const name = mediaKey(url);
  if (!name) return null;
  return Media.findOne({ url: new RegExp(`/${escapeRegex(name)}(?:[?#].*)?$`, "i") }).sort({ updatedAt: -1 });
}

/**
 * Saves a Media Library entry's alt text / title / caption / description.
 * Only the fields present in the request are changed. Target: `id`, or `url` (used by page editors, which only know the image URL).
 * When the alt text changes, the public site's page cache is cleared so the new alt shows right away.
 */
export async function updateMediaMeta(req: NextRequest, body: any, id?: string) {
  const changes: Record<string, string> = {};
  for (const f of TEXT_FIELDS) {
    if (typeof body?.[f] === "string") changes[f] = body[f].trim();
  }
  if (!Object.keys(changes).length) {
    return NextResponse.json({ error: "Nothing to save" }, { status: 400 });
  }

  let target: any = null;
  if (id) target = await Media.findById(id);
  else if (typeof body?.url === "string" && body.url.trim()) target = await findByUrl(body.url.trim());
  else return NextResponse.json({ error: "Media ID required" }, { status: 400 });

  if (!target) {
    // A page-editor image that is not in the Media Library: nothing to sync, not an error for the editor.
    if (!id) return NextResponse.json({ notInLibrary: true });
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const before: Record<string, string> = {};
  for (const f of Object.keys(changes)) before[f] = target.get(f) ?? "";

  const updated: any = await Media.findByIdAndUpdate(
    target._id,
    { $set: { ...changes, updatedAt: new Date() } },
    { new: true }
  );

  if ("alt" in changes && changes.alt !== before.alt) {
    try {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    } catch (e) {
      console.error("revalidate after media alt change failed", e);
    }
  }

  try {
    const session: any = await getSessionUser(req);
    await recordActivity({
      user: session?.userId,
      userName: session?.username,
      action: "UPDATE_MEDIA",
      entity: "Media",
      entityId: String(updated._id),
      details: { before, after: changes, message: `Updated media metadata: ${updated.name}` },
      ip: req.headers.get("x-forwarded-for") || (req as any).ip || "unknown",
    });
  } catch (e) {
    console.error("Media update activity log failed", e);
  }

  return NextResponse.json(updated);
}
