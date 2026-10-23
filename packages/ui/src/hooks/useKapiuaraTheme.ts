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

// Theming de Suave. El tema vive como data-theme en la raíz .kapiuara-suave (scopeado,
// no toca el theming de la app host). Claro/oscuro + acento + fuente, persistidos
// en localStorage bajo `${namespace}:*` (default `kapiuara:*`; ver storageLogic.ts). Los valores reales de cada tema son tokens CSS (styles/suave.css).
export type KapiuaraTheme = "light" | "dark";
/** Lo que elige la persona: un tema fijo o `system` (sigue a `prefers-color-scheme` del SO). */
export type KapiuaraThemePreference = KapiuaraTheme | "system";
/** Media query del modo oscuro del SO. */
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
export type KapiuaraFontKey = "nunito" | "roboto" | "system";
/** Movimiento: `auto` sigue al SO (prefers-reduced-motion); `reduced` lo apaga siempre. */
export type KapiuaraMotion = "auto" | "reduced";

/** Preferencias del tema que se guardan. */
export type KapiuaraThemeStorageName = "theme" | "accent" | "font" | "motion";

/** Claves de localStorage del tema para un namespace (default `kapiuara` → `kapiuara:theme`…). */
export const themeStorageKeys = (namespace?: string): Record<KapiuaraThemeStorageName, string> => ({
  theme: storageKey(namespace, "theme"),
  accent: storageKey(namespace, "accent"),
  font: storageKey(namespace, "font"),
  motion: storageKey(namespace, "motion")
});

/** Claves viejas (sin namespace): se migran a las nuevas en la primera lectura y se borran. */
export const LEGACY_THEME_KEYS: Record<KapiuaraThemeStorageName, string> = {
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

/** Fuentes disponibles. Cambiar la familia es setear el token --kapiuara-font. */
export const FONTS: Record<KapiuaraFontKey, string> = {
  nunito: "'Nunito Variable', 'Nunito', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', sans-serif"
};

export type KapiuaraThemeState = {
  /** Tema que se ve (con `system`, el que resuelve el SO). */
  theme: KapiuaraTheme;
  /** Preferencia elegida (`light`, `dark` o `system`). */
  preference: KapiuaraThemePreference;
  /** Color de acento (hex) o "" para el primario por defecto. */
  accent: string;
  font: KapiuaraFontKey;
  /** Preferencia de movimiento del usuario (independiente del `prefers-reduced-motion` del SO). */
  motion: KapiuaraMotion;
  /** Fija un tema (deja de seguir al SO). */
  setTheme: (t: KapiuaraTheme) => void;
  /** Elige `light`, `dark` o `system`. */
  setPreference: (p: KapiuaraThemePreference) => void;
  /** Alterna sobre el tema que se ve y lo deja fijo. */
  toggle: () => void;
  setAccent: (hex?: string | null) => void;
  setFont: (f: KapiuaraFontKey) => void;
  setMotion: (m: KapiuaraMotion) => void;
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
  name: KapiuaraThemeStorageName,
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

export const isTheme = (v: string): v is KapiuaraTheme => v === "light" || v === "dark";
export const isThemePreference = (v: string): v is KapiuaraThemePreference => isTheme(v) || v === "system";

/** Tema que se ve: `system` sigue al SO; `light`/`dark` lo ignoran. */
export const resolveTheme = (preference: KapiuaraThemePreference, systemDark: boolean): KapiuaraTheme =>
  preference === "system" ? (systemDark ? "dark" : "light") : preference;

/** Preferencia guardada en el namespace (o `light`, el default de siempre). Migra `v2_theme`. */
export const readThemePreference = (namespace?: string): KapiuaraThemePreference => {
  const v = readThemeValue(namespace, "theme", "light");
  return isThemePreference(v) ? v : "light";
};

/** Alternar desde el tema que se ve: queda el opuesto, explícito. */
export const toggledPreference = (shown: KapiuaraTheme): KapiuaraTheme =>
  shown === "dark" ? "light" : "dark";

export const isFontKey = (v: string): v is KapiuaraFontKey => v in FONTS;
export const isMotion = (v: string): v is KapiuaraMotion => v === "auto" || v === "reduced";

/** Style de la raíz .kapiuara-suave derivado del estado (fuente + acento como tokens). */
export const themeRootStyle = (state: Pick<KapiuaraThemeState, "font" | "accent">): CSSProperties =>
  ({
    "--kapiuara-font": FONTS[state.font] ?? FONTS.nunito,
    ...(state.accent ? { "--kapiuara-primary": state.accent } : {})
  }) as CSSProperties;

export const KapiuaraThemeContext = createContext<KapiuaraThemeState>({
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

export type KapiuaraThemeStateOptions = {
  /**
   * Namespace de las claves de localStorage (default `kapiuara` → `kapiuara:theme`, `kapiuara:accent`…).
   * Dos apps Suave en el mismo origen pasan uno distinto para no pisarse las preferencias.
   */
  namespace?: string | undefined;
};

/** Crea el estado del tema (lo usa KapiuaraShell; usalo directo si armás tu propia raíz). */
export const useKapiuaraThemeState = ({ namespace }: KapiuaraThemeStateOptions = {}): KapiuaraThemeState => {
  const keys = useMemo(() => themeStorageKeys(namespace), [namespace]);
  const [preference, setPreference] = useState<KapiuaraThemePreference>(() => readThemePreference(namespace));
  const systemDark = useMediaQuery(DARK_SCHEME_QUERY);
  const theme = resolveTheme(preference, systemDark);
  const [accent, setAccentState] = useState<string>(() => readThemeValue(namespace, "accent", ""));
  const [font, setFontState] = useState<KapiuaraFontKey>(() => {
    const v = readThemeValue(namespace, "font", "nunito");
    return isFontKey(v) ? v : "nunito";
  });
  const [motion, setMotionState] = useState<KapiuaraMotion>(() => {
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
  const setTheme = useCallback((t: KapiuaraTheme) => setPreference(t), []);
  const setAccent = useCallback((hex?: string | null) => setAccentState(hex || ""), []);
  const toggleMotion = useCallback(() => setMotionState((m) => (m === "reduced" ? "auto" : "reduced")), []);

  /* Memoizado: es el value de KapiuaraThemeContext; un objeto nuevo por render re-renderizaría a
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

/** Consume el tema desde cualquier componente dentro de <KapiuaraShell>. */
export const useKapiuaraTheme = (): KapiuaraThemeState => useContext(KapiuaraThemeContext);
