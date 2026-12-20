import { BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

export interface ResumeDocumentModel {
  id: string;
  versionName: string;
  fullName: string;
  headline: string;
  contactLine: string;
  summary: string;
  experience: Array<{
    id: string;
    role: string;
    company: string;
    location: string;
    dates: string;
    bullets: string[];
  }>;
  projects: Array<{
    id: string;
    name: string;
    link: string;
    bullets: string[];
  }>;
  skillGroups: Array<{
    id: string;
    label: string;
    items: string[];
  }>;
  education: Array<{
    id: string;
    degree: string;
    school: string;
    year: string;
  }>;
  certifications: string[];
  languages: string[];
}

export async function exportResumeDocxInBrowser(
  model: ResumeDocumentModel,
  pageSize: "letter" | "a4",
  accentHex = "#163a2e",
): Promise<Blob> {
  const accent = accentHex.replace("#", "").toUpperCase() || "163A2E";
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      children: [new TextRun({ text: model.fullName || "Candidate Name", bold: true, size: 36, color: "111110" })],
      heading: HeadingLevel.TITLE,
      spacing: { after: 60 },
    }),
  );
  if (model.headline) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: model.headline, bold: true, size: 22, color: accent })],
        spacing: { after: 60 },
      }),
    );
  }
  if (model.contactLine) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: model.contactLine, size: 18, color: "5C5C57" })],
        border: { bottom: { color: accent, space: 6, style: BorderStyle.SINGLE, size: 12 } },
        spacing: { after: 180 },
      }),
    );
  }

  const pushHeading = (title: string) =>
    children.push(
      new Paragraph({
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 19, color: accent })],
        border: { bottom: { color: "D5D4CC", space: 3, style: BorderStyle.SINGLE, size: 6 } },
        spacing: { before: 160, after: 80 },
      }),
    );

  if (model.summary.trim()) {
    pushHeading("Summary");
    children.push(new Paragraph({ text: model.summary.trim(), spacing: { after: 80 } }));
  }

  if (model.experience.length > 0) {
    pushHeading("Experience");
    for (const exp of model.experience) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${exp.role}${exp.company ? ` — ${exp.company}` : ""}`, bold: true, size: 21 }),
            new TextRun({
              text: `${exp.location || exp.dates ? `   |   ${[exp.location, exp.dates].filter(Boolean).join(" · ")}` : ""}`,
              color: "5C5C57",
              size: 18,
            }),
          ],
          spacing: { before: 80, after: 40 },
        }),
      );
      for (const b of exp.bullets.filter((line) => line.trim())) {
        children.push(
          new Paragraph({
            text: b.trim(),
            bullet: { level: 0 },
            spacing: { after: 30 },
          }),
        );
      }
    }
  }

  if (model.projects.length > 0) {
    pushHeading("Projects");
    for (const proj of model.projects) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: proj.name, bold: true, size: 21 }),
            ...(proj.link ? [new TextRun({ text: `  (${proj.link})`, color: "5C5C57", size: 18 })] : []),
          ],
          spacing: { before: 80, after: 40 },
        }),
      );
      for (const b of proj.bullets.filter((line) => line.trim())) {
        children.push(new Paragraph({ text: b.trim(), bullet: { level: 0 }, spacing: { after: 30 } }));
      }
    }
  }

  if (model.skillGroups.length > 0) {
    pushHeading("Skills");
    for (const grp of model.skillGroups) {
      if (grp.items.length === 0) continue;
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${grp.label}: `, bold: true }),
            new TextRun({ text: grp.items.join(", ") }),
          ],
          spacing: { after: 40 },
        }),
      );
    }
  }

  if (model.education.length > 0) {
    pushHeading("Education");
    for (const edu of model.education) {
      children.push(
        new Paragraph({
          text: [edu.degree, edu.school, edu.year].filter(Boolean).join(" — "),
          spacing: { after: 40 },
        }),
      );
    }
  }

  if (model.certifications.filter(Boolean).length > 0) {
    pushHeading("Certifications");
    children.push(new Paragraph({ text: model.certifications.filter(Boolean).join(" · ") }));
  }

  if (model.languages.filter(Boolean).length > 0) {
    pushHeading("Languages");
    children.push(new Paragraph({ text: model.languages.filter(Boolean).join(" · ") }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: pageSize === "a4" ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 },
            margin: { top: 680, bottom: 680, left: 680, right: 680 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}
