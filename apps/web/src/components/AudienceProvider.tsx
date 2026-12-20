"use client";

import { Building2, Briefcase } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

export type AudienceMode = "employers" | "candidates";

const AUDIENCE_KEY = "cp_audience_v2";

interface AudienceContextValue {
  audience: AudienceMode;
  setAudience: (next: AudienceMode) => void;
  toggleAudience: () => void;
}

const AudienceContext = createContext<AudienceContextValue>({
  audience: "employers",
  setAudience: () => undefined,
  toggleAudience: () => undefined,
});

export function AudienceProvider({ children }: { children: React.ReactNode }) {
  // Default experience focuses on hiring teams & employers.
  const [audience, setAudienceState] = useState<AudienceMode>("employers");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(AUDIENCE_KEY) ?? localStorage.getItem("cp_audience_v1");
      if (saved === "candidates" || saved === "b2c") {
        setAudienceState("candidates");
      } else if (saved === "employers" || saved === "b2b") {
        setAudienceState("employers");
      }
    } catch {
      // keep default employers
    }
  }, []);

  function setAudience(next: AudienceMode) {
    setAudienceState(next);
    try {
      localStorage.setItem(AUDIENCE_KEY, next);
    } catch {
      // ignore
    }
  }

  function toggleAudience() {
    setAudience(audience === "employers" ? "candidates" : "employers");
  }

  return (
    <AudienceContext.Provider value={{ audience, setAudience, toggleAudience }}>
      {children}
    </AudienceContext.Provider>
  );
}

export function useAudience() {
  return useContext(AudienceContext);
}

/**
 * Sleek segmented audience switcher with smooth sliding pill indicator.
 */
export function AudienceSwitch({ compact = false }: { compact?: boolean }) {
  const { audience, setAudience } = useAudience();
  const isEmployers = audience === "employers";

  return (
    <div
      role="group"
      aria-label="Switch between Employers and Candidates"
      className="relative inline-grid grid-cols-2 items-center rounded-full border border-[#e2e8f0] bg-[#f1f5f9] p-0.5 text-[11px] font-semibold dark:border-white/10 dark:bg-[#151c27]"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isEmployers ? "translate-x-[2px]" : "translate-x-[calc(100%+2px)]"
        }`}
      />
      <button
        type="button"
        onClick={() => setAudience("employers")}
        aria-pressed={isEmployers}
        title="Hiring teams & recruiters"
        className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full transition-colors ${
          compact ? "px-3 py-1" : "px-3.5 py-1.5"
        } ${isEmployers ? "text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}
      >
        <Building2 className="h-3 w-3 shrink-0" />
        <span>Hiring</span>
      </button>
      <button
        type="button"
        onClick={() => setAudience("candidates")}
        aria-pressed={!isEmployers}
        title="Job seekers & career tools"
        className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full transition-colors ${
          compact ? "px-3 py-1" : "px-3.5 py-1.5"
        } ${!isEmployers ? "text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}
      >
        <Briefcase className="h-3 w-3 shrink-0" />
        <span>Careers</span>
      </button>
    </div>
  );
}
