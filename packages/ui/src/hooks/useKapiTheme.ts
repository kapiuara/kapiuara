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
import { parseColor } from "./colorLogic";
import { deriveTheme, type KapiThemeColors, type KapiThemeRadii } from "./themeDeriveLogic";
import {
  mergeThemeColors,
  NO_THEME_COLORS,
  parseStoredThemeColors,
  sanitizeThemeColors,
  serializeThemeColors
} from "./themeColorsLogic";
import {
  mergeThemeRadii,
  NO_THEME_RADII,
  parseStoredThemeRadii,
  sanitizeThemeRadii,
  serializeThemeRadii
} from "./themeRadiiLogic";

// Theming. El tema vive como data-theme en la raíz .kapi (scopeado,
// no toca el theming de la app host). Claro/oscuro + acento + fuente, persistidos
// en localStorage bajo `${namespace}:*` (default `kapi:*`; ver storageLogic.ts). Los valores reales de cada tema son tokens CSS (styles/kapi.css).
export type KapiTheme = "light" | "dark";
/** Lo que elige la persona: un tema fijo o `system` (sigue a `prefers-color-scheme` del SO). */
export type KapiThemePreference = KapiTheme | "system";
/** Media query del modo oscuro del SO. */
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
/** Fuente de la UI: Roboto (la de la librería) o la del sistema (si la app no carga ninguna). */
export type KapiFontKey = "roboto" | "system";
/** Movimiento: `auto` sigue al SO (prefers-reduced-motion); `reduced` lo apaga siempre. */
export type KapiMotion = "auto" | "reduced";

/** Preferencias del tema que se guardan. */
export type KapiThemeStorageName = "theme" | "accent" | "font" | "motion" | "customTheme" | "radii";

/** Claves de localStorage del tema para un namespace (default `kapi` → `kapi:theme`…). */
export const themeStorageKeys = (namespace?: string): Record<KapiThemeStorageName, string> => ({
  theme: storageKey(namespace, "theme"),
  accent: storageKey(namespace, "accent"),
  font: storageKey(namespace, "font"),
  motion: storageKey(namespace, "motion"),
  customTheme: storageKey(namespace, "customTheme"),
  radii: storageKey(namespace, "radii")
});

/** Claves viejas (sin namespace): se migran a las nuevas en la primera lectura y se borran. */
export const LEGACY_THEME_KEYS: Partial<Record<KapiThemeStorageName, string>> = {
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

/** Fuentes disponibles. Cambiar la familia es setear el token --kapi-font. */
export const FONTS: Record<KapiFontKey, string> = {
  roboto: "'Roboto Variable', 'Roboto', system-ui, sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', sans-serif"
};

export type KapiThemeState = {
  /** Tema que se ve (con `system`, el que resuelve el SO). */
  theme: KapiTheme;
  /** Preferencia elegida (`light`, `dark` o `system`). */
  preference: KapiThemePreference;
  /** Color de acento (hex) o "" para el primario por defecto. */
  accent: string;
  /**
   * Colores que fijó la persona (se aplican sobre el tema de marca y el acento); `{}` si no hay.
   * Ojo: gana sobre `accent` y sobre la fuente del selector. Quien fije un `primary` propio debería limpiar
   * el acento (`setAccent(null)`); quien fije un `font` propio, no dejarlo en contradicción con `font`
   * (el selector). Si no, ese valor queda como estado muerto y reaparece al resetear el tema propio.
   */
  customTheme: KapiThemeColors;
  /**
   * Radius knobs que fijó la persona (`control`, `surface`, `squircle`); `{}` si no hay. Se guardan aparte
   * de `customTheme` (`kapi:radii`) para no cambiar la forma de lo que ya hay guardado.
   */
  radii: KapiThemeRadii;
  font: KapiFontKey;
  /** `true` si la persona eligió una fuente (hay `kapi:font` guardada); si no, la de la marca manda. */
  fontChosen: boolean;
  /** Preferencia de movimiento del usuario (independiente del `prefers-reduced-motion` del SO). */
  motion: KapiMotion;
  /** Fija un tema (deja de seguir al SO). */
  setTheme: (t: KapiTheme) => void;
  /** Elige `light`, `dark` o `system`. */
  setPreference: (p: KapiThemePreference) => void;
  /** Alterna sobre el tema que se ve y lo deja fijo. */
  toggle: () => void;
  setAccent: (hex?: string | null) => void;
  /**
   * Fija los colores propios (reemplaza los anteriores); `null` o `{}` los borra. Gana sobre el acento:
   * al fijar un `primary` o un `font` propios corresponde reconciliar el acento y el selector de fuente.
   */
  setCustomTheme: (colors?: KapiThemeColors | null) => void;
  /** Fija los radios propios (reemplaza los anteriores); `null` o `{}` los borra. */
  setRadii: (radii?: KapiThemeRadii | null) => void;
  setFont: (f: KapiFontKey) => void;
  setMotion: (m: KapiMotion) => void;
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
  name: KapiThemeStorageName,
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

export const isTheme = (v: string): v is KapiTheme => v === "light" || v === "dark";
export const isThemePreference = (v: string): v is KapiThemePreference => isTheme(v) || v === "system";

/** Tema que se ve: `system` sigue al SO; `light`/`dark` lo ignoran. */
export const resolveTheme = (preference: KapiThemePreference, systemDark: boolean): KapiTheme =>
  preference === "system" ? (systemDark ? "dark" : "light") : preference;

/** Preferencia guardada en el namespace (o `light`, el default de siempre). Migra `v2_theme`. */
export const readThemePreference = (namespace?: string): KapiThemePreference => {
  const v = readThemeValue(namespace, "theme", "light");
  return isThemePreference(v) ? v : "light";
};

/** Alternar desde el tema que se ve: queda el opuesto, explícito. */
export const toggledPreference = (shown: KapiTheme): KapiTheme => (shown === "dark" ? "light" : "dark");

export const isFontKey = (v: string): v is KapiFontKey => Object.hasOwn(FONTS, v);
export const isMotion = (v: string): v is KapiMotion => v === "auto" || v === "reduced";

/**
 * Style de la raíz .kapi derivado del estado. Los colores se apilan de menor a mayor prioridad:
 * `brand` (la identidad del producto), el acento y `customTheme` (lo que fijó la persona); todo
 * pasa por `deriveTheme` sobre la base `theme` (claro si falta). Sin colores sólo sale `--kapi-font`.
 * Fuente: default < `brand.font` < la fuente que eligió la persona (`fontChosen`) < `customTheme.font`.
 *
 * Un `primary` que `parseColor` no entiende (`red`, `hsl()`: sólo lee hex y `rgb()`), venga del acento, de
 * la marca o del tema propio, se emite tal cual como `--kapi-primary` y se omite sólo el
 * `--kapi-primary-fg` calculado, que es lo único que necesita los números.
 */
export const themeRootStyle = (
  state: Pick<KapiThemeState, "font" | "accent"> &
    Partial<Pick<KapiThemeState, "theme" | "customTheme" | "radii" | "fontChosen">>,
  brand?: KapiThemeColors
): CSSProperties => {
  // A chosen font beats the brand's; `customTheme.font` is applied on top by the merge below.
  const brandColors = state.fontChosen && brand ? { ...brand, font: undefined } : brand;
  const colors = mergeThemeColors(
    brandColors,
    state.accent ? { primary: state.accent } : null,
    state.customTheme
  );
  const rawPrimary = colors.primary && !parseColor(colors.primary) ? colors.primary : undefined;
  if (rawPrimary) delete colors.primary;
  return {
    "--kapi-font": FONTS[state.font] ?? FONTS.roboto,
    ...deriveTheme({ base: state.theme ?? "light", colors, radii: mergeThemeRadii(state.radii) }),
    ...(rawPrimary ? { "--kapi-primary": rawPrimary } : {})
  } as CSSProperties;
};

export const KapiThemeContext = createContext<KapiThemeState>({
  theme: "light",
  preference: "light",
  accent: "",
  customTheme: NO_THEME_COLORS,
  radii: NO_THEME_RADII,
  font: "roboto",
  fontChosen: false,
  motion: "auto",
  setTheme: () => {},
  setPreference: () => {},
  toggle: () => {},
  setAccent: () => {},
  setCustomTheme: () => {},
  setRadii: () => {},
  setFont: () => {},
  setMotion: () => {},
  toggleMotion: () => {}
});

export type KapiThemeStateOptions = {
  /**
   * Namespace de las claves de localStorage (default `kapi` → `kapi:theme`, `kapi:accent`…).
   * Dos apps del design system en el mismo origen pasan uno distinto para no pisarse las preferencias.
   */
  namespace?: string | undefined;
};

/** Crea el estado del tema (lo usa KapiShell; usalo directo si armás tu propia raíz). */
export const useKapiThemeState = ({ namespace }: KapiThemeStateOptions = {}): KapiThemeState => {
  const keys = useMemo(() => themeStorageKeys(namespace), [namespace]);
  const [preference, setPreference] = useState<KapiThemePreference>(() => readThemePreference(namespace));
  const systemDark = useMediaQuery(DARK_SCHEME_QUERY);
  const theme = resolveTheme(preference, systemDark);
  const [accent, setAccentState] = useState<string>(() => readThemeValue(namespace, "accent", ""));
  const [customTheme, setCustomThemeState] = useState<KapiThemeColors>(() =>
    parseStoredThemeColors(readThemeValue(namespace, "customTheme", ""))
  );
  const [radii, setRadiiState] = useState<KapiThemeRadii>(() =>
    parseStoredThemeRadii(readThemeValue(namespace, "radii", ""))
  );
  // A stored `kapi:font` means the person picked one. Without it the brand's font applies, so the
  // key is only written after an explicit `setFont` (never on mount).
  const [fontChosen, setFontChosen] = useState<boolean>(() =>
    isFontKey(readThemeValue(namespace, "font", ""))
  );
  const [font, setFontState] = useState<KapiFontKey>(() => {
    const v = readThemeValue(namespace, "font", "roboto");
    return isFontKey(v) ? v : "roboto";
  });
  const [motion, setMotionState] = useState<KapiMotion>(() => {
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
    setCustomThemeState(parseStoredThemeColors(readThemeValue(namespace, "customTheme", "")));
    setRadiiState(parseStoredThemeRadii(readThemeValue(namespace, "radii", "")));
    const f = readThemeValue(namespace, "font", "roboto");
    setFontState(isFontKey(f) ? f : "roboto");
    setFontChosen(isFontKey(readThemeValue(namespace, "font", "")));
    const m = readThemeValue(namespace, "motion", "auto");
    setMotionState(isMotion(m) ? m : "auto");
  }

  useEffect(() => writeStored(keys.theme, preference), [keys, preference]);
  useEffect(() => writeStored(keys.accent, accent), [keys, accent]);
  useEffect(() => writeStored(keys.customTheme, serializeThemeColors(customTheme)), [keys, customTheme]);
  useEffect(() => writeStored(keys.radii, serializeThemeRadii(radii)), [keys, radii]);
  useEffect(() => {
    if (fontChosen) writeStored(keys.font, font);
  }, [keys, font, fontChosen]);
  useEffect(() => writeStored(keys.motion, motion), [keys, motion]);

  const toggle = useCallback(() => setPreference(toggledPreference(theme)), [theme]);
  const setTheme = useCallback((t: KapiTheme) => setPreference(t), []);
  const setAccent = useCallback((hex?: string | null) => setAccentState(hex || ""), []);
  const setCustomTheme = useCallback(
    (colors?: KapiThemeColors | null) => setCustomThemeState(sanitizeThemeColors(colors)),
    []
  );
  const setRadii = useCallback((next?: KapiThemeRadii | null) => setRadiiState(sanitizeThemeRadii(next)), []);
  const setFont = useCallback((f: KapiFontKey) => {
    setFontState(f);
    setFontChosen(true);
  }, []);
  const toggleMotion = useCallback(() => setMotionState((m) => (m === "reduced" ? "auto" : "reduced")), []);

  /* Memoizado: es el value de KapiThemeContext; un objeto nuevo por render re-renderizaría a
     todos los consumidores cada vez que se renderiza el shell. */
  return useMemo(
    () => ({
      theme,
      preference,
      accent,
      customTheme,
      radii,
      font,
      fontChosen,
      motion,
      setTheme,
      setPreference,
      toggle,
      setAccent,
      setCustomTheme,
      setRadii,
      setFont,
      setMotion: setMotionState,
      toggleMotion
    }),
    [
      theme,
      preference,
      accent,
      customTheme,
      radii,
      font,
      fontChosen,
      motion,
      setTheme,
      toggle,
      setAccent,
      setCustomTheme,
      setRadii,
      setFont,
      toggleMotion
    ]
  );
};

/** Consume el tema desde cualquier componente dentro de <KapiShell>. */
export const useKapiTheme = (): KapiThemeState => useContext(KapiThemeContext);
