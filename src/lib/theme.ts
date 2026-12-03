export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "iaca-theme";
const THEME_CHANGE_EVENT = "iaca-theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Corre en <head> antes del primer pintado (ver src/app/layout.tsx): sin él,
 * quien eligió oscuro vería un destello claro en cada carga, porque el HTML
 * se sirve estático y el servidor no conoce la preferencia.
 *
 * Siempre deja en <html> el tema ya resuelto ("light" | "dark"), así el CSS
 * solo mira `data-theme` y no repite los tokens dentro de una media query. El
 * listener del sistema queda vivo toda la sesión: en "sistema" sigue al SO en
 * caliente, y con una elección explícita no hace nada.
 */
export const themeInitScript = `(function(){var d=document.documentElement,m=window.matchMedia("${DARK_QUERY}");function a(){var p;try{p=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}d.setAttribute("data-theme",p==="light"||p==="dark"?p:m.matches?"dark":"light")}a();m.addEventListener("change",a)})()`;

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function applyTheme(preference: ThemePreference) {
  const dark =
    preference === "dark" ||
    (preference === "system" && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function setThemePreference(preference: ThemePreference) {
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Sin localStorage (modo privado estricto) el cambio vale solo para esta página.
  }
  applyTheme(preference);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/** Para `useSyncExternalStore`: avisa también si se cambia el tema en otra pestaña. */
export function subscribeThemePreference(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(readThemePreference());
    onChange();
  };
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
