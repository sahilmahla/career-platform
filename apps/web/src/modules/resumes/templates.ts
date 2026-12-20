export type TemplateCategory =
  | "modern"
  | "classic"
  | "tech"
  | "executive"
  | "editorial"
  | "academic"
  | "graduate"
  | "twocol";

export type TemplateLayout = "single" | "sidebar-left" | "sidebar-right" | "timeline" | "compact-grid";
export type HeaderStyle = "left" | "center" | "split" | "band" | "boxed" | "monogram" | "minimal" | "accent-left";
export type DividerStyle = "hairline" | "accent-bar" | "double" | "underline-short" | "caps-clean" | "left-bar" | "tinted-band";
export type FontPair = "sans" | "serif" | "editorial-mix" | "mono-meta" | "classic-serif" | "clean-humanist";
export type SkillDisplay = "inline" | "pills" | "grid" | "comma";

export interface ResumeTemplateSpec {
  id: string;
  name: string;
  category: TemplateCategory;
  tier: "Free" | "Pro";
  note: string;
  layout: TemplateLayout;
  headerStyle: HeaderStyle;
  dividerStyle: DividerStyle;
  fontPair: FontPair;
  skillDisplay: SkillDisplay;
  defaultAccent: string;
  defaultDensity: "compact" | "regular" | "roomy";
}

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  modern: "Modern",
  classic: "Classic",
  tech: "Tech & Data",
  executive: "Executive",
  editorial: "Editorial",
  academic: "Academic",
  graduate: "Graduate",
  twocol: "Two-Column",
};

interface SeedSpec {
  slug: string;
  name: string;
  tier: "Free" | "Pro";
  note: string;
  layout: TemplateLayout;
  headerStyle: HeaderStyle;
  dividerStyle: DividerStyle;
  fontPair: FontPair;
  skillDisplay: SkillDisplay;
  defaultAccent: string;
  defaultDensity: "compact" | "regular" | "roomy";
}

function buildGroup(category: TemplateCategory, seeds: SeedSpec[]): ResumeTemplateSpec[] {
  return seeds.map((s) => ({
    id: `${category}-${s.slug}`,
    category,
    ...s,
  }));
}

/**
 * 56 curated, ATS-safe resume templates (8 categories x 7 distinct configurations).
 * All templates render real selectable HTML/CSS text with linear DOM reading order.
 */
export const RESUME_TEMPLATES: ResumeTemplateSpec[] = [
  ...buildGroup("modern", [
    { slug: "forest", name: "Modern Forest", tier: "Free", note: "Balanced hairline layout", layout: "single", headerStyle: "left", dividerStyle: "hairline", fontPair: "sans", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "slate", name: "Modern Slate", tier: "Free", note: "Clean split header & dates", layout: "single", headerStyle: "split", dividerStyle: "accent-bar", fontPair: "clean-humanist", skillDisplay: "comma", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "meridian", name: "Meridian", tier: "Free", note: "Left vertical accent rule", layout: "single", headerStyle: "accent-left", dividerStyle: "left-bar", fontPair: "sans", skillDisplay: "pills", defaultAccent: "#1f2937", defaultDensity: "regular" },
    { slug: "horizon", name: "Horizon Band", tier: "Pro", note: "Dark masthead top strip", layout: "single", headerStyle: "band", dividerStyle: "caps-clean", fontPair: "sans", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "nordic", name: "Nordic Air", tier: "Pro", note: "Generous whitespace & short rule", layout: "single", headerStyle: "minimal", dividerStyle: "underline-short", fontPair: "clean-humanist", skillDisplay: "comma", defaultAccent: "#334155", defaultDensity: "roomy" },
    { slug: "linear", name: "Linear Track", tier: "Pro", note: "Subtle career timeline rail", layout: "timeline", headerStyle: "left", dividerStyle: "hairline", fontPair: "sans", skillDisplay: "pills", defaultAccent: "#0f4c5c", defaultDensity: "regular" },
    { slug: "canvas", name: "Canvas Boxed", tier: "Pro", note: "Framed header metadata block", layout: "single", headerStyle: "boxed", dividerStyle: "tinted-band", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#111110", defaultDensity: "compact" },
  ]),

  ...buildGroup("classic", [
    { slug: "serif", name: "Classic Serif", tier: "Free", note: "Centered traditional hierarchy", layout: "single", headerStyle: "center", dividerStyle: "hairline", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#111110", defaultDensity: "regular" },
    { slug: "wall-street", name: "Wall Street", tier: "Free", note: "Double-rule finance standard", layout: "single", headerStyle: "center", dividerStyle: "double", fontPair: "serif", skillDisplay: "inline", defaultAccent: "#1e3a5f", defaultDensity: "compact" },
    { slug: "legal", name: "Counsel Brief", tier: "Free", note: "Crisp left-aligned legal CV", layout: "single", headerStyle: "left", dividerStyle: "double", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#1f2937", defaultDensity: "regular" },
    { slug: "heritage", name: "Heritage", tier: "Pro", note: "Warm serif with burgundy rule", layout: "single", headerStyle: "center", dividerStyle: "accent-bar", fontPair: "classic-serif", skillDisplay: "inline", defaultAccent: "#6b1f2a", defaultDensity: "roomy" },
    { slug: "monograph", name: "Monograph", tier: "Pro", note: "Monogram badge & classic body", layout: "single", headerStyle: "monogram", dividerStyle: "hairline", fontPair: "serif", skillDisplay: "comma", defaultAccent: "#292524", defaultDensity: "regular" },
    { slug: "ledger", name: "Ledger", tier: "Pro", note: "Audit & accounting clarity", layout: "single", headerStyle: "split", dividerStyle: "tinted-band", fontPair: "serif", skillDisplay: "grid", defaultAccent: "#1e3a5f", defaultDensity: "compact" },
    { slug: "charter", name: "Charter", tier: "Pro", note: "Traditional short-rule sections", layout: "single", headerStyle: "left", dividerStyle: "underline-short", fontPair: "classic-serif", skillDisplay: "inline", defaultAccent: "#3f3f46", defaultDensity: "regular" },
  ]),

  ...buildGroup("tech", [
    { slug: "compact", name: "Compact Dev", tier: "Free", note: "Dense 1-page engineering fit", layout: "compact-grid", headerStyle: "split", dividerStyle: "hairline", fontPair: "mono-meta", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "compact" },
    { slug: "terminal", name: "Systems Mono", tier: "Free", note: "Monospace labels & clean body", layout: "single", headerStyle: "accent-left", dividerStyle: "left-bar", fontPair: "mono-meta", skillDisplay: "pills", defaultAccent: "#111110", defaultDensity: "compact" },
    { slug: "backend", name: "Backend Spec", tier: "Pro", note: "Technical grid & tight bullets", layout: "compact-grid", headerStyle: "left", dividerStyle: "accent-bar", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#0f4c5c", defaultDensity: "compact" },
    { slug: "data", name: "Data Pipeline", tier: "Pro", note: "Clear stack grouping & metrics", layout: "timeline", headerStyle: "split", dividerStyle: "tinted-band", fontPair: "mono-meta", skillDisplay: "pills", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "devops", name: "Cloud Ops", tier: "Pro", note: "Band header & skills matrix", layout: "single", headerStyle: "band", dividerStyle: "hairline", fontPair: "mono-meta", skillDisplay: "grid", defaultAccent: "#1f2937", defaultDensity: "compact" },
    { slug: "frontend", name: "UI Engineer", tier: "Pro", note: "Airy sans with pill skills", layout: "single", headerStyle: "minimal", dividerStyle: "underline-short", fontPair: "clean-humanist", skillDisplay: "pills", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "staff", name: "Staff Architect", tier: "Pro", note: "Scope-first executive tech CV", layout: "single", headerStyle: "boxed", dividerStyle: "accent-bar", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#111110", defaultDensity: "regular" },
  ]),

  ...buildGroup("executive", [
    { slug: "minimal", name: "Executive Minimal", tier: "Free", note: "Sharp ink hierarchy for leaders", layout: "single", headerStyle: "left", dividerStyle: "hairline", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#111110", defaultDensity: "regular" },
    { slug: "boardroom", name: "Boardroom", tier: "Pro", note: "Commanding masthead & serif", layout: "single", headerStyle: "band", dividerStyle: "double", fontPair: "serif", skillDisplay: "comma", defaultAccent: "#111110", defaultDensity: "roomy" },
    { slug: "partner", name: "Managing Partner", tier: "Pro", note: "Consulting-grade clarity", layout: "single", headerStyle: "split", dividerStyle: "accent-bar", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "crest", name: "Monogram Crest", tier: "Pro", note: "Initials badge & clean rules", layout: "single", headerStyle: "monogram", dividerStyle: "left-bar", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#6b1f2a", defaultDensity: "regular" },
    { slug: "director", name: "VP / Director", tier: "Pro", note: "Tinted section headers", layout: "single", headerStyle: "accent-left", dividerStyle: "tinted-band", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "strategy", name: "Strategy Lead", tier: "Pro", note: "Spacious executive storytelling", layout: "timeline", headerStyle: "minimal", dividerStyle: "underline-short", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#292524", defaultDensity: "roomy" },
    { slug: "chief", name: "C-Suite Brief", tier: "Pro", note: "Boxed summary & impact focus", layout: "single", headerStyle: "boxed", dividerStyle: "double", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
  ]),

  ...buildGroup("editorial", [
    { slug: "product", name: "Product Editorial", tier: "Free", note: "Serif title + mono metadata", layout: "single", headerStyle: "left", dividerStyle: "caps-clean", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "broadsheet", name: "Broadsheet", tier: "Pro", note: "Crisp newspaper double-rules", layout: "single", headerStyle: "split", dividerStyle: "double", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#111110", defaultDensity: "regular" },
    { slug: "folio", name: "Design Folio", tier: "Pro", note: "Minimal left accent & airy type", layout: "single", headerStyle: "minimal", dividerStyle: "left-bar", fontPair: "clean-humanist", skillDisplay: "pills", defaultAccent: "#0f4c5c", defaultDensity: "roomy" },
    { slug: "atelier", name: "Atelier", tier: "Pro", note: "Refined monogram header", layout: "single", headerStyle: "monogram", dividerStyle: "underline-short", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#6b1f2a", defaultDensity: "regular" },
    { slug: "journal", name: "Journal", tier: "Pro", note: "Editorial timeline & hairlines", layout: "timeline", headerStyle: "center", dividerStyle: "hairline", fontPair: "editorial-mix", skillDisplay: "comma", defaultAccent: "#292524", defaultDensity: "regular" },
    { slug: "press", name: "Studio Press", tier: "Pro", note: "High-contrast masthead band", layout: "single", headerStyle: "band", dividerStyle: "caps-clean", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#111110", defaultDensity: "regular" },
    { slug: "index", name: "Editorial Index", tier: "Pro", note: "Monospace labels + pill tags", layout: "single", headerStyle: "boxed", dividerStyle: "hairline", fontPair: "mono-meta", skillDisplay: "pills", defaultAccent: "#163a2e", defaultDensity: "compact" },
  ]),

  ...buildGroup("academic", [
    { slug: "cv-classic", name: "Academic CV", tier: "Free", note: "Structured research & teaching", layout: "single", headerStyle: "center", dividerStyle: "hairline", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#111110", defaultDensity: "compact" },
    { slug: "faculty", name: "Faculty Dossier", tier: "Free", note: "Education & credentials forward", layout: "single", headerStyle: "left", dividerStyle: "double", fontPair: "serif", skillDisplay: "inline", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "research", name: "Research Fellow", tier: "Pro", note: "Multi-page friendly dense CV", layout: "single", headerStyle: "split", dividerStyle: "hairline", fontPair: "classic-serif", skillDisplay: "grid", defaultAccent: "#1f2937", defaultDensity: "compact" },
    { slug: "lab", name: "Lab Scientist", tier: "Pro", note: "Methods & tooling grid", layout: "compact-grid", headerStyle: "accent-left", dividerStyle: "tinted-band", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#0f4c5c", defaultDensity: "compact" },
    { slug: "clinical", name: "Clinical Bio", tier: "Pro", note: "Clear licensure & dates", layout: "single", headerStyle: "left", dividerStyle: "underline-short", fontPair: "serif", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "grant", name: "Policy & Grant", tier: "Pro", note: "Short-rule formal structure", layout: "single", headerStyle: "center", dividerStyle: "accent-bar", fontPair: "classic-serif", skillDisplay: "comma", defaultAccent: "#6b1f2a", defaultDensity: "roomy" },
    { slug: "thesis", name: "PhD Defense", tier: "Pro", note: "Chronological timeline CV", layout: "timeline", headerStyle: "minimal", dividerStyle: "hairline", fontPair: "classic-serif", skillDisplay: "inline", defaultAccent: "#292524", defaultDensity: "compact" },
  ]),

  ...buildGroup("graduate", [
    { slug: "harvard", name: "Harvard Graduate", tier: "Free", note: "Campus & internship favorite", layout: "single", headerStyle: "center", dividerStyle: "hairline", fontPair: "serif", skillDisplay: "comma", defaultAccent: "#111110", defaultDensity: "regular" },
    { slug: "fresh", name: "Fresh Start", tier: "Free", note: "Projects & skills prominent", layout: "single", headerStyle: "left", dividerStyle: "accent-bar", fontPair: "clean-humanist", skillDisplay: "pills", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "intern", name: "Intern Compact", tier: "Free", note: "Fits cleanly on 1 single page", layout: "compact-grid", headerStyle: "split", dividerStyle: "tinted-band", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#1e3a5f", defaultDensity: "compact" },
    { slug: "fellow", name: "First Role", tier: "Pro", note: "Clean accent sidebar line", layout: "single", headerStyle: "accent-left", dividerStyle: "left-bar", fontPair: "sans", skillDisplay: "pills", defaultAccent: "#0f4c5c", defaultDensity: "regular" },
    { slug: "bootcamp", name: "Builder Grad", tier: "Pro", note: "Repo & project-first layout", layout: "single", headerStyle: "boxed", dividerStyle: "caps-clean", fontPair: "mono-meta", skillDisplay: "pills", defaultAccent: "#111110", defaultDensity: "compact" },
    { slug: "mba", name: "MBA Associate", tier: "Pro", note: "Polished consulting format", layout: "single", headerStyle: "center", dividerStyle: "double", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "analyst", name: "Junior Analyst", tier: "Pro", note: "Structured bullets & metrics", layout: "timeline", headerStyle: "left", dividerStyle: "hairline", fontPair: "clean-humanist", skillDisplay: "grid", defaultAccent: "#163a2e", defaultDensity: "regular" },
  ]),

  ...buildGroup("twocol", [
    { slug: "right-rail", name: "Two-Col Classic", tier: "Free", note: "Main body left, skills right", layout: "sidebar-right", headerStyle: "left", dividerStyle: "hairline", fontPair: "sans", skillDisplay: "inline", defaultAccent: "#163a2e", defaultDensity: "regular" },
    { slug: "left-rail", name: "Two-Col Studio", tier: "Pro", note: "Skills sidebar left, linear DOM", layout: "sidebar-left", headerStyle: "left", dividerStyle: "accent-bar", fontPair: "clean-humanist", skillDisplay: "pills", defaultAccent: "#1e3a5f", defaultDensity: "regular" },
    { slug: "band-right", name: "Banner + Right Rail", tier: "Pro", note: "Masthead band with right meta", layout: "sidebar-right", headerStyle: "band", dividerStyle: "caps-clean", fontPair: "sans", skillDisplay: "grid", defaultAccent: "#111110", defaultDensity: "compact" },
    { slug: "band-left", name: "Banner + Left Rail", tier: "Pro", note: "Dark header with left summary", layout: "sidebar-left", headerStyle: "band", dividerStyle: "hairline", fontPair: "clean-humanist", skillDisplay: "pills", defaultAccent: "#0f4c5c", defaultDensity: "regular" },
    { slug: "serif-split", name: "Editorial Split", tier: "Pro", note: "Serif main + crisp side column", layout: "sidebar-right", headerStyle: "split", dividerStyle: "underline-short", fontPair: "editorial-mix", skillDisplay: "inline", defaultAccent: "#6b1f2a", defaultDensity: "regular" },
    { slug: "mono-rail", name: "Tech Split Rail", tier: "Pro", note: "Monospace labels + side stack", layout: "sidebar-left", headerStyle: "accent-left", dividerStyle: "left-bar", fontPair: "mono-meta", skillDisplay: "pills", defaultAccent: "#163a2e", defaultDensity: "compact" },
    { slug: "mono-exec", name: "Executive Split", tier: "Pro", note: "Monogram top + 2-column grid", layout: "sidebar-right", headerStyle: "monogram", dividerStyle: "double", fontPair: "editorial-mix", skillDisplay: "comma", defaultAccent: "#1f2937", defaultDensity: "regular" },
  ]),
];

export function getTemplateById(id: string): ResumeTemplateSpec {
  return RESUME_TEMPLATES.find((t) => t.id === id) ?? RESUME_TEMPLATES[0]!;
}
