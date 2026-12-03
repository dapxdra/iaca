"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { homeContent } from "@/config/site";
import {
  readThemePreference,
  setThemePreference,
  subscribeThemePreference,
  type ThemePreference,
} from "@/lib/theme";

const NEXT: Record<ThemePreference, ThemePreference> = {
  light: "dark",
  dark: "system",
  system: "light",
};

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

export function ThemeToggle({ dataCy = "theme-toggle" }: { dataCy?: string }) {
  // En el servidor no hay preferencia: se pinta "sistema" y, tras hidratar,
  // React vuelve a renderizar con la real sin error de hidratación.
  const preference = useSyncExternalStore(
    subscribeThemePreference,
    readThemePreference,
    () => "system" as const
  );
  const next = NEXT[preference];
  const Icon = ICONS[preference];
  const labels = homeContent.themeToggle;
  const label = `${labels.label}: ${labels[preference]}. Cambiar a ${labels[next]}`;

  return (
    <button
      type="button"
      onClick={() => setThemePreference(next)}
      data-cy={dataCy}
      data-theme-preference={preference}
      aria-label={label}
      title={label}
      className="cursor-pointer rounded-md p-2 text-muted-foreground transition-colors duration-200 hover:bg-surface-raised hover:text-foreground focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--ring)]"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
