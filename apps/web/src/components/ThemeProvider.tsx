"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

export type ThemePref = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const THEME_KEY = "cp_theme";

interface ThemeContextValue {
  pref: ThemePref;
  resolved: ResolvedTheme;
  setPref: (next: ThemePref) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  pref: "system",
  resolved: "light",
  setPref: () => undefined,
  toggle: () => undefined,
});

function resolveSystem(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeClass(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    let saved: ThemePref = "system";
    try {
      const raw = localStorage.getItem(THEME_KEY);
      if (raw === "light" || raw === "dark" || raw === "system") saved = raw;
    } catch {
      // ignore
    }
    const nextResolved = saved === "system" ? resolveSystem() : saved;
    setPrefState(saved);
    setResolved(nextResolved);
    applyThemeClass(nextResolved);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      let current: ThemePref = "system";
      try {
        const raw = localStorage.getItem(THEME_KEY);
        if (raw === "light" || raw === "dark" || raw === "system") current = raw;
      } catch {
        // ignore
      }
      if (current === "system") {
        const r = mq.matches ? "dark" : "light";
        setResolved(r);
        applyThemeClass(r);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function setPref(next: ThemePref) {
    setPrefState(next);
    const nextResolved = next === "system" ? resolveSystem() : next;
    setResolved(nextResolved);
    applyThemeClass(nextResolved);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
  }

  function toggle() {
    setPref(resolved === "dark" ? "light" : "dark");
  }

  return (
    <ThemeContext.Provider value={{ pref, resolved, setPref, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggle() {
  const { resolved, toggle } = useTheme();
  const isDark = resolved === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to day mode" : "Switch to night mode"}
      title={isDark ? "Switch to day mode" : "Switch to night mode"}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#e2e1dc] bg-white text-[#5c5c57] transition hover:border-[#cfcec6] hover:text-[#111110]"
    >
      {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

export function ThemeSegment() {
  const { pref, setPref } = useTheme();
  const options: Array<{ id: ThemePref; label: string; Icon: typeof Sun }> = [
    { id: "light", label: "Day", Icon: Sun },
    { id: "dark", label: "Night", Icon: Moon },
    { id: "system", label: "System", Icon: Monitor },
  ];
  return (
    <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setPref(id)}
          className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 transition ${
            pref === id ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57] hover:text-[#111110]"
          }`}
        >
          <Icon className="h-3 w-3" /> {label}
        </button>
      ))}
    </div>
  );
}
