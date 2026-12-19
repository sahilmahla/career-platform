import { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";

const exportSchema = z.object({
  contactLine: z.string().max(400),
  summary: z.string().max(3000).default(""),
  skills: z.array(z.string().max(80)).max(80).default([]),
  bullets: z
    .array(
      z.object({
        text: z.string().max(1000),
      }),
    )
    .max(60)
    .default([]),
  education: z.array(z.string().max(300)).max(20).default([]),
  template: z.enum(["classic", "modern", "executive"]).default("classic"),
  filename: z.string().max(80).default("resume"),
});

function headingParagraph(text: string, template: "classic" | "modern" | "executive") {
  const accentColor = template === "modern" ? "0F766E" : "0F172A";
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 80 },
    border: {
      bottom: {
        style: BorderStyle.SINGLE,
        size: template === "modern" ? 8 : 4,
        color: accentColor,
      },
    },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        size: 20,
        color: accentColor,
        font: template === "classic" ? "Georgia" : "Calibri",
      }),
    ],
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid resume data.", 400);
  }

  const { contactLine, summary, skills, bullets, education, template, filename } = parsed.data;
  const font = template === "classic" ? "Georgia" : "Calibri";
  const children: Paragraph[] = [
    new Paragraph({
      alignment: template === "classic" ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 140 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: template === "modern" ? 12 : 6,
          color: template === "modern" ? "0F766E" : "0F172A",
        },
      },
      children: [
        new TextRun({
          text: contactLine,
          bold: true,
          size: 22,
          font,
          color: "0F172A",
        }),
      ],
    }),
  ];

  if (summary.trim()) {
    children.push(
      headingParagraph("Summary", template),
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: summary.trim(), size: 21, font, color: "1E293B" })],
      }),
    );
  }

  const cleanBullets = bullets.map((b) => b.text.trim()).filter(Boolean);
  if (cleanBullets.length > 0) {
    children.push(headingParagraph("Experience & Impact", template));
    for (const text of cleanBullets) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [new TextRun({ text, size: 21, font, color: "1E293B" })],
        }),
      );
    }
  }

  const cleanSkills = skills.map((s) => s.trim()).filter(Boolean);
  if (cleanSkills.length > 0) {
    children.push(
      headingParagraph("Technical Skills", template),
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: cleanSkills.join("  ·  "), size: 20, font, color: "1E293B" })],
      }),
    );
  }

  const cleanEdu = education.map((e) => e.trim()).filter(Boolean);
  if (cleanEdu.length > 0) {
    children.push(headingParagraph("Education", template));
    for (const edu of cleanEdu) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [new TextRun({ text: edu, size: 21, font, color: "1E293B" })],
        }),
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const safeName = filename.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "resume";

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${safeName}.docx"`,
    },
  });
}
