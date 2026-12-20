export type JobLanguage = "en" | "de" | "fr" | "es" | "nl";

export const JOB_LANGUAGE_LABELS: Record<JobLanguage | "all", string> = {
  all: "All languages",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  nl: "Nederlands",
};

export const JOB_COUNTRY_OPTIONS: Array<{ code: string; label: string }> = [
  { code: "IN", label: "India" },
  { code: "US", label: "United States" },
  { code: "UK", label: "United Kingdom" },
  { code: "EU", label: "Europe (EU)" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "NL", label: "Netherlands" },
  { code: "ES", label: "Spain" },
  { code: "SG", label: "Singapore" },
  { code: "AE", label: "UAE" },
  { code: "GLOBAL", label: "Worldwide / Global" },
];

const COUNTRY_PATTERNS: Array<{ code: string; re: RegExp; eu?: boolean }> = [
  { code: "GLOBAL", re: /\b(worldwide|anywhere|global|all countries|international|remote only|remote\s*-\s*global)\b/i },
  { code: "IN", re: /\b(india|bengaluru|bangalore|mumbai|hyderabad|pune|chennai|delhi|ncr|noida|gurgaon|gurugram|kolkata|ahmedabad|jaipur|kochi|indore|chandigarh)\b/i },
  { code: "US", re: /\b(united states|usa|u\.s\.a\.|u\.s\.|us\s*-\s*remote|remote\s*-\s*us|\bus\b|new york|san francisco|seattle|austin|boston|chicago|los angeles|denver|atlanta|miami|dallas|san jose|california|texas|florida|washington|americas|north america)\b|,\s*(ca|ny|tx|wa|ma|il|co|fl|ga|nc|va|pa|oh|mi|az)\b/i },
  { code: "UK", re: /\b(united kingdom|u\.k\.|\buk\b|uk\s*-\s*remote|remote\s*-\s*uk|great britain|england|scotland|wales|london|manchester|bristol|edinburgh|cambridge|oxford|birmingham|leeds|glasgow)\b/i },
  { code: "CA", re: /\b(canada|toronto|vancouver|montreal|ottawa|calgary|edmonton|waterloo|ontario|british columbia|quebec|north america)\b/i },
  { code: "AU", re: /\b(australia|sydney|melbourne|brisbane|perth|adelaide|canberra|new zealand|auckland|wellington|apac)\b/i },
  { code: "DE", re: /\b(germany|deutschland|berlin|munich|münchen|hamburg|frankfurt|cologne|köln|stuttgart|düsseldorf|leipzig|karlsruhe|bonn|heidelberg|dach)\b/i, eu: true },
  { code: "FR", re: /\b(france|paris|lyon|toulouse|bordeaux|lille|nantes|marseille)\b/i, eu: true },
  { code: "NL", re: /\b(netherlands|nederland|amsterdam|rotterdam|utrecht|eindhoven|delft|the hague|den haag)\b/i, eu: true },
  { code: "ES", re: /\b(spain|españa|madrid|barcelona|valencia|seville|malaga|bilbao)\b/i, eu: true },
  { code: "SG", re: /\b(singapore|apac)\b/i },
  { code: "AE", re: /\b(united arab emirates|uae|dubai|abu dhabi)\b/i },
  { code: "EU", re: /\b(europe|european|eu\b|emea|poland|warsaw|krakow|ireland|dublin|portugal|lisbon|porto|sweden|stockholm|norway|denmark|copenhagen|finland|helsinki|austria|vienna|switzerland|zurich|italy|milan|rome|belgium|brussels|czech|prague|romania|bucharest|hungary|budapest)\b/i },
];

export function inferJobCountries(
  location: string | null | undefined,
  fallbackCode?: string | null,
): string[] {
  const loc = (location ?? "").trim();
  const out = new Set<string>();

  for (const p of COUNTRY_PATTERNS) {
    if (loc && p.re.test(loc)) {
      out.add(p.code);
      if (p.eu) out.add("EU");
    }
  }

  if (out.size === 0 && fallbackCode) {
    const fb = fallbackCode.trim().toUpperCase();
    if (fb === "GB") out.add("UK");
    else if (fb) out.add(fb);
  }

  // If a non-empty location string didn't match any primary market or explicit
  // "Worldwide/Anywhere" phrase, classify it as ROW instead of falsely marking
  // country-restricted roles (e.g. "Belize", "Brazil", "Japan") as GLOBAL.
  if (out.size === 0) {
    if (!loc || /\b(anywhere|worldwide|global)\b/i.test(loc) || /^remote$/i.test(loc) || /^flexible$/i.test(loc)) {
      out.add("GLOBAL");
    } else {
      out.add("ROW");
    }
  }
  return [...out];
}

export function matchesCountryFilter(
  jobCountries: string[],
  targetCountry: string,
  scope: "country_global" | "country" | "global",
): boolean {
  if (scope === "global" || !targetCountry || targetCountry === "ALL") return true;
  const target = targetCountry.toUpperCase();
  const set = new Set(jobCountries.map((c) => c.toUpperCase()));

  if (target === "GLOBAL") return set.has("GLOBAL");
  const hasTarget = set.has(target) || (target === "EU" && (set.has("DE") || set.has("FR") || set.has("NL") || set.has("ES")));
  if (scope === "country") return hasTarget;
  return hasTarget || set.has("GLOBAL");
}

const LANG_STOPWORDS: Record<JobLanguage, RegExp[]> = {
  de: [/\(m\/w\/d\)/i, /\(w\/m\/d\)/i, /\b(und|der|die|das|wir|suchen|für|mit|bei|oder|eine|einem|einen|ihre|unsere|über|entwickler|bereich|erfahrung|aufgaben|profil|ab\s+sofort|vollzeit|teilzeit)\b/gi],
  fr: [/\b(nous|recherchons|avec|pour|dans|les|des|une|sur|vous|notre|expérience|poste|missions|équipe|également|développeur|cdi|cdd)\b/gi],
  es: [/\b(buscamos|para|con|los|las|una|nuestro|equipo|experiencia|desarrollador|trabajo|requisitos|ofrecemos|remoto|empresa|sobre)\b/gi],
  nl: [/\b(wij|zoeken|voor|met|een|van|het|zijn|ons|ervaring|functie|ontwikkelaar|team|wat|jij|binnen)\b/gi],
  en: [/\b(the|and|with|for|you|our|will|that|this|are|from|your|experience|team|work|role|responsibilities|requirements|skills|benefits)\b/gi],
};

export function inferJobLanguage(title: string, description: string): JobLanguage {
  const sample = `${title} ${title} ${description.slice(0, 900)}`;

  // Strong German job title marker
  if (/\([mwfd]\/[mwfd]\/[mwfd]\)/i.test(title)) return "de";

  const scores: Record<JobLanguage, number> = { en: 0, de: 0, fr: 0, es: 0, nl: 0 };
  for (const lang of Object.keys(LANG_STOPWORDS) as JobLanguage[]) {
    for (const re of LANG_STOPWORDS[lang]) {
      const m = sample.match(re);
      scores[lang] += m ? m.length : 0;
    }
  }

  let best: JobLanguage = "en";
  let bestScore = scores.en;
  for (const lang of ["de", "fr", "es", "nl"] as JobLanguage[]) {
    // Require clear lead over English so technical loanwords don't misclassify.
    if (scores[lang] >= 4 && scores[lang] > bestScore * 1.15) {
      best = lang;
      bestScore = scores[lang];
    }
  }
  return best;
}
