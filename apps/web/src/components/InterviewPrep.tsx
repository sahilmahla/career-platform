"use client";

import { ArrowRight, CheckCircle2, MessageSquare, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { AnswerFeedback, InterviewQuestion } from "@/modules/interview/generator";

const CATEGORY_STYLES: Record<InterviewQuestion["category"], string> = {
  technical: "bg-teal-50 text-teal-800 ring-teal-200",
  gap: "bg-amber-50 text-amber-800 ring-amber-200",
  architecture: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  behavioral: "bg-slate-100 text-slate-800 ring-slate-200",
};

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
    <div className="space-y-8">
      <form onSubmit={generate} className="card-elevated space-y-4 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Role-specific mock Q&amp;A + STAR evaluator
          </div>
          <button
            type="button"
            onClick={() => {
              setRoleTitle("Senior Backend Engineer");
              setJobDescription(
                "Build reliable Go and PostgreSQL REST APIs with Docker, Redis caching, CI/CD pipelines via GitHub Actions, unit testing, and cloud security.",
              );
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Load sample role
          </button>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Target role title</span>
          <input
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g. Senior Backend Engineer"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-800">Job description</span>
            <textarea
              required
              minLength={30}
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job posting to generate targeted technical, gap, and behavioral questions..."
              className="w-full rounded-2xl border border-slate-300 p-3 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-800">
              Your resume text (optional — highlights gap questions)
            </span>
            <textarea
              rows={6}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Auto-loaded if you ran an ATS check or edited Resume Studio..."
              className="w-full rounded-2xl border border-slate-300 p-3 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? "Generating questions..." : "Generate interview deck"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      {questions.length > 0 && activeQuestion && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {questions.map((q, i) => {
              const selected = q.id === activeQuestion.id;
              const fb = feedbacks[q.id];
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveId(q.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    selected
                      ? "border-teal-600 bg-teal-50/50 shadow-xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${CATEGORY_STYLES[q.category]}`}
                    >
                      {q.category} · {q.focus}
                    </span>
                    {fb ? (
                      <span className="font-mono text-xs font-bold text-teal-800">{fb.score}/100</span>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-400">#{i + 1}</span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-900">{q.prompt}</p>
                </button>
              );
            })}
          </div>

          <div className="card-elevated space-y-5 rounded-3xl p-6 lg:col-span-7">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ${CATEGORY_STYLES[activeQuestion.category]}`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {activeQuestion.category} · {activeQuestion.focus}
              </span>
              <h2 className="mt-3 text-xl font-bold leading-snug text-slate-900">
                {activeQuestion.prompt}
              </h2>
              <p className="mt-2 text-xs text-slate-600">
                <strong>Tip:</strong> {activeQuestion.tip}
              </p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Your practice answer (STAR structure)
              </span>
              <textarea
                rows={7}
                value={answers[activeQuestion.id] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [activeQuestion.id]: e.target.value }))
                }
                placeholder="Situation: ...\nTask: ...\nAction: I designed / built / tested...\nResult: ..."
                className="w-full rounded-2xl border border-slate-300 p-3.5 text-sm leading-relaxed outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
              />
            </label>

            <button
              type="button"
              onClick={() => void evaluateActive(activeQuestion)}
              disabled={evaluating}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {evaluating ? "Evaluating..." : "Score my answer"}
            </button>

            {activeFeedback && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Answer Readiness:{" "}
                    <span className="font-mono text-teal-700">{activeFeedback.score}/100</span>
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    {activeFeedback.wordCount} words
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["situation", "task", "action", "result"] as const).map((beat) => {
                    const ok = activeFeedback.starCoverage[beat];
                    return (
                      <div
                        key={beat}
                        className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold capitalize ${
                          ok
                            ? "border-teal-200 bg-teal-50 text-teal-800"
                            : "border-slate-200 bg-white text-slate-400"
                        }`}
                      >
                        {ok ? "✓ " : "○ "}
                        {beat}
                      </div>
                    );
                  })}
                </div>

                {activeFeedback.strengths.length > 0 && (
                  <ul className="space-y-1 text-xs text-teal-900">
                    {activeFeedback.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                        {s}
                      </li>
                    ))}
                  </ul>
                )}

                {activeFeedback.improvements.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-800">How to sharpen it:</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">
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
