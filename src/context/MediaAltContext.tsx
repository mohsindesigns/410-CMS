"use client";

import React, { createContext, useCallback, useContext } from "react";
import { pickAlt, applyLibraryAlts, type MediaAltMap } from "@/lib/mediaAlt";

const MediaAltContext = createContext<MediaAltMap>({});

export function MediaAltProvider({ map, children }: { map: MediaAltMap; children: React.ReactNode }) {
  return <MediaAltContext.Provider value={map || {}}>{children}</MediaAltContext.Provider>;
}

/** Returns alt(src, fallback): the Media Library alt for that image, or the fallback when the library has none. */
export function useImageAlt() {
  const map = useContext(MediaAltContext);
  return useCallback((src: unknown, fallback?: string | null) => pickAlt(map, src, fallback), [map]);
}

/** Returns a function that gives every <img> in an HTML string its Media Library alt. */
export function useApplyLibraryAlts() {
  const map = useContext(MediaAltContext);
  return useCallback((html: string) => applyLibraryAlts(html, map), [map]);
}
