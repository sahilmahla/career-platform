"use client";

import { ArrowRight, CheckCircle2, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import type { AnswerFeedback, InterviewQuestion } from "@/modules/interview/generator";

const CATEGORY_STYLES: Record<InterviewQuestion["category"], string> = {
  technical: "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]",
  gap: "border-amber-200 bg-amber-50 text-amber-900",
  architecture: "border-[#cfcec6] bg-[#f2f2ee] text-[#111110]",
  behavioral: "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57]",
};

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function InterviewPrep() {
  const [roleTitle, setRoleTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, AnswerFeedback>>({});
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedResume = localStorage.getItem("cp_resume_draft");
      if (savedResume) setResumeText(savedResume);
      const savedJob = sessionStorage.getItem("cp_selected_job");
      if (savedJob) {
        const parsed = JSON.parse(savedJob) as { title?: string; descriptionText?: string };
        if (parsed.title) setRoleTitle(parsed.title);
        if (parsed.descriptionText) setJobDescription(parsed.descriptionText);
      }
    } catch {
      // ignore
    }
  }, []);

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          roleTitle: roleTitle || "Target Role",
          jobDescription,
          resumeText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not generate questions.");
        return;
      }
      const list = (data.questions ?? []) as InterviewQuestion[];
      setQuestions(list);
      setActiveId(list[0]?.id ?? null);
    } catch {
      setError("Network error while generating questions.");
    } finally {
      setLoading(false);
    }
  }

  async function evaluateActive(question: InterviewQuestion) {
    const answer = answers[question.id] ?? "";
    if (answer.trim().length < 15) {
      setError("Write at least 15 characters in your answer before requesting feedback.");
      return;
    }
    setError(null);
    setEvaluating(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          answer,
          targetKeyword: question.category === "technical" || question.category === "gap" ? question.focus : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not evaluate answer.");
        return;
      }
      setFeedbacks((prev) => ({ ...prev, [question.id]: data.feedback as AnswerFeedback }));
    } catch {
      setError("Network error while evaluating answer.");
    } finally {
      setEvaluating(false);
    }
  }

  const activeQuestion = questions.find((q) => q.id === activeId) ?? questions[0] ?? null;
  const activeFeedback = activeQuestion ? feedbacks[activeQuestion.id] : undefined;

  return (
    <div className="space-y-6">
      <form onSubmit={generate} className="panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Role-specific mock deck · STAR rubric evaluator
          </span>
          <button
            type="button"
            onClick={() => {
              setRoleTitle("Senior Backend Engineer");
              setJobDescription(
                "Build reliable Go and PostgreSQL REST APIs with Docker, Redis caching, CI/CD pipelines via GitHub Actions, unit testing, and cloud security.",
              );
            }}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Load sample role
          </button>
        </div>

        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Target role title
          </span>
          <input
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g. Senior Backend Engineer"
            className={INPUT_CLS}
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Job description
            </span>
            <textarea
              required
              minLength={30}
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job posting to generate targeted technical, gap, and behavioral questions..."
              className={INPUT_CLS}
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Your resume text (optional)
            </span>
            <textarea
              rows={6}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Auto-loaded if you ran an ATS check or edited Resume Studio..."
              className={INPUT_CLS}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
        >
          {loading ? "Generating questions..." : "Generate interview deck"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          {error}
        </p>
      )}

      {questions.length > 0 && activeQuestion && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="panel divide-y divide-[#e2e1dc] overflow-hidden lg:col-span-5">
            {questions.map((q, i) => {
              const selected = q.id === activeQuestion.id;
              const fb = feedbacks[q.id];
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveId(q.id)}
                  className={`block w-full p-4 text-left transition ${
                    selected ? "bg-[#eef3f0]" : "bg-white hover:bg-[#fafaf8]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${CATEGORY_STYLES[q.category]}`}
                    >
                      {q.category} · {q.focus}
                    </span>
                    {fb ? (
                      <span className="font-mono text-xs font-semibold text-[#163a2e] tabular-nums">
                        {fb.score}/100
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-[#8c8c85] tabular-nums">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] font-medium text-[#111110]">{q.prompt}</p>
                </button>
              );
            })}
          </div>

          <div className="panel space-y-5 p-6 lg:col-span-7">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase ${CATEGORY_STYLES[activeQuestion.category]}`}
              >
                <MessageSquare className="h-3 w-3" />
                {activeQuestion.category} · {activeQuestion.focus}
              </span>
              <h2 className="mt-3 font-serif text-2xl leading-snug text-[#111110]">
                {activeQuestion.prompt}
              </h2>
              <p className="mt-2 text-xs text-[#5c5c57]">
                <strong className="text-[#111110]">Tip:</strong> {activeQuestion.tip}
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Practice answer (STAR structure)
              </span>
              <textarea
                rows={7}
                value={answers[activeQuestion.id] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [activeQuestion.id]: e.target.value }))
                }
                placeholder={"Situation: ...\nTask: ...\nAction: I designed / built / tested...\nResult: ..."}
                className={INPUT_CLS}
              />
            </label>

            <button
              type="button"
              onClick={() => void evaluateActive(activeQuestion)}
              disabled={evaluating}
              className="rounded-md bg-[#111110] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#2a2a28] disabled:opacity-60"
            >
              {evaluating ? "Evaluating..." : "Score my answer"}
            </button>

            {activeFeedback && (
              <div className="space-y-4 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[#111110]">
                    Answer Readiness:{" "}
                    <span className="font-mono text-[#163a2e] tabular-nums">{activeFeedback.score}/100</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
                    {activeFeedback.wordCount} words
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["situation", "task", "action", "result"] as const).map((beat) => {
                    const ok = activeFeedback.starCoverage[beat];
                    return (
                      <div
                        key={beat}
                        className={`rounded border px-3 py-1.5 text-center font-mono text-[11px] font-medium uppercase ${
                          ok
                            ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]"
                            : "border-[#e2e1dc] bg-white text-[#8c8c85]"
                        }`}
                      >
                        {ok ? "✓ " : "○ "}
                        {beat}
                      </div>
                    );
                  })}
                </div>

                {activeFeedback.strengths.length > 0 && (
                  <ul className="space-y-1 text-xs text-[#163a2e]">
                    {activeFeedback.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                )}

                {activeFeedback.improvements.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#111110]">How to sharpen it:</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-[#5c5c57]">
                      {activeFeedback.improvements.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
