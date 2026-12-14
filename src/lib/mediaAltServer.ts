import { cache } from "react";
import connectToDatabase from "@/lib/mongodb";
import Media from "@/models/Media";
import { mediaKey, type MediaAltMap } from "@/lib/mediaAlt";

/** File name -> Media Library alt text, for every library image that has one. One database read per request. */
export const getMediaAltMap = cache(async (): Promise<MediaAltMap> => {
  try {
    await connectToDatabase();
    // Oldest first, so if two entries share a file name the most recently edited one wins.
    const items = await Media.find({ alt: { $nin: ["", null] } })
      .select("url alt")
      .sort({ updatedAt: 1, createdAt: 1 })
      .lean();
    const map: MediaAltMap = {};
    for (const m of items as any[]) {
      const key = mediaKey(m.url);
      const alt = typeof m.alt === "string" ? m.alt.trim() : "";
      if (key && alt) map[key] = alt;
    }
    return map;
  } catch (e) {
    console.error("Failed to load Media Library alt text", e);
    return {};
  }
});
