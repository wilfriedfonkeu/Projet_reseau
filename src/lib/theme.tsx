"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { STORAGE_KEYS } from "./storage-keys";

export type Theme = "light" | "dark";

const THEME_EVENT = "njangui:theme-change";

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

/**
 * Le `<html class="dark">` est la source de vérité : le script inline du layout
 * l'applique avant l'hydratation (anti-flash), ce qui évite tout état local
 * dupliqué et tout `setState` synchrone dans un effet.
 */
function getThemeSnapshot(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): Theme {
  return "light";
}

function subscribe(callback: () => void) {
  const media = typeof window === "undefined" ? null : window.matchMedia("(prefers-color-scheme: dark)");

  const onPreferenceChange = () => {
    // Tant que l'utilisateur n'a pas choisi, on suit le système.
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    if (stored !== "light" && stored !== "dark") {
      document.documentElement.classList.toggle("dark", media?.matches ?? false);
    }
    callback();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEYS.theme) {
      document.documentElement.classList.toggle("dark", localStorage.getItem(STORAGE_KEYS.theme) === "dark");
    }
    callback();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, callback);
  if (media?.addEventListener) media.addEventListener("change", onPreferenceChange);
  else media?.addListener(onPreferenceChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, callback);
    if (media?.removeEventListener) media.removeEventListener("change", onPreferenceChange);
    else media?.removeListener(onPreferenceChange);
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);

  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem(STORAGE_KEYS.theme, next);
    document.documentElement.classList.toggle("dark", next === "dark");
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(getThemeSnapshot() === "dark" ? "light" : "dark");
  }, [setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === "dark", setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
