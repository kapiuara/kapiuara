import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties
} from "react";
import { useMediaQuery } from "./useMediaQuery";
import { defaultStorage, readWithLegacy, storageKey } from "./storageLogic";

// Theming de Suave. El tema vive como data-theme en la raíz .capy-suave (scopeado,
// no toca el theming de la app host). Claro/oscuro + acento + fuente, persistidos
// en localStorage bajo `${namespace}:*` (default `capy:*`; ver storageLogic.ts). Los valores reales de cada tema son tokens CSS (styles/suave.css).
export type CapyTheme = "light" | "dark";
/** Lo que elige la persona: un tema fijo o `system` (sigue a `prefers-color-scheme` del SO). */
export type CapyThemePreference = CapyTheme | "system";
/** Media query del modo oscuro del SO. */
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
export type CapyFontKey = "nunito" | "roboto" | "system";
/** Movimiento: `auto` sigue al SO (prefers-reduced-motion); `reduced` lo apaga siempre. */
export type CapyMotion = "auto" | "reduced";

/** Preferencias del tema que se guardan. */
export type CapyThemeStorageName = "theme" | "accent" | "font" | "motion";

/** Claves de localStorage del tema para un namespace (default `capy` → `capy:theme`…). */
export const themeStorageKeys = (namespace?: string): Record<CapyThemeStorageName, string> => ({
  theme: storageKey(namespace, "theme"),
  accent: storageKey(namespace, "accent"),
  font: storageKey(namespace, "font"),
  motion: storageKey(namespace, "motion")
});

/** Claves viejas (sin namespace): se migran a las nuevas en la primera lectura y se borran. */
export const LEGACY_THEME_KEYS: Record<CapyThemeStorageName, string> = {
  theme: "v2_theme",
  accent: "v2_accent",
  font: "v2_font",
  motion: "v2_motion"
};

/* Claves del namespace por defecto (mismos nombres de siempre; antes valían `v2_*`). */
export const THEME_KEY = themeStorageKeys().theme;
export const ACCENT_KEY = themeStorageKeys().accent;
export const FONT_KEY = themeStorageKeys().font;
export const MOTION_KEY = themeStorageKeys().motion;

/** Fuentes disponibles. Cambiar la familia es setear el token --capy-font. */
export const FONTS: Record<CapyFontKey, string> = {
  nunito: "'Nunito Variable', 'Nunito', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', sans-serif"
};

export type CapyThemeState = {
  /** Tema que se ve (con `system`, el que resuelve el SO). */
  theme: CapyTheme;
  /** Preferencia elegida (`light`, `dark` o `system`). */
  preference: CapyThemePreference;
  /** Color de acento (hex) o "" para el primario por defecto. */
  accent: string;
  font: CapyFontKey;
  /** Preferencia de movimiento del usuario (independiente del `prefers-reduced-motion` del SO). */
  motion: CapyMotion;
  /** Fija un tema (deja de seguir al SO). */
  setTheme: (t: CapyTheme) => void;
  /** Elige `light`, `dark` o `system`. */
  setPreference: (p: CapyThemePreference) => void;
  /** Alterna sobre el tema que se ve y lo deja fijo. */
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

/**
 * Lee una preferencia del tema de su namespace. Si quedó la clave vieja `v2_*` la migra antes (la
 * toma el primer namespace que la lee: esas claves eran compartidas por todo el origen).
 */
const readThemeValue = (
  namespace: string | undefined,
  name: CapyThemeStorageName,
  fallback: string
): string =>
  readWithLegacy(defaultStorage(), themeStorageKeys(namespace)[name], LEGACY_THEME_KEYS[name]) || fallback;

const writeStored = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sin storage: el tema sólo dura la sesión */
  }
};

export const isTheme = (v: string): v is CapyTheme => v === "light" || v === "dark";
export const isThemePreference = (v: string): v is CapyThemePreference => isTheme(v) || v === "system";

/** Tema que se ve: `system` sigue al SO; `light`/`dark` lo ignoran. */
export const resolveTheme = (preference: CapyThemePreference, systemDark: boolean): CapyTheme =>
  preference === "system" ? (systemDark ? "dark" : "light") : preference;

/** Preferencia guardada en el namespace (o `light`, el default de siempre). Migra `v2_theme`. */
export const readThemePreference = (namespace?: string): CapyThemePreference => {
  const v = readThemeValue(namespace, "theme", "light");
  return isThemePreference(v) ? v : "light";
};

/** Alternar desde el tema que se ve: queda el opuesto, explícito. */
export const toggledPreference = (shown: CapyTheme): CapyTheme => (shown === "dark" ? "light" : "dark");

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
  preference: "light",
  accent: "",
  font: "nunito",
  motion: "auto",
  setTheme: () => {},
  setPreference: () => {},
  toggle: () => {},
  setAccent: () => {},
  setFont: () => {},
  setMotion: () => {},
  toggleMotion: () => {}
});

export type CapyThemeStateOptions = {
  /**
   * Namespace de las claves de localStorage (default `capy` → `capy:theme`, `capy:accent`…).
   * Dos apps Suave en el mismo origen pasan uno distinto para no pisarse las preferencias.
   */
  namespace?: string | undefined;
};

/** Crea el estado del tema (lo usa CapyShell; usalo directo si armás tu propia raíz). */
export const useCapyThemeState = ({ namespace }: CapyThemeStateOptions = {}): CapyThemeState => {
  const keys = useMemo(() => themeStorageKeys(namespace), [namespace]);
  const [preference, setPreference] = useState<CapyThemePreference>(() => readThemePreference(namespace));
  const systemDark = useMediaQuery(DARK_SCHEME_QUERY);
  const theme = resolveTheme(preference, systemDark);
  const [accent, setAccentState] = useState<string>(() => readThemeValue(namespace, "accent", ""));
  const [font, setFontState] = useState<CapyFontKey>(() => {
    const v = readThemeValue(namespace, "font", "nunito");
    return isFontKey(v) ? v : "nunito";
  });
  const [motion, setMotionState] = useState<CapyMotion>(() => {
    const v = readThemeValue(namespace, "motion", "auto");
    return isMotion(v) ? v : "auto";
  });

  // Si cambia el namespace, se releen sus valores antes de escribir: si no, los efectos de abajo
  // guardarían en las claves nuevas las preferencias del namespace anterior.
  const [loadedNamespace, setLoadedNamespace] = useState(namespace);
  if (loadedNamespace !== namespace) {
    setLoadedNamespace(namespace);
    setPreference(readThemePreference(namespace));
    setAccentState(readThemeValue(namespace, "accent", ""));
    const f = readThemeValue(namespace, "font", "nunito");
    setFontState(isFontKey(f) ? f : "nunito");
    const m = readThemeValue(namespace, "motion", "auto");
    setMotionState(isMotion(m) ? m : "auto");
  }

  useEffect(() => writeStored(keys.theme, preference), [keys, preference]);
  useEffect(() => writeStored(keys.accent, accent), [keys, accent]);
  useEffect(() => writeStored(keys.font, font), [keys, font]);
  useEffect(() => writeStored(keys.motion, motion), [keys, motion]);

  const toggle = useCallback(() => setPreference(toggledPreference(theme)), [theme]);
  const setTheme = useCallback((t: CapyTheme) => setPreference(t), []);
  const setAccent = useCallback((hex?: string | null) => setAccentState(hex || ""), []);
  const toggleMotion = useCallback(() => setMotionState((m) => (m === "reduced" ? "auto" : "reduced")), []);

  /* Memoizado: es el value de CapyThemeContext; un objeto nuevo por render re-renderizaría a
     todos los consumidores cada vez que se renderiza el shell. */
  return useMemo(
    () => ({
      theme,
      preference,
      accent,
      font,
      motion,
      setTheme,
      setPreference,
      toggle,
      setAccent,
      setFont: setFontState,
      setMotion: setMotionState,
      toggleMotion
    }),
    [theme, preference, accent, font, motion, setTheme, toggle, setAccent, toggleMotion]
  );
};

/** Consume el tema desde cualquier componente dentro de <CapyShell>. */
export const useCapyTheme = (): CapyThemeState => useContext(CapyThemeContext);
