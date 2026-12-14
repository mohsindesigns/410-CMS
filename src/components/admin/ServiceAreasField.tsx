"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { DEFAULT_SERVICE_AREAS, type ServiceArea, type ServiceAreasContent } from "@/lib/serviceAreas";

const INPUT = "border border-[#8c8f94] px-2 py-1 text-[13px] rounded-[3px]";
const ICON_BUTTON = "p-1.5 rounded-[3px] text-[#646970] hover:text-[#1d2327] hover:bg-white disabled:opacity-30 disabled:pointer-events-none";

/** Heading + list editor for the footer "Areas We Serve" section (Admin > Settings > Footer). */
export default function ServiceAreasField({ value, onChange }: { value: ServiceAreasContent; onChange: (v: ServiceAreasContent) => void }) {
  const { title, items } = value;
  const setItems = (next: ServiceArea[]) => onChange({ title, items: next });
  const setItem = (i: number, patch: Partial<ServiceArea>) => setItems(items.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    setItems(next);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label htmlFor="service-areas-title" className="text-[11px] font-bold block">Heading</label>
        <input
          id="service-areas-title"
          type="text"
          value={title}
          placeholder={DEFAULT_SERVICE_AREAS.title}
          onChange={(e) => onChange({ title: e.target.value, items })}
          className={`${INPUT} w-full max-w-md`}
        />
      </div>

      {items.length === 0 && (
        <p className="text-[13px] text-[#646970] bg-[#f6f7f7] border border-[#c3c4c7] rounded-sm p-3">No areas in the list. This section is hidden on the website.</p>
      )}

      <div className="space-y-2">
        {items.map((area, i) => (
          <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-[#f6f7f7] p-2 border border-[#c3c4c7] rounded-sm">
            <input
              type="text"
              value={area.name || ""}
              placeholder="Area, e.g. Towson"
              aria-label={`Area ${i + 1} name`}
              onChange={(e) => setItem(i, { name: e.target.value })}
              className={`${INPUT} w-full sm:w-auto sm:flex-1 min-w-0`}
            />
            <input
              type="text"
              value={area.zips || ""}
              placeholder="ZIP codes, e.g. 21204, 21286"
              aria-label={`Area ${i + 1} ZIP codes`}
              onChange={(e) => setItem(i, { zips: e.target.value })}
              className={`${INPUT} flex-1 min-w-0`}
            />
            <div className="flex items-center flex-shrink-0">
              <button type="button" title="Move up" aria-label={`Move ${area.name || "area"} up`} disabled={i === 0} onClick={() => move(i, i - 1)} className={ICON_BUTTON}><ArrowUp size={14} /></button>
              <button type="button" title="Move down" aria-label={`Move ${area.name || "area"} down`} disabled={i === items.length - 1} onClick={() => move(i, i + 1)} className={ICON_BUTTON}><ArrowDown size={14} /></button>
              <button type="button" title="Remove" aria-label={`Remove ${area.name || "area"}`} onClick={() => setItems(items.filter((_, idx) => idx !== i))} className="p-1.5 rounded-[3px] text-[#d63638] hover:bg-white"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <button type="button" onClick={() => setItems([...items, { name: "", zips: "" }])} className="text-[#2271b1] text-[13px] hover:underline">+ Add Area</button>
    </div>
  );
}
