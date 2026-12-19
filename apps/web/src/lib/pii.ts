/**
 * Redacts obvious PII (emails, phone numbers, URLs) before sending resume text
 * to any external LLM API, and restores placeholders locally afterward.
 * This reduces privacy exposure even when using commercial zero-training APIs.
 */
export interface RedactionResult {
  redactedText: string;
  map: Record<string, string>;
  count: number;
}

const PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "EMAIL", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  {
    label: "URL",
    regex: /\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi,
  },
  {
    label: "PHONE",
    regex: /(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}(?!\w)/g,
  },
];

export function redactPii(text: string): RedactionResult {
  const map: Record<string, string> = {};
  let counter = 0;
  let redactedText = text;

  for (const { label, regex } of PATTERNS) {
    redactedText = redactedText.replace(regex, (match) => {
      counter += 1;
      const token = `[${label}_${counter}]`;
      map[token] = match;
      return token;
    });
  }

  return { redactedText, map, count: counter };
}

export function restorePii(text: string, map: Record<string, string>): string {
  let restored = text;
  for (const [token, original] of Object.entries(map)) {
    restored = restored.replaceAll(token, original);
  }
  return restored;
}
