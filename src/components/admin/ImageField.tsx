"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Image as ImageIcon, Upload, Search, X, Edit3, Link as LinkIcon, RefreshCw, Plus } from "lucide-react";
import MediaSelector from "./MediaSelector";
import { mediaKey } from "@/lib/mediaAlt";

// One shared, short-lived copy of the Media Library for all image fields on a screen (instead of one request each).
let libraryCache: { at: number; promise: Promise<any[]> } | null = null;
function loadLibrary(): Promise<any[]> {
  if (!libraryCache || Date.now() - libraryCache.at > 30_000) {
    libraryCache = {
      at: Date.now(),
      promise: fetch("/api/admin/media", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => (Array.isArray(d) ? d : []))
        .catch(() => []),
    };
  }
  return libraryCache.promise;
}
function forgetLibrary() {
  libraryCache = null;
}

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  altValue?: string;
  onAltChange?: (alt: string) => void;
  description?: string;
}

export default function ImageField({
  label,
  value,
  onChange,
  altValue,
  onAltChange,
  description
}: ImageFieldProps) {
  const [showSelector, setShowSelector] = useState(false);
  // The image's Media Library entry. The live site shows the library alt text first (src/lib/mediaAlt.ts),
  // so this field shows - and edits - that same text.
  const [libraryItem, setLibraryItem] = useState<{ alt: string } | null>(null);
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    setLibraryItem(null);
    setSyncState("idle");
    const key = mediaKey(value);
    if (!key) return;
    loadLibrary().then((items) => {
      if (!alive) return;
      const hit = items.find((m) => mediaKey(m.url) === key);
      setLibraryItem(hit ? { alt: hit.alt || "" } : null);
    });
    return () => {
      alive = false;
    };
  }, [value]);

  useEffect(() => () => { if (syncTimer.current) clearTimeout(syncTimer.current); }, []);

  const shownAlt = libraryItem && libraryItem.alt ? libraryItem.alt : altValue || "";
  const canEditAlt = !!onAltChange || !!libraryItem;

  const handleAltInput = (alt: string) => {
    onAltChange?.(alt);
    if (!libraryItem) return;
    setLibraryItem({ alt });
    setSyncState("saving");
    if (syncTimer.current) clearTimeout(syncTimer.current);
    const url = value;
    syncTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/media", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, alt }),
          keepalive: true,
        });
        forgetLibrary();
        setSyncState(res.ok ? "saved" : "error");
      } catch {
        setSyncState("error");
      }
    }, 600);
  };

  const onAltChangeRef = useRef(onAltChange);
  onAltChangeRef.current = onAltChange;

  const handleSelect = (item: any) => {
    onChange(item.url);
    // A new picture gets its own alt text (never the old picture's). Sent a moment later, once the editor has
    // re-rendered with the new image: several editors build each update from their last render's data, so two
    // updates in the same click would make the alt update undo the image change.
    const alt = item.alt || "";
    setTimeout(() => onAltChangeRef.current?.(alt), 0);
    forgetLibrary();
  };

  return (
    <div className="space-y-2 mb-6">
      <div className="flex items-center justify-between">
        <label className="text-[11px] font-bold text-[#1d2327] uppercase block">
          {label}
        </label>
      </div>

      <div className="border border-[#c3c4c7] bg-[#f0f0f1] min-h-[150px] relative flex flex-col items-center justify-center p-4">
        {value ? (
          <div className="w-full space-y-4">
            <div className="relative border border-[#c3c4c7] bg-white p-2 shadow-sm inline-block mx-auto max-w-full">
              <img src={value} alt={shownAlt} className="max-h-[200px] object-contain block mx-auto" />
            </div>
            
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => setShowSelector(true)}
                className="bg-[#2271b1] text-white text-[13px] px-4 py-1.5 rounded-sm hover:bg-[#135e96] transition-colors font-medium shadow-sm"
              >
                Replace Image
              </button>
              <button
                onClick={() => onChange("")}
                className="text-[#d63638] text-[13px] hover:underline px-4 py-1.5"
              >
                Remove
              </button>
            </div>

            {canEditAlt && (
              <div className="mt-4 pt-4 border-t border-[#c3c4c7] w-full max-w-md mx-auto text-left">
                <label className="text-[11px] font-bold text-[#1d2327] uppercase block mb-1">
                  Alt Text (for accessibility/SEO)
                </label>
                <input
                  type="text"
                  value={shownAlt}
                  onChange={(e) => handleAltInput(e.target.value)}
                  className="w-full bg-white border border-[#c3c4c7] px-3 py-1.5 text-[14px] rounded-[3px] focus:border-[#2271b1] outline-none"
                  placeholder="Describe this image..."
                />
                {libraryItem && (
                  <p className={`text-[11px] mt-1 ${syncState === "error" ? "text-[#d63638] font-semibold" : "text-[#646970]"}`}>
                    {syncState === "saving" ? "Saving to the Media Library..."
                      : syncState === "saved" ? "Saved to the Media Library - the live site uses it everywhere this image appears."
                      : syncState === "error" ? "Not saved to the Media Library - check you are still logged in."
                      : "Same alt text as in the Media Library (edits here update it there too)."}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowSelector(true)}
            className="flex flex-col items-center gap-3 text-[#2271b1] hover:text-[#135e96] transition-colors py-10"
          >
            <div className="w-12 h-12 border-2 border-dashed border-[#c3c4c7] flex items-center justify-center bg-white">
              <Plus className="w-6 h-6 text-[#c3c4c7]" />
            </div>
            <span className="text-[13px] font-medium underline decoration-1 underline-offset-4">Set featured image</span>
          </button>
        )}
      </div>

      {description && <p className="text-[12px] text-[#646970] italic mt-1 leading-tight">{description}</p>}

      <AnimatePresence>
        {showSelector && (
          <MediaSelector
            title={`Select ${label}`}
            onSelect={handleSelect}
            onClose={() => setShowSelector(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
