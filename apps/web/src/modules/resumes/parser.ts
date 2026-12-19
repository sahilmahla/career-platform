import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ResumeFact {
  id: string;
  section: "experience" | "projects" | "education" | "other";
  text: string;
}

export interface StructuredResume {
  contactLine: string;
  summary: string;
  skills: string[];
  bullets: ResumeFact[];
  education: string[];
  rawText: string;
}

export type ResumeFileKind = "pdf" | "docx" | "txt";

export function detectResumeFileKind(filename: string, buffer: Buffer): ResumeFileKind | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF" ? "pdf" : null;
  }
  if (lower.endsWith(".docx")) {
    // DOCX files are ZIP archives starting with PK\x03\x04
    return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b ? "docx" : null;
  }
  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return "txt";
  }
  return null;
}

export async function extractTextFromResumeBuffer(
  buffer: Buffer,
  kind: ResumeFileKind,
): Promise<string> {
  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.length > MAX_RESUME_BYTES) {
    throw new Error("File exceeds the 5 MB upload limit.");
  }

  if (kind === "txt") {
    return buffer.toString("utf8").trim();
  }

  if (kind === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  // PDF extraction using unpdf
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return (Array.isArray(text) ? text.join("\n") : text).trim();
}

export function parseStructuredResume(rawText: string): StructuredResume {
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let currentSection: "header" | "summary" | "experience" | "projects" | "skills" | "education" =
    "header";

  const headerLines: string[] = [];
  const summaryLines: string[] = [];
  const skillLines: string[] = [];
  const educationLines: string[] = [];
  const bullets: ResumeFact[] = [];
  let factCounter = 0;

  for (const line of lines) {
    const heading = line.replace(/[:\-_]+$/, "").trim().toLowerCase();
    if (/^(summary|profile|objective|about)$/.test(heading)) {
      currentSection = "summary";
      continue;
    }
    if (/^(experience|work experience|employment|work history)$/.test(heading)) {
      currentSection = "experience";
      continue;
    }
    if (/^(projects|selected projects)$/.test(heading)) {
      currentSection = "projects";
      continue;
    }
    if (/^(skills|technical skills|technologies|tech stack|tools)$/.test(heading)) {
      currentSection = "skills";
      continue;
    }
    if (/^(education|academic background)$/.test(heading)) {
      currentSection = "education";
      continue;
    }

    const cleanedBullet = line.replace(/^([•·\-*]|\d+[.)])\s+/, "").trim();

    switch (currentSection) {
      case "header":
        headerLines.push(line);
        break;
      case "summary":
        summaryLines.push(cleanedBullet);
        break;
      case "skills":
        skillLines.push(cleanedBullet);
        break;
      case "education":
        educationLines.push(cleanedBullet);
        break;
      case "experience":
      case "projects":
        if (cleanedBullet.length >= 8) {
          factCounter += 1;
          bullets.push({
            id: `fact-${factCounter}`,
            section: currentSection,
            text: cleanedBullet,
          });
        }
        break;
    }
  }

  // Fallback if no section headers were recognized: treat bullet-like lines as facts.
  if (bullets.length === 0) {
    for (const line of lines) {
      if (/^[•·\-*]\s+/.test(line)) {
        factCounter += 1;
        bullets.push({
          id: `fact-${factCounter}`,
          section: "other",
          text: line.replace(/^[•·\-*]\s+/, "").trim(),
        });
      }
    }
  }

  const skills = [...new Set(
    skillLines
      .join(", ")
      .split(/[,|•·;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 40),
  )];

  return {
    contactLine: headerLines.slice(0, 3).join(" · "),
    summary: summaryLines.join(" ").trim(),
    skills,
    bullets,
    education: educationLines,
    rawText: rawText.trim(),
  };
}
