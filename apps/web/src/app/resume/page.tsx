import { ResumeStudio } from "@/components/ResumeStudio";

export default function ResumePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10 print:p-0">
      <div className="mb-8 print:hidden">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Resume Studio</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Upload an existing PDF/DOCX/TXT resume or edit directly. Export clean, single-column,
          selectable-text PDFs designed for ATS parsers.
        </p>
      </div>
      <ResumeStudio />
    </main>
  );
}
