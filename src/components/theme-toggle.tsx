"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/src/lib/theme";
import { useLang } from "@/src/lib/lang";

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLang();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full hover:bg-accent transition"
      aria-label={t(isDark ? "switch_to_light" : "switch_to_dark")}
      title={t(isDark ? "light_mode" : "dark_mode")}
    >
      {isDark ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-muted-foreground" />}
    </button>
  );
}
