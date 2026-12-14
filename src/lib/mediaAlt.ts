/**
 * Alt text from the Media Library, used for every image on the public site.
 *
 * Images are matched to their Media Library entry by FILE NAME, because the same file shows up under several URL
 * forms: the stored Cloudinary URL, the public /cdn-images/f_webp/... rewrite, and the "?v=2" cache-busting variant.
 * Uploaded file names carry a timestamp (e.g. stretch_1788190458587.jpg), so they are unique.
 *
 * Rule: the Media Library alt wins when it is filled in; otherwise the image keeps its old alt (the page's own alt
 * field, the card title, ...). Editing an image's alt in a page editor also updates its Media Library entry, so both
 * places stay in step.
 */
export type MediaAltMap = Record<string, string>;

export function mediaKey(src: unknown): string {
  if (!src || typeof src !== "string") return "";
  const path = src.split(/[?#]/)[0];
  const name = path.slice(path.lastIndexOf("/") + 1);
  try {
    return decodeURIComponent(name).toLowerCase();
  } catch {
    return name.toLowerCase();
  }
}

export function pickAlt(map: MediaAltMap | null | undefined, src: unknown, fallback?: string | null): string {
  const libraryAlt = map?.[mediaKey(src)];
  if (libraryAlt && libraryAlt.trim()) return libraryAlt.trim();
  return fallback || "";
}

/**
 * Alt text for a blog post's featured image: the Media Library alt, else the post's own SEO image alt (only when that
 * alt belongs to this same picture), else the post title.
 */
export function postImageAlt(map: MediaAltMap | null | undefined, post: any): string {
  const seo = post?.seo || {};
  const seoImage = typeof seo.featuredImage === "string" ? seo.featuredImage.trim() : "";
  const seoAlt = typeof seo.featuredImageAlt === "string" ? seo.featuredImageAlt.trim() : "";
  const sameImage = !seoImage || mediaKey(seoImage) === mediaKey(post?.featuredImage);
  return pickAlt(map, post?.featuredImage, (sameImage && seoAlt) || post?.title || "");
}

const escapeAttr =(s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Gives every <img> in an HTML string its Media Library alt (when the library has one for that file). */
export function applyLibraryAlts(html: string, map: MediaAltMap | null | undefined): string {
  if (!html || !map || !Object.keys(map).length || !/<img\b/i.test(html)) return html;
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const libraryAlt = src ? map[mediaKey(src[1] ?? src[2] ?? src[3])] : "";
    if (!libraryAlt || !libraryAlt.trim()) return tag;
    const withoutAlt = tag.replace(/\salt\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, "");
    return withoutAlt.replace(/^<img\b/i, `<img alt="${escapeAttr(libraryAlt.trim())}"`);
  });
}
