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

export function generateInterviewQuestions(
  roleTitle: string,
  jobDescription: string,
  resumeText = "",
): InterviewQuestion[] {
  const role = roleTitle.trim() || "this role";
  const jdKeywords = extractJobKeywords(jobDescription, 14);
  const resumeLower = resumeText.toLowerCase();
  const missing = resumeText.trim()
    ? jdKeywords.filter((kw) => !resumeLower.includes(kw)).slice(0, 4)
    : jdKeywords.slice(0, 4);

  const coreSkills = jdKeywords.slice(0, 4);
  const questions: InterviewQuestion[] = [];
  let idx = 1;

  for (const skill of coreSkills) {
    questions.push({
      id: `q-${idx++}`,
      category: "technical",
      prompt: `Walk through a production problem you solved using ${skill}. What trade-offs did you evaluate and why did you pick your final approach?`,
      focus: skill,
      tip: "Explain constraints, alternatives rejected, and how you verified it worked.",
    });
  }

  for (const gap of missing) {
    if (coreSkills.includes(gap)) continue;
    questions.push({
      id: `q-${idx++}`,
      category: "gap",
      prompt: `This posting emphasizes ${gap}. If your direct experience with it is limited, how would you get productive in your first 30 days and what adjacent skills apply?`,
      focus: gap,
      tip: "Be honest about your baseline and tie back to transferable fundamentals.",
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

  const starCoverage = {
    situation: /\b(when|at my|during|we had|project|team|context|situation|while)\b/i.test(lower),
    task: /\b(needed to|goal|responsible|task|objective|challenge|problem|asked to)\b/i.test(lower),
    action: /\b(i built|i designed|i implemented|i led|i fixed|i analyzed|i wrote|i tested|i refactored|i talked|i coordinated|i proposed|i added)\b/i.test(lower),
    result: /\b(result|outcome|reduced|improved|increased|saved|launched|shipped|resolved|cut|learned|so that)\b/i.test(lower),
  };

  const hasMetric = /\b\d+%|\$\d+|\b\d+\s*(ms|s|x|users|requests|hours|days|weeks|engineers|clients|bugs|tests)\b/i.test(lower);
  const hasKeyword = targetKeyword ? lower.includes(targetKeyword.toLowerCase()) : true;

  let score = 0;
  const strengths: string[] = [];
  const improvements: string[] = [];

  const starCount = Object.values(starCoverage).filter(Boolean).length;
  score += starCount * 14; // max 56
  if (starCount >= 3) strengths.push(`Covers ${starCount}/4 STAR story beats cleanly.`);
  if (!starCoverage.situation) improvements.push("Open with 1 sentence of context (when/where/team).");
  if (!starCoverage.task) improvements.push("Clarify the specific goal or problem you needed to solve.");
  if (!starCoverage.action) improvements.push("Use first-person concrete verbs ('I designed', 'I tested') so interviewers hear *your* work.");
  if (!starCoverage.result) improvements.push("End with what changed because of your work (outcome or lesson learned).");

  if (wordCount >= 70 && wordCount <= 260) {
    score += 20;
    strengths.push(`Good spoken pacing (~${wordCount} words — roughly 45–120 seconds aloud).`);
  } else if (wordCount < 70) {
    score += 8;
    improvements.push("A bit brief — aim for ~90–180 words so the story has concrete depth.");
  } else {
    score += 12;
    improvements.push("Quite long — trim setup details to stay under ~250 words (~2 minutes aloud).");
  }

  if (hasMetric) {
    score += 14;
    strengths.push("Includes verifiable numeric evidence.");
  } else {
    improvements.push("Add one real, truthful metric (latency, hours saved, bugs prevented, users) if applicable.");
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

  return {
    score: Math.min(100, score),
    strengths,
    improvements,
    starCoverage,
    wordCount,
  };
}
