import { extractJobKeywords } from "@/modules/ats/analyzer";

export interface InterviewQuestion {
  id: string;
  category: "technical" | "behavioral" | "architecture" | "gap";
  prompt: string;
  focus: string;
  tip: string;
}

export interface AnswerFeedback {
  score: number;
  label: "Needs a real answer" | "Needs depth" | "Solid start" | "Interview-ready";
  strengths: string[];
  improvements: string[];
  starCoverage: {
    situation: boolean;
    task: boolean;
    action: boolean;
    result: boolean;
  };
  wordCount: number;
}

const TECH_TEMPLATES: Array<(skill: string) => { prompt: string; tip: string }> = [
  (skill) => ({
    prompt: `Walk through a real problem you solved with ${skill}. What alternatives did you consider, and why did you choose your final approach?`,
    tip: "State the constraint, one alternative you rejected, and how you verified the result.",
  }),
  (skill) => ({
    prompt: `What is the trickiest bug, bottleneck, or failure mode you have hit with ${skill} — and how did you diagnose it?`,
    tip: "Show your debugging sequence (signals checked → hypothesis → fix → safeguard).",
  }),
  (skill) => ({
    prompt: `If a junior teammate asked what mistakes to avoid when shipping ${skill} in production, what three things would you warn them about?`,
    tip: "Concrete lessons from real mistakes beat textbook definitions every time.",
  }),
  (skill) => ({
    prompt: `How do you test, monitor, or measure success when building with ${skill}?`,
    tip: "Mention automated checks, edge cases, and the metric that proves it actually works.",
  }),
];

function isGibberishOrTooShort(words: string[]): boolean {
  if (words.length < 6) return true;
  let nonsenseCount = 0;
  for (const raw of words) {
    const w = raw.toLowerCase().replace(/[^a-z]/g, "");
    if (w.length < 5) continue;
    // Flag keyboard-mash tokens with long consonant clusters or almost no vowels.
    const vowels = (w.match(/[aeiouy]/g) ?? []).length;
    if (vowels === 0 || vowels / w.length < 0.16 || /[bcdfghjklmnpqrstvwxz]{6,}/.test(w)) {
      nonsenseCount += 1;
    }
  }
  return nonsenseCount / Math.max(1, words.length) > 0.3;
}

export function generateInterviewQuestions(
  roleTitle: string,
  jobDescription: string,
  resumeText = "",
): InterviewQuestion[] {
  const role = roleTitle.trim() || "this role";
  const jdKeywords = extractJobKeywords(jobDescription, 14).filter(
    (kw) => kw.length >= 2 && /[a-z0-9]/.test(kw),
  );
  const resumeLower = resumeText.toLowerCase();
  const missing = resumeText.trim()
    ? jdKeywords.filter((kw) => !resumeLower.includes(kw)).slice(0, 3)
    : [];

  const coreSkills = jdKeywords.slice(0, 4);
  const questions: InterviewQuestion[] = [];
  let idx = 1;

  coreSkills.forEach((skill, i) => {
    const tpl = TECH_TEMPLATES[i % TECH_TEMPLATES.length]!(skill);
    questions.push({
      id: `q-${idx++}`,
      category: "technical",
      prompt: tpl.prompt,
      focus: skill,
      tip: tpl.tip,
    });
  });

  for (const gap of missing) {
    if (coreSkills.includes(gap)) continue;
    questions.push({
      id: `q-${idx++}`,
      category: "gap",
      prompt: `This role mentions ${gap}. If your hands-on experience with it is lighter, how would you get productive in your first 30 days?`,
      focus: gap,
      tip: "Be honest about your starting point and connect it to related fundamentals you already know.",
    });
  }

  questions.push(
    {
      id: `q-${idx++}`,
      category: "architecture",
      prompt: `Suppose a critical workflow for ${role} starts timing out or failing under peak traffic. Walk step-by-step through how you diagnose, stabilize, and prevent recurrence.`,
      focus: "debugging & reliability",
      tip: "Cover detection, immediate rollback/mitigation, root cause, and regression test.",
    },
    {
      id: `q-${idx++}`,
      category: "behavioral",
      prompt: "Tell me about a time you disagreed with a teammate or stakeholder on scope or technical direction. How did you reach a decision?",
      focus: "collaboration",
      tip: "Use STAR: Situation, Task, Action (your specific role), and concrete Result.",
    },
    {
      id: `q-${idx++}`,
      category: "behavioral",
      prompt: "Describe a project where requirements changed halfway through delivery. What did you cut, protect, and communicate?",
      focus: "prioritization",
      tip: "Show calm ownership, clear trade-off communication, and measurable completion.",
    },
    {
      id: `q-${idx++}`,
      category: "behavioral",
      prompt: "Give an example of a mistake or bug you introduced in a project. How did you discover it and what changed afterward?",
      focus: "accountability",
      tip: "Own it cleanly without blaming others; emphasize the system fix you added.",
    },
  );

  return questions;
}

export function evaluateInterviewAnswer(answer: string, targetKeyword?: string): AnswerFeedback {
  const clean = answer.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const emptyStars = { situation: false, task: false, action: false, result: false };

  // Never hand out free points for empty, tiny, or keyboard-mash text.
  if (isGibberishOrTooShort(words)) {
    return {
      score: 0,
      label: "Needs a real answer",
      strengths: [],
      improvements: [
        "Too brief or unclear to score meaningfully — write at least 2–3 concrete sentences describing what happened, what you did, and the outcome.",
        "Tip: follow Situation → Task → Action ('I built…') → Result (what changed).",
      ],
      starCoverage: emptyStars,
      wordCount,
    };
  }

  const starCoverage = {
    situation: /\b(when|at my|during|we had|project|team|context|situation|while|last year|in my)\b/i.test(lower),
    task: /\b(needed to|goal|responsible|task|objective|challenge|problem|asked to|target|had to)\b/i.test(lower),
    action: /\b(i built|i designed|i implemented|i led|i fixed|i analyzed|i wrote|i tested|i refactored|i talked|i coordinated|i proposed|i added|i migrated|i set up|i ran|i checked|i benchmarked)\b/i.test(lower),
    result: /\b(result|outcome|reduced|improved|increased|saved|launched|shipped|resolved|cut|learned|so that|dropped|faster)\b/i.test(lower),
  };

  const hasMetric = /\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(ms|s|x|users|requests|hours|days|weeks|engineers|clients|bugs|tests|rps)\b/i.test(lower);
  const hasKeyword = targetKeyword ? lower.includes(targetKeyword.toLowerCase()) : true;

  let score = 0;
  const strengths: string[] = [];
  const improvements: string[] = [];

  const starCount = Object.values(starCoverage).filter(Boolean).length;
  score += starCount * 14; // max 56
  if (starCount >= 3) strengths.push(`Covers ${starCount}/4 STAR story beats cleanly.`);
  if (!starCoverage.situation) improvements.push("Open with 1 sentence of context (when, where, or which team).");
  if (!starCoverage.task) improvements.push("Clarify the specific goal or problem you needed to solve.");
  if (!starCoverage.action) improvements.push("Use first-person concrete verbs ('I designed', 'I tested') so interviewers hear your own contribution.");
  if (!starCoverage.result) improvements.push("End with what changed because of your work (outcome or lesson learned).");

  if (wordCount >= 65 && wordCount <= 260) {
    score += 20;
    strengths.push(`Good spoken pacing (~${wordCount} words — roughly 45–120 seconds aloud).`);
  } else if (wordCount >= 25 && wordCount < 65) {
    score += 8;
    improvements.push("A bit brief — aim for ~80–180 words so the story has concrete depth.");
  } else if (wordCount < 25) {
    improvements.push("Add more detail — aim for ~80–180 words (~1 minute aloud) so the answer stands on its own.");
  } else {
    score += 12;
    improvements.push("Quite long — trim setup details to stay under ~250 words (~2 minutes aloud).");
  }

  if (hasMetric) {
    score += 14;
    strengths.push("Includes verifiable numeric evidence.");
  } else {
    improvements.push("Add one real metric (latency, hours saved, bugs prevented, users) if applicable.");
  }

  if (targetKeyword) {
    if (hasKeyword) {
      score += 10;
      strengths.push(`Directly addresses "${targetKeyword}".`);
    } else {
      improvements.push(`Tie your example explicitly back to "${targetKeyword}".`);
    }
  } else {
    score += 10;
  }

  const finalScore = Math.min(100, score);
  const label: AnswerFeedback["label"] =
    finalScore >= 75
      ? "Interview-ready"
      : finalScore >= 45
        ? "Solid start"
        : "Needs depth";

  return {
    score: finalScore,
    label,
    strengths,
    improvements,
    starCoverage,
    wordCount,
  };
}
