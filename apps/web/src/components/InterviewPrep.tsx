"use client";

import { ArrowRight, BookOpen, CheckCircle2, Clock, Download, MessageSquare, Mic, MicOff, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { checkNumericLimit, getLocalUsage, incrementLocalUsage } from "@/modules/billing/entitlements";
import type { AnswerFeedback, InterviewQuestion } from "@/modules/interview/generator";

type Readiness = "todo" | "practicing" | "ready";

interface StarStory {
  id: string;
  title: string;
  theme: "Leadership" | "Conflict" | "Failure" | "Scale & Impact" | "Ambiguity" | "Ownership";
  situation: string;
  task: string;
  action: string;
  result: string;
}

const STORY_KEY = "cp_interview_story_bank";
const READINESS_KEY = "cp_interview_readiness";

const CATEGORY_STYLES: Record<InterviewQuestion["category"], string> = {
  technical: "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]",
  gap: "border-amber-200 bg-amber-50 text-amber-900",
  architecture: "border-[#cfcec6] bg-[#f2f2ee] text-[#111110]",
  behavioral: "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57]",
};

const QUESTIONS_TO_ASK = [
  "What does a genuinely strong first 90 days look like in this role?",
  "What is the biggest bottleneck the team is wrestling with right now?",
  "How does the team measure success — speed, reliability, revenue, or user adoption?",
  "What made the last hire in this role succeed quickly?",
  "How are technical or product disagreements resolved day-to-day?",
  "What are the next steps and decision timeline after this conversation?",
];

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

const STORY_THEMES: StarStory["theme"][] = [
  "Leadership", "Conflict", "Failure", "Scale & Impact", "Ambiguity", "Ownership",
];

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function InterviewPrep() {
  const { entitlements, bumpUsage, openUpgradeModal } = useAuth();
  const [tab, setTab] = useState<"mock" | "stories" | "ask">("mock");
  const [roleTitle, setRoleTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, AnswerFeedback>>({});
  const [readiness, setReadiness] = useState<Record<string, Readiness>>({});
  const [stories, setStories] = useState<StarStory[]>([]);
  const [storyDraft, setStoryDraft] = useState<Omit<StarStory, "id">>({
    title: "",
    theme: "Scale & Impact",
    situation: "",
    task: "",
    action: "",
    result: "",
  });

  // Countdown timer
  const [timerSec, setTimerSec] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  // Voice dictation (100% browser Web Speech API — zero audio sent to servers)
  const [listening, setListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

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
      const savedStories = localStorage.getItem(STORY_KEY);
      if (savedStories) setStories(JSON.parse(savedStories) as StarStory[]);
      const savedReady = localStorage.getItem(READINESS_KEY);
      if (savedReady) setReadiness(JSON.parse(savedReady) as Record<string, Readiness>);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSec <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setTimeout(() => setTimerSec((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timerRunning, timerSec]);

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quota = checkNumericLimit(
      entitlements.interviewSessionsPerMonth,
      getLocalUsage("interview_sessions"),
    );
    if (!quota.allowed) {
      openUpgradeModal(
        `You used all ${quota.limit} free mock interview rounds this month. Upgrade for unlimited rounds.`,
      );
      return;
    }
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
      incrementLocalUsage("interview_sessions");
      bumpUsage();
    } catch {
      setError("Network error while generating questions.");
    } finally {
      setLoading(false);
    }
  }

  async function evaluateActive(question: InterviewQuestion) {
    const answer = answers[question.id] ?? "";
    if (answer.trim().length < 15) {
      setError("Write or dictate at least 15 characters before requesting feedback.");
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
          targetKeyword:
            question.category === "technical" || question.category === "gap" ? question.focus : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not evaluate answer.");
        return;
      }
      const fb = data.feedback as AnswerFeedback;
      setFeedbacks((prev) => ({ ...prev, [question.id]: fb }));
      if (fb.score >= 75) setReadinessFor(question.id, "ready");
      else setReadinessFor(question.id, "practicing");
    } catch {
      setError("Network error while evaluating answer.");
    } finally {
      setEvaluating(false);
    }
  }

  function setReadinessFor(qId: string, state: Readiness) {
    setReadiness((prev) => {
      const next = { ...prev, [qId]: state };
      try { localStorage.setItem(READINESS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function toggleDictation(qId: string) {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechNotice("Voice dictation is not supported in this browser (try Chrome/Edge).");
      return;
    }
    setSpeechNotice(null);
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (ev) => {
      const chunks: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        const entry = ev.results[i];
        if (entry?.[0]?.transcript) chunks.push(entry[0].transcript);
      }
      const transcript = chunks.join(" ").trim();
      if (transcript) {
        setAnswers((prev) => ({ ...prev, [qId]: `${prev[qId] ?? ""}${prev[qId] ? " " : ""}${transcript}` }));
      }
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  function saveStory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!storyDraft.title.trim()) return;
    const item: StarStory = { ...storyDraft, id: `story-${Date.now()}` };
    const next = [item, ...stories];
    setStories(next);
    try { localStorage.setItem(STORY_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setStoryDraft({ title: "", theme: "Scale & Impact", situation: "", task: "", action: "", result: "" });
  }

  function deleteStory(id: string) {
    const next = stories.filter((s) => s.id !== id);
    setStories(next);
    try { localStorage.setItem(STORY_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  function exportStoriesJson() {
    const blob = new Blob([JSON.stringify({ stories, feedbacks }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "interview-prep-bank.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeQuestion = questions.find((q) => q.id === activeId) ?? questions[0] ?? null;
  const activeFeedback = activeQuestion ? feedbacks[activeQuestion.id] : undefined;
  const readyCount = questions.filter((q) => readiness[q.id] === "ready").length;
  const formattedTime = `${Math.floor(timerSec / 60)}:${String(timerSec % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      {/* Mode tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          {([
            ["mock", "Mock Deck & Timer"],
            ["stories", `STAR Story Bank (${stories.length})`],
            ["ask", "Questions to Ask"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-[4px] px-3 py-1.5 ${tab === key ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={exportStoriesJson}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
        >
          <Download className="h-3.5 w-3.5" />
          Export prep JSON
        </button>
      </div>

      {tab === "mock" && (
        <>
          <form onSubmit={generate} className="panel space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Role-specific mock deck · Timer · Voice dictation · STAR rubric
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

            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Target role title (e.g. Senior Backend Engineer)"
              className={INPUT_CLS}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <textarea
                required
                minLength={30}
                rows={5}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job posting to generate targeted technical, gap, and behavioral questions..."
                className={INPUT_CLS}
              />
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Optional resume text (auto-loaded from ATS / Resume Studio)..."
                className={INPUT_CLS}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
            >
              {loading ? "Generating..." : "Generate interview deck"}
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
              <div className="space-y-2 lg:col-span-5">
                <div className="flex items-center justify-between px-1 font-mono text-[11px] text-[#5c5c57]">
                  <span>Readiness progress</span>
                  <span className="tabular-nums">{readyCount}/{questions.length} ready</span>
                </div>
                <div className="panel divide-y divide-[#e2e1dc] overflow-hidden">
                  {questions.map((q, i) => {
                    const selected = q.id === activeQuestion.id;
                    const fb = feedbacks[q.id];
                    const state = readiness[q.id] ?? "todo";
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveId(q.id)}
                        className={`block w-full p-4 text-left transition ${selected ? "bg-[#eef3f0]" : "bg-white hover:bg-[#fafaf8]"}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${CATEGORY_STYLES[q.category]}`}>
                            {q.category} · {q.focus}
                          </span>
                          <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
                            {fb ? `${fb.score}/100` : state === "ready" ? "READY" : `#${i + 1}`}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-[13px] font-medium text-[#111110]">{q.prompt}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="panel space-y-4 p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase ${CATEGORY_STYLES[activeQuestion.category]}`}>
                    <MessageSquare className="h-3 w-3" />
                    {activeQuestion.category} · {activeQuestion.focus}
                  </span>
                  <select
                    value={readiness[activeQuestion.id] ?? "todo"}
                    onChange={(e) => setReadinessFor(activeQuestion.id, e.target.value as Readiness)}
                    className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-[11px] text-[#111110]"
                  >
                    <option value="todo">Status: Not started</option>
                    <option value="practicing">Status: Practicing</option>
                    <option value="ready">Status: Ready</option>
                  </select>
                </div>

                <h2 className="font-serif text-2xl leading-snug text-[#111110]">{activeQuestion.prompt}</h2>
                <p className="text-xs text-[#5c5c57]"><strong className="text-[#111110]">Tip:</strong> {activeQuestion.tip}</p>

                {/* Timer + voice bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-[#163a2e]" />
                    <span className={`font-mono font-semibold tabular-nums ${timerSec <= 15 ? "text-rose-700" : "text-[#111110]"}`}>
                      {formattedTime}
                    </span>
                    <button type="button" onClick={() => setTimerRunning((r) => !r)} className="rounded border border-[#e2e1dc] bg-white px-2 py-0.5 text-[11px]">
                      {timerRunning ? "Pause" : "Start"}
                    </button>
                    {([90, 120, 180] as const).map((sec) => (
                      <button key={sec} type="button" onClick={() => { setTimerRunning(false); setTimerSec(sec); }} className="rounded px-1.5 py-0.5 font-mono text-[10px] text-[#5c5c57] hover:bg-white">
                        {sec === 90 ? "90s" : `${sec / 60}m`}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDictation(activeQuestion.id)}
                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium ${listening ? "bg-rose-700 text-white" : "border border-[#e2e1dc] bg-white text-[#111110]"}`}
                  >
                    {listening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                    {listening ? "Stop mic" : "Dictate (local)"}
                  </button>
                </div>
                {speechNotice && <p className="text-[11px] text-amber-800">{speechNotice}</p>}

                <textarea
                  rows={6}
                  value={answers[activeQuestion.id] ?? ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [activeQuestion.id]: e.target.value }))}
                  placeholder={"Situation: ...\nTask: ...\nAction: I designed / built / tested...\nResult: ..."}
                  className={INPUT_CLS}
                />

                <button
                  type="button"
                  onClick={() => void evaluateActive(activeQuestion)}
                  disabled={evaluating}
                  className="rounded-md bg-[#111110] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#2a2a28] disabled:opacity-60"
                >
                  {evaluating ? "Evaluating..." : "Score my answer"}
                </button>

                {activeFeedback && (
                  <div className="space-y-4 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-[#111110]">
                        <span>
                          Answer Readiness: <span className="font-mono text-[#163a2e] tabular-nums">{activeFeedback.score}/100</span>
                        </span>
                        {activeFeedback.label && (
                          <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            activeFeedback.score >= 75
                              ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]"
                              : activeFeedback.score >= 45
                                ? "border-amber-600/30 bg-amber-50 text-amber-900"
                                : "border-rose-200 bg-rose-50 text-rose-800"
                          }`}>
                            {activeFeedback.label}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">{activeFeedback.wordCount} words</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(["situation", "task", "action", "result"] as const).map((beat) => {
                        const ok = activeFeedback.starCoverage[beat];
                        return (
                          <div key={beat} className={`select-none rounded border px-3 py-1.5 text-center font-mono text-[11px] font-medium uppercase ${ok ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]" : "border-[#e2e1dc] bg-white text-[#8c8c85]"}`}>
                            {ok ? "✓ " : "○ "}{beat}
                          </div>
                        );
                      })}
                    </div>
                    {activeFeedback.strengths.length > 0 && (
                      <ul className="space-y-1 text-xs text-[#163a2e]">
                        {activeFeedback.strengths.map((s) => (
                          <li key={s} className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />{s}</li>
                        ))}
                      </ul>
                    )}
                    {activeFeedback.improvements.length > 0 && (
                      <ul className="list-disc space-y-1 pl-5 text-xs text-[#5c5c57]">
                        {activeFeedback.improvements.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {tab === "stories" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={saveStory} className="panel space-y-3 p-5 lg:col-span-5">
            <h2 className="font-serif text-xl text-[#111110]">Add reusable STAR story</h2>
            <p className="text-xs text-[#5c5c57]">Prep 5–8 core stories once and reuse them across every interview loop (stored in browser).</p>
            <input required value={storyDraft.title} onChange={(e) => setStoryDraft((p) => ({ ...p, title: e.target.value }))} placeholder="Story title (e.g. Cut checkout latency 42%)" className={INPUT_CLS} />
            <select value={storyDraft.theme} onChange={(e) => setStoryDraft((p) => ({ ...p, theme: e.target.value as StarStory["theme"] }))} className={INPUT_CLS}>
              {STORY_THEMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <textarea rows={2} value={storyDraft.situation} onChange={(e) => setStoryDraft((p) => ({ ...p, situation: e.target.value }))} placeholder="Situation..." className={INPUT_CLS} />
            <textarea rows={2} value={storyDraft.task} onChange={(e) => setStoryDraft((p) => ({ ...p, task: e.target.value }))} placeholder="Task..." className={INPUT_CLS} />
            <textarea rows={2} value={storyDraft.action} onChange={(e) => setStoryDraft((p) => ({ ...p, action: e.target.value }))} placeholder="Action (use 'I', not vague 'we')..." className={INPUT_CLS} />
            <textarea rows={2} value={storyDraft.result} onChange={(e) => setStoryDraft((p) => ({ ...p, result: e.target.value }))} placeholder="Result (real outcome)..." className={INPUT_CLS} />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]">
              <Plus className="h-3.5 w-3.5" /> Save story
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {stories.length === 0 ? (
              <div className="panel p-8 text-center text-xs text-[#5c5c57]">
                <BookOpen className="mx-auto mb-2 h-5 w-5 text-[#8c8c85]" />
                No stories saved yet. Add your best 5–8 achievements on the left.
              </div>
            ) : (
              stories.map((s) => (
                <article key={s.id} className="panel space-y-2 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#163a2e]">
                        {s.theme}
                      </span>
                      <h3 className="mt-1.5 text-[15px] font-semibold text-[#111110]">{s.title}</h3>
                    </div>
                    <button type="button" onClick={() => deleteStory(s.id)} className="p-1 text-[#8c8c85] hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <dl className="grid gap-2 text-xs text-[#3a3a36] sm:grid-cols-2">
                    {s.situation && <div><dt className="font-mono text-[10px] uppercase text-[#8c8c85]">Situation</dt><dd>{s.situation}</dd></div>}
                    {s.task && <div><dt className="font-mono text-[10px] uppercase text-[#8c8c85]">Task</dt><dd>{s.task}</dd></div>}
                    {s.action && <div><dt className="font-mono text-[10px] uppercase text-[#8c8c85]">Action</dt><dd>{s.action}</dd></div>}
                    {s.result && <div><dt className="font-mono text-[10px] uppercase text-[#8c8c85]">Result</dt><dd>{s.result}</dd></div>}
                  </dl>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "ask" && (
        <div className="panel space-y-3 p-6">
          <h2 className="font-serif text-2xl text-[#111110]">Smart questions to ask your interviewer</h2>
          <p className="text-xs text-[#5c5c57]">Strong candidates interview the team back. Pick 2–3 before every call:</p>
          <ul className="divide-y divide-[#e2e1dc]">
            {QUESTIONS_TO_ASK.map((q) => (
              <li key={q} className="flex items-start gap-2.5 py-3 text-[13px] text-[#111110]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#163a2e]" />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
