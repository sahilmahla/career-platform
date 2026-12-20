"use client";

import { Building2, User } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

export type AudienceMode = "b2b" | "b2c";

const AUDIENCE_KEY = "cp_audience_v1";

interface AudienceContextValue {
  audience: AudienceMode;
  setAudience: (next: AudienceMode) => void;
  toggleAudience: () => void;
}

const AudienceContext = createContext<AudienceContextValue>({
  audience: "b2b",
  setAudience: () => undefined,
  toggleAudience: () => undefined,
});

export function AudienceProvider({ children }: { children: React.ReactNode }) {
  // Default experience is B2B (Employers / HR).
  const [audience, setAudienceState] = useState<AudienceMode>("b2b");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(AUDIENCE_KEY);
      if (saved === "b2c" || saved === "b2b") {
        setAudienceState(saved);
      }
    } catch {
      // keep default b2b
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
    setAudience(audience === "b2b" ? "b2c" : "b2b");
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
 * Compact segmented mode switcher placed in the primary navbar slot
 * to toggle the entire site between Employer (B2B) and Job Seeker (B2C).
 */
export function AudienceSwitch({ compact = false }: { compact?: boolean }) {
  const { audience, setAudience } = useAudience();

  return (
    <div
      role="group"
      aria-label="Switch website mode between B2B and B2C"
      className="inline-flex items-center rounded-lg border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 font-mono text-[11px] font-semibold"
    >
      <button
        type="button"
        onClick={() => setAudience("b2b")}
        aria-pressed={audience === "b2b"}
        title="Employer / HR mode (B2B)"
        className={`inline-flex items-center gap-1.5 rounded-md transition ${
          compact ? "px-2.5 py-1" : "px-3 py-1.5"
        } ${
          audience === "b2b"
            ? "bg-[#163a2e] text-white shadow-xs"
            : "text-[#5c5c57] hover:text-[#111110]"
        }`}
      >
        <Building2 className="h-3 w-3" />
        B2B
      </button>
      <button
        type="button"
        onClick={() => setAudience("b2c")}
        aria-pressed={audience === "b2c"}
        title="Job Seeker mode (B2C)"
        className={`inline-flex items-center gap-1.5 rounded-md transition ${
          compact ? "px-2.5 py-1" : "px-3 py-1.5"
        } ${
          audience === "b2c"
            ? "bg-[#163a2e] text-white shadow-xs"
            : "text-[#5c5c57] hover:text-[#111110]"
        }`}
      >
        <User className="h-3 w-3" />
        B2C
      </button>
    </div>
  );
}
