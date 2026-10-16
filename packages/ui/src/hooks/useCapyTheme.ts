import { createContext, useCallback, useContext, useEffect, useState, type CSSProperties } from "react";

// Theming de Suave. El tema vive como data-theme en la raíz .capy-suave (scopeado,
// no toca el theming de la app host). Claro/oscuro + acento + fuente, persistidos
// en localStorage. Los valores reales de cada tema son tokens CSS (styles/suave.css).
export type CapyTheme = "light" | "dark";
export type CapyFontKey = "nunito" | "roboto" | "system";
/** Movimiento: `auto` sigue al SO (prefers-reduced-motion); `reduced` lo apaga siempre. */
export type CapyMotion = "auto" | "reduced";

export const THEME_KEY = "v2_theme";
export const ACCENT_KEY = "v2_accent";
export const FONT_KEY = "v2_font";
export const MOTION_KEY = "v2_motion";

/** Fuentes disponibles. Cambiar la familia es setear el token --capy-font. */
export const FONTS: Record<CapyFontKey, string> = {
  nunito: "'Nunito Variable', 'Nunito', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', sans-serif"
};

export type CapyThemeState = {
  theme: CapyTheme;
  /** Color de acento (hex) o "" para el primario por defecto. */
  accent: string;
  font: CapyFontKey;
  /** Preferencia de movimiento del usuario (independiente del `prefers-reduced-motion` del SO). */
  motion: CapyMotion;
  setTheme: (t: CapyTheme) => void;
  toggle: () => void;
  setAccent: (hex?: string | null) => void;
  setFont: (f: CapyFontKey) => void;
  setMotion: (m: CapyMotion) => void;
  /** Alterna entre `auto` y `reduced`. */
  toggleMotion: () => void;
};

/** Lee de localStorage tolerando entornos sin storage (SSR, modo privado). */
export const readStored = (key: string, fallback: string): string => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};

const writeStored = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sin storage: el tema sólo dura la sesión */
  }
};

export const isTheme = (v: string): v is CapyTheme => v === "light" || v === "dark";
export const isFontKey = (v: string): v is CapyFontKey => v in FONTS;
export const isMotion = (v: string): v is CapyMotion => v === "auto" || v === "reduced";

/** Style de la raíz .capy-suave derivado del estado (fuente + acento como tokens). */
export const themeRootStyle = (state: Pick<CapyThemeState, "font" | "accent">): CSSProperties =>
  ({
    "--capy-font": FONTS[state.font] ?? FONTS.nunito,
    ...(state.accent ? { "--capy-primary": state.accent } : {})
  }) as CSSProperties;

export const CapyThemeContext = createContext<CapyThemeState>({
  theme: "light",
  accent: "",
  font: "nunito",
  motion: "auto",
  setTheme: () => {},
  toggle: () => {},
  setAccent: () => {},
  setFont: () => {},
  setMotion: () => {},
  toggleMotion: () => {}
});

/** Crea el estado del tema (lo usa CapyShell; usalo directo si armás tu propia raíz). */
export const useCapyThemeState = (): CapyThemeState => {
  const [theme, setThemeState] = useState<CapyTheme>(() => {
    const v = readStored(THEME_KEY, "light");
    return isTheme(v) ? v : "light";
  });
  const [accent, setAccentState] = useState<string>(() => readStored(ACCENT_KEY, ""));
  const [font, setFontState] = useState<CapyFontKey>(() => {
    const v = readStored(FONT_KEY, "nunito");
    return isFontKey(v) ? v : "nunito";
  });
  const [motion, setMotionState] = useState<CapyMotion>(() => {
    const v = readStored(MOTION_KEY, "auto");
    return isMotion(v) ? v : "auto";
  });

  useEffect(() => writeStored(THEME_KEY, theme), [theme]);
  useEffect(() => writeStored(ACCENT_KEY, accent), [accent]);
  useEffect(() => writeStored(FONT_KEY, font), [font]);
  useEffect(() => writeStored(MOTION_KEY, motion), [motion]);

  const toggle = useCallback(() => setThemeState((t) => (t === "dark" ? "light" : "dark")), []);
  const setAccent = useCallback((hex?: string | null) => setAccentState(hex || ""), []);
  const toggleMotion = useCallback(() => setMotionState((m) => (m === "reduced" ? "auto" : "reduced")), []);

  return {
    theme,
    accent,
    font,
    motion,
    setTheme: setThemeState,
    toggle,
    setAccent,
    setFont: setFontState,
    setMotion: setMotionState,
    toggleMotion
  };
};

/** Consume el tema desde cualquier componente dentro de <CapyShell>. */
export const useCapyTheme = (): CapyThemeState => useContext(CapyThemeContext);
