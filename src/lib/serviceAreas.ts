/** One row of the footer "Areas We Serve" list. `zips` is the text typed in the dashboard, e.g. "21204, 21286". */
export interface ServiceArea {
  name: string;
  zips: string;
}

export interface ServiceAreasContent {
  title: string;
  items: ServiceArea[];
}

/**
 * Shown in the footer, and pre-filled in Admin > Settings > Footer, until the list is saved there for the first time
 * (stored as footer.serviceAreas). After that the saved list wins; saving it empty hides the section.
 */
export const DEFAULT_SERVICE_AREAS: ServiceAreasContent = {
  title: "Areas We Serve in Maryland",
  items: [
    { name: "Lutherville-Timonium", zips: "21093" },
    { name: "Towson", zips: "21204, 21286" },
    { name: "Cockeysville", zips: "21030" },
    { name: "Hunt Valley", zips: "21031" },
    { name: "Sparks Glencoe", zips: "21152" },
    { name: "Phoenix", zips: "21131" },
    { name: "Parkville", zips: "21234" },
    { name: "Pikesville", zips: "21208" },
    { name: "Owings Mills", zips: "21117" },
    { name: "Perry Hall", zips: "21128" },
    { name: "Nottingham", zips: "21236" },
    { name: "White Marsh", zips: "21162" },
    { name: "Glen Arm", zips: "21057" },
    { name: "Baltimore", zips: "21212, 21210, 21209" },
    { name: "Monkton", zips: "21111" },
    { name: "Reisterstown", zips: "21136" },
    { name: "Kingsville", zips: "21087" },
  ],
};

/** The saved content, or the defaults when nothing has been saved yet. */
export function resolveServiceAreas(saved: any): ServiceAreasContent {
  if (!Array.isArray(saved?.items)) return DEFAULT_SERVICE_AREAS;
  return { title: String(saved.title ?? ""), items: saved.items };
}

/** "21204, 21286" -> ["21204", "21286"] */
export function splitZips(zips: unknown): string[] {
  return Array.from(new Set(String(zips ?? "").split(/[\s,;]+/).filter(Boolean)));
}
