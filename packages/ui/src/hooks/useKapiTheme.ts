import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties
} from "react";
import { useHydrated } from "./useHydrated";
import { useMediaQuery } from "./useMediaQuery";
import { defaultStorage, readWithLegacy, storageKey } from "./storageLogic";
import { parseColor } from "./colorLogic";
import { baseSurfaces, deriveTheme, type KapiThemeColors, type KapiThemeRadii } from "./themeDeriveLogic";
import { resolveToneFamilies, type KapiToneFamilies } from "./toneFamilyLogic";
import {
  mergeThemeColors,
  NO_THEME_COLORS,
  parseStoredThemeColors,
  resolveBrandRadii,
  resolveBrandTheme,
  type KapiBrandTheme,
  sanitizeBrandTokens,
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
  /**
   * `true` si la persona eligió un tema (hay `kapi:theme` guardado). Sin elección la preferencia es
   * `system` y no se guarda nada: así el tema sigue al SO también en las visitas siguientes.
   */
  themeChosen: boolean;
  /** Fija un tema (deja de seguir al SO). */
  setTheme: (t: KapiTheme) => void;
  /** Elige `light`, `dark` o `system` y lo guarda (elegir `system` vuelve a seguir al SO). */
  setPreference: (p: KapiThemePreference) => void;
  /** Alterna sobre el tema que se ve y lo deja fijo. */
  toggle: () => void;
  /**
   * Color que elige la persona: un preset de `KAPI_ACCENTS` (`"teal"`) o un color (`#0f766e`,
   * `rgb()`). En una raíz ocupa el lugar del `accent` del sistema: tiñe el fondo y se ajusta a AA,
   * y lo que el sistema fijó a mano le sigue ganando. Se guarda en el namespace (`kapi:accent`);
   * `null` o `""` vuelve al color del sistema. `KapiAccentPicker` es la pieza lista para elegirlo.
   */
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

/**
 * Preferencia guardada en el namespace, o `system` si no hay una válida: sin elección de la
 * persona manda el SO. Migra `v2_theme`.
 */
export const readThemePreference = (
  namespace?: string,
  defaultPreference: KapiThemePreference = "system"
): KapiThemePreference => {
  const v = readThemeValue(namespace, "theme", "");
  return isThemePreference(v) ? v : defaultPreference;
};

/** Alternar desde el tema que se ve: queda el opuesto, explícito. */
export const toggledPreference = (shown: KapiTheme): KapiTheme => (shown === "dark" ? "light" : "dark");

export const isFontKey = (v: string): v is KapiFontKey => Object.hasOwn(FONTS, v);
export const isMotion = (v: string): v is KapiMotion => v === "auto" || v === "reduced";

/**
 * Tokens de las familias de tono de la app para el esquema que se ve. La tarjeta y el fondo son los
 * EFECTIVOS (los que dejó la marca o el tema propio, si los cambiaron): el tinte se mezcla con ellos.
 */
const toneFamilyTokens = (
  families: KapiToneFamilies | undefined,
  scheme: KapiTheme,
  derived: Partial<Record<`--kapi-${string}`, string>>
): Record<string, string> => {
  if (!families) return {};
  const base = baseSurfaces(scheme);
  const card = parseColor(derived["--kapi-card"] ?? base.card) ?? { r: 255, g: 255, b: 255, a: 1 };
  const bg = parseColor(derived["--kapi-bg"] ?? base.bg) ?? card;
  return resolveToneFamilies(families, scheme, card, bg).tokens;
};

/**
 * Style de la raíz .kapi derivado del estado. Los colores se apilan de menor a mayor prioridad:
 * `brand` (la identidad del producto: plana vale para los dos esquemas, `{ light, dark }` aplica la mitad
 * del esquema que se ve), el acento y `customTheme` (lo que fijó la persona); todo
 * pasa por `deriveTheme` sobre la base `theme` (claro si falta). Sin colores sólo sale `--kapi-font`.
 * Fuente: default < `brand.font` < la fuente que eligió la persona (`fontChosen`) < `customTheme.font`.
 *
 * `toneFamilies` (las familias de tono de la app) se resuelven para el esquema que se ve y se emiten
 * como `--kapi-family-<nombre>*`, con el tinte medido contra la tarjeta y el fondo EFECTIVOS.
 *
 * Un `primary` que `parseColor` no entiende (`red`, `hsl()`: sólo lee hex y `rgb()`), venga del acento, de
 * la marca o del tema propio, se emite tal cual como `--kapi-primary` y se omite sólo el
 * `--kapi-primary-fg` calculado, que es lo único que necesita los números.
 */
export const themeRootStyle = (
  state: Pick<KapiThemeState, "font" | "accent"> &
    Partial<Pick<KapiThemeState, "theme" | "customTheme" | "radii" | "fontChosen">>,
  brand?: KapiBrandTheme,
  toneFamilies?: KapiToneFamilies
): CSSProperties => {
  // A per-scheme brand contributes only the half of the scheme that shows; a flat one, both.
  const schemeBrand = resolveBrandTheme(brand, state.theme ?? "light");
  // A chosen font beats the brand's; `customTheme.font` is applied on top by the merge below.
  // Elegir una familia suele ser una decisión de accesibilidad: si la persona eligió, la marca
  // pierde las DOS ranuras, no sólo la del cuerpo, o la decisión queda a medias.
  const brandColors =
    state.fontChosen && schemeBrand
      ? { ...schemeBrand, font: undefined, fontHeading: undefined }
      : schemeBrand;
  const colors = mergeThemeColors(
    brandColors,
    state.accent ? { primary: state.accent } : null,
    state.customTheme
  );
  const rawPrimary = colors.primary && !parseColor(colors.primary) ? colors.primary : undefined;
  if (rawPrimary) delete colors.primary;
  const scheme = state.theme ?? "light";
  // La marca es la capa de abajo y la preferencia de la persona le gana: `setRadii` es el
  // casillero de quien usa la app, no el de la marca.
  const derived = deriveTheme({
    base: scheme,
    colors,
    radii: mergeThemeRadii(resolveBrandRadii(brand), state.radii)
  });
  // Los derivados que fija la marca (`tokens`) le ganan al cálculo, pero no a la persona: un token
  // que mueven su acento, su tema propio, sus radios o la fuente que eligió sigue siendo suyo.
  const pinned = sanitizeBrandTokens(schemeBrand?.tokens);
  if (Object.keys(pinned).length) {
    const userColors = mergeThemeColors(state.accent ? { primary: state.accent } : null, state.customTheme);
    const userTokens = new Set(
      Object.keys(deriveTheme({ base: scheme, colors: userColors, radii: state.radii ?? NO_THEME_RADII }))
    );
    if (userColors.primary) userTokens.add("--kapi-primary");
    if (state.fontChosen) userTokens.add("--kapi-font").add("--kapi-font-heading");
    for (const key of userTokens) delete pinned[key as `--kapi-${string}`];
  }
  const resolved = { ...derived, ...pinned };
  return {
    "--kapi-font": FONTS[state.font] ?? FONTS.roboto,
    ...derived,
    ...(rawPrimary ? { "--kapi-primary": rawPrimary } : {}),
    ...pinned,
    ...toneFamilyTokens(toneFamilies, scheme, resolved)
  } as CSSProperties;
};

export const KapiThemeContext = createContext<KapiThemeState>({
  theme: "light",
  preference: "system",
  themeChosen: false,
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
  /**
   * Tema impuesto por la APP. Gana sobre lo guardado y sobre el sistema, y NO se guarda.
   *
   * Es para una app host que ya tiene su propio modo oscuro: sin esto la raíz `.kapi` decide sola
   * y las dos quedan desincronizadas. Ver `KapiRootProps.theme`.
   */
  theme?: KapiTheme | undefined;
  /**
   * Tema con el que arranca la app si la persona todavía no eligió uno (nada válido guardado):
   * `"light"` para empezar claro aunque el SO esté en oscuro. NO se guarda: lo que la persona elige
   * sí, y desde ahí gana. Para que el primer cuadro no destelle, pasa el mismo valor al script de
   * arranque (`kapiThemeBoot({ defaultPreference })` o `<KapiThemeScript defaultPreference>`).
   * @default "system"
   */
  defaultPreference?: KapiThemePreference | undefined;
};

/* De dónde salen las preferencias: el storage de un namespace, o los defaults del servidor. */
const SERVER_SOURCE = Symbol("server");
type ThemeSource = string | undefined | typeof SERVER_SOURCE;

type StoredThemePrefs = Pick<
  KapiThemeState,
  "preference" | "themeChosen" | "accent" | "customTheme" | "radii" | "font" | "fontChosen" | "motion"
>;

/* Lo que dibuja el servidor (sin storage): los mismos defaults de siempre. */
const SERVER_THEME_PREFS: StoredThemePrefs = {
  preference: "system",
  themeChosen: false,
  accent: "",
  customTheme: NO_THEME_COLORS,
  radii: NO_THEME_RADII,
  font: "roboto",
  fontChosen: false,
  motion: "auto"
};

const loadThemePrefs = (source: ThemeSource): StoredThemePrefs => {
  if (source === SERVER_SOURCE) return SERVER_THEME_PREFS;
  const font = readThemeValue(source, "font", "");
  const motion = readThemeValue(source, "motion", "auto");
  const stored = readThemeValue(source, "theme", "");
  return {
    preference: isThemePreference(stored) ? stored : "system",
    themeChosen: isThemePreference(stored),
    accent: readThemeValue(source, "accent", ""),
    customTheme: parseStoredThemeColors(readThemeValue(source, "customTheme", "")),
    radii: parseStoredThemeRadii(readThemeValue(source, "radii", "")),
    font: isFontKey(font) ? font : "roboto",
    fontChosen: isFontKey(font),
    motion: isMotion(motion) ? motion : "auto"
  };
};

/** Crea el estado del tema (lo usa KapiShell; usalo directo si armás tu propia raíz). */
export const useKapiThemeState = ({
  namespace,
  theme: impuesto,
  defaultPreference = "system"
}: KapiThemeStateOptions = {}): KapiThemeState => {
  const keys = useMemo(() => themeStorageKeys(namespace), [namespace]);
  // En SSR y en la pasada de hidratación no hay storage: se dibujan los defaults (lo mismo que
  // dibujó el servidor) y lo guardado se lee en el render siguiente. En una app sólo de cliente
  // `hydrated` ya vale `true` en el primer render, así que se lee de entrada (sin flash).
  const hydrated = useHydrated();
  const source: ThemeSource = hydrated ? namespace : SERVER_SOURCE;
  const [initial] = useState(() => loadThemePrefs(source));
  const [preference, setPreferenceState] = useState<KapiThemePreference>(initial.preference);
  // Como `fontChosen`: `kapi:theme` sólo se escribe después de una elección explícita. Guardar el
  // default al montar congelaba el tema que resolvía el SO en ese momento y no se lo seguía más.
  const [themeChosen, setThemeChosen] = useState<boolean>(initial.themeChosen);
  const systemDark = useMediaQuery(DARK_SCHEME_QUERY);
  /*
   * El tema que impone la app gana, y `preference` NO se toca.
   *
   * Son dos cosas distintas y por eso no se colapsan: `theme` es lo que se VE y lo puede decidir la
   * app; `preference` es lo que ELIGIÓ la persona y sigue siendo suyo. Si al imponer un tema se
   * pisara la preferencia, una app que fuerza oscuro le borraría al usuario la elección que hizo en
   * otra del mismo origen, porque comparten el storage del namespace.
   */
  // Sin elección de la persona manda el default de la app (que puede cambiar sin guardarse nunca).
  const shownPreference = themeChosen ? preference : defaultPreference;
  const theme = impuesto ?? resolveTheme(shownPreference, systemDark);
  const [accent, setAccentState] = useState<string>(initial.accent);
  const [customTheme, setCustomThemeState] = useState<KapiThemeColors>(initial.customTheme);
  const [radii, setRadiiState] = useState<KapiThemeRadii>(initial.radii);
  // A stored `kapi:font` means the person picked one. Without it the brand's font applies, so the
  // key is only written after an explicit `setFont` (never on mount).
  const [fontChosen, setFontChosen] = useState<boolean>(initial.fontChosen);
  const [font, setFontState] = useState<KapiFontKey>(initial.font);
  const [motion, setMotionState] = useState<KapiMotion>(initial.motion);

  // Si cambia el namespace (o termina la hidratación), se releen sus valores antes de escribir: si
  // no, los efectos de abajo guardarían en las claves nuevas las preferencias del namespace anterior
  // (o los defaults del servidor encima de lo guardado).
  const [loadedSource, setLoadedSource] = useState<ThemeSource>(source);
  if (loadedSource !== source) {
    setLoadedSource(source);
    const prefs = loadThemePrefs(source);
    setPreferenceState(prefs.preference);
    setThemeChosen(prefs.themeChosen);
    setAccentState(prefs.accent);
    setCustomThemeState(prefs.customTheme);
    setRadiiState(prefs.radii);
    setFontState(prefs.font);
    setFontChosen(prefs.fontChosen);
    setMotionState(prefs.motion);
  }

  // `hydrated` en las dependencias: hasta hidratar no se escribe nada (pisaría lo guardado con los
  // defaults); al hidratar se escribe una vez, como hacía siempre el montaje.
  useEffect(() => {
    if (hydrated && themeChosen) writeStored(keys.theme, preference);
  }, [keys, preference, themeChosen, hydrated]);
  useEffect(() => {
    if (hydrated) writeStored(keys.accent, accent);
  }, [keys, accent, hydrated]);
  useEffect(() => {
    if (hydrated) writeStored(keys.customTheme, serializeThemeColors(customTheme));
  }, [keys, customTheme, hydrated]);
  useEffect(() => {
    if (hydrated) writeStored(keys.radii, serializeThemeRadii(radii));
  }, [keys, radii, hydrated]);
  useEffect(() => {
    if (hydrated && fontChosen) writeStored(keys.font, font);
  }, [keys, font, fontChosen, hydrated]);
  useEffect(() => {
    if (hydrated) writeStored(keys.motion, motion);
  }, [keys, motion, hydrated]);

  // El script de arranque (`kapiThemeScript`, plugin `kapiThemeBoot`) marca el `<html>` con el tema
  // para pintar el fondo de la página antes de montar. Si la persona cambia el tema, la marca lo
  // sigue; si no, la página quedaría con el fondo viejo alrededor de la raíz. Sólo un `<html>` que
  // ya estaba marcado (una isla no le escribe nada a su host) y sólo el tema elegido: uno impuesto
  // por la app lo dibuja su raíz, no la página. Hasta hidratar el tema es el default del servidor:
  // escribirlo pisaría el que ya puso el script.
  useEffect(() => {
    if (!hydrated || impuesto !== undefined) return;
    const html = document.documentElement;
    if (html.hasAttribute("data-theme") && html.getAttribute("data-theme") !== theme) {
      html.setAttribute("data-theme", theme);
    }
  }, [theme, impuesto, hydrated]);

  const setPreference = useCallback((p: KapiThemePreference) => {
    setPreferenceState(p);
    setThemeChosen(true);
  }, []);
  const toggle = useCallback(() => setPreference(toggledPreference(theme)), [theme, setPreference]);
  const setTheme = useCallback((t: KapiTheme) => setPreference(t), [setPreference]);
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
      preference: shownPreference,
      themeChosen,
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
      shownPreference,
      themeChosen,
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
      toggleMotion
    ]
  );
};

/** Consume el tema desde cualquier componente dentro de <KapiShell>. */
export const useKapiTheme = (): KapiThemeState => useContext(KapiThemeContext);
