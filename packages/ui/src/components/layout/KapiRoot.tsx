import {
  createContext,
  useContext,
  useMemo,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { KapiPortalRootProvider, usePortalRootOverride } from "../../hooks/portalRoot";
import {
  KapiThemeContext,
  themeRootStyle,
  useKapiThemeState,
  type KapiThemeState
} from "../../hooks/useKapiTheme";
import type { KapiDensity } from "../../hooks/densityLogic";
import type { KapiTheme, KapiThemePreference } from "../../hooks/useKapiTheme";
import { densityAttribute } from "../../hooks/densityLogic";
import type { KapiDir } from "../../hooks/directionLogic";
import type { KapiBrandTheme } from "../../hooks/themeColorsLogic";
import type { KapiAccentSetting } from "../../hooks/accentLogic";
import { useReservedTokensWarning } from "../../hooks/useReservedTokensWarning";
import { accentForRoot, composeBrandTheme, type KapiInstitutionPreset } from "../../hooks/institutionLogic";
import type { KapiToneFamilies } from "../../hooks/toneFamilyLogic";
import {
  ToneFamilyNamesContext,
  useToneFamilyProblemWarning,
  useToneFamilyRegistry
} from "../../hooks/useToneFamilies";
import { DragScrollTriggerContext } from "../../hooks/dragScrollPreference";
import type { KapiDragScrollTrigger } from "../../hooks/dragScrollLogic";
import { useFontCheck } from "../../hooks/useFontCheck";
import { useKapiDir } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import "./KapiRoot.css";

/**
 * Raíz de portales que la raíz `.kapi` de arriba fijó por su cuenta. Sirve para distinguirla de un
 * `KapiPortalRootProvider` que puso la app: el de la app gana siempre; el heredado de otra raíz no,
 * porque los overlays van a la raíz más cercana.
 */
const InheritedPortalRootContext = createContext<HTMLElement | null>(null);

/** Opciones de `useKapiRootWiring`: lo que una raíz `.kapi` recibe por props. Interno. */
export type KapiRootWiringOptions = {
  /** Namespace de las preferencias guardadas. */
  storageNamespace?: string | undefined;
  /** Tema de marca (base de los colores). */
  brandTheme?: KapiBrandTheme | undefined;
  /** Preset de la institución (ver `KapiRootProps.institution`). */
  institution?: KapiInstitutionPreset | undefined;
  /** Color del sistema (ver `KapiRootProps.accent`). */
  accent?: KapiAccentSetting | undefined;
  /** Familias de tono de la app (ver `KapiRootProps.toneFamilies`). */
  toneFamilies?: KapiToneFamilies | undefined;
  /** Densidad de la interfaz (ver `KapiRootProps.density`). */
  density?: KapiDensity | undefined;
  /** Disparador del arrastre para scrollear (ver `KapiRootProps.dragScrollTrigger`). */
  dragScrollTrigger?: KapiDragScrollTrigger | undefined;
  /** Tema impuesto por la app (ver `KapiRootProps.theme`). */
  theme?: KapiTheme | undefined;
  /** Tema sin elección guardada (ver `KapiRootProps.defaultThemePreference`). */
  defaultThemePreference?: KapiThemePreference | undefined;
  /** `style` del consumidor; las variables del tema van encima. */
  style?: CSSProperties | undefined;
  /** `ref` del consumidor al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Lo que arma `useKapiRootWiring` para una raíz `.kapi`. Interno. */
export type KapiRootWiring = {
  /** Estado del tema de esta raíz (va al `KapiThemeContext`). */
  themeState: KapiThemeState;
  /** Nombres de las familias de tono registradas (las de esta raíz y las heredadas). */
  toneNames: ReadonlySet<string>;
  /** Disparador del arrastre de esta raíz (el propio o, si no lo fija, el de la raíz de arriba). */
  dragScrollTrigger: KapiDragScrollTrigger | undefined;
  /** `dir` del `KapiLocaleProvider`; se escribe ANTES del passthrough, así un `dir` propio gana. */
  dir: KapiDir | undefined;
  /** Atributos propios de la raíz; van DESPUÉS del passthrough (no se pisan). */
  attrs: {
    ref: Ref<HTMLDivElement>;
    "data-theme": KapiThemeState["theme"];
    /** `""` si la marca declaró familia de titulares; sin ella no se escribe. */
    "data-heading-font": "" | undefined;
    "data-motion": "reduced" | undefined;
    "data-density": "compact" | "comfortable" | undefined;
    style: CSSProperties;
    suppressHydrationWarning: true;
  };
  /** El `<div>` raíz ya montado (`null` antes de montar y en el servidor). */
  element: HTMLDivElement | null;
  /** Dónde se montan los overlays sin ancla de esta raíz. */
  portalRoot: HTMLElement | null;
};

/**
 * Cableado común de una raíz `.kapi`: tema (`data-theme`, `data-motion`, fuente y colores en
 * `style`), `dir` y raíz de portales. Interno: lo comparten `KapiShell` y `KapiRoot`, que sólo
 * difieren en lo que dibujan adentro.
 */
export const useKapiRootWiring = ({
  storageNamespace,
  brandTheme,
  institution,
  accent,
  toneFamilies,
  density,
  dragScrollTrigger,
  theme,
  defaultThemePreference,
  style,
  ref
}: KapiRootWiringOptions): KapiRootWiring => {
  const themeState = useKapiThemeState({
    namespace: storageNamespace,
    theme,
    defaultPreference: defaultThemePreference
  });
  // `dir` propio (passthrough) o el del `KapiLocaleProvider`; sin ninguno, no se escribe (LTR).
  const dir = useKapiDir();
  // Memoizado: derivar el tema recorre varios colores y el objeto de style es nuevo si no.
  // Institución < marca < color del sistema: una sola marca por esquema. Sin institución ni color
  // devuelve `brandTheme` tal cual, así nada cambia para quien no los usa.
  // El color que eligió la persona entra como el del sistema: tiñe el fondo y se ajusta a AA. Lo
  // que el sistema fijó a mano (institución, `brandTheme`, `tokens`) le sigue ganando.
  const chosen = accentForRoot(accent, themeState.accent);
  const brand = useMemo(
    () => composeBrandTheme({ institution, brandTheme, accent: chosen.accent }),
    [institution, brandTheme, chosen.accent]
  );
  useReservedTokensWarning(brand);
  const rootStyle = useMemo(
    () => themeRootStyle(chosen.personal ? { ...themeState, accent: "" } : themeState, brand, toneFamilies),
    [themeState, chosen.personal, brand, toneFamilies]
  );
  const { names: toneNames, problems } = useToneFamilyRegistry(toneFamilies);
  useToneFamilyProblemWarning(problems);
  // En estado y no en un ref: los overlays tienen que volver a renderizar cuando la raíz ya existe.
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const rootRef = useMergedRefs(setElement, ref);
  // En desarrollo, avisa si la tipografía de esta raíz no cargó (cae a la del sistema sin aviso).
  const fontVars = rootStyle as Record<string, unknown>;
  useFontCheck(
    element,
    `${String(fontVars["--kapi-font"] ?? "")}|${String(fontVars["--kapi-font-heading"] ?? "")}`
  );
  const override = usePortalRootOverride();
  const inherited = useContext(InheritedPortalRootContext);
  const portalRoot = override && override !== inherited ? override : element;
  // Una raíz anidada que no lo fija hereda el de la de arriba (default < raíz < prop del área).
  const inheritedTrigger = useContext(DragScrollTriggerContext);
  return {
    themeState,
    toneNames,
    dragScrollTrigger: dragScrollTrigger ?? inheritedTrigger,
    dir,
    attrs: {
      ref: rootRef,
      "data-theme": themeState.theme,
      /* La regla de titulares existe SÓLO si la marca declaró una familia para ellos. Se deriva de
         `rootStyle`, el mismo objeto que emite el token, así que no hay dos lógicas que se puedan
         desincronizar: si la persona eligió su fuente, `themeRootStyle` ya le saca las dos ranuras
         a la marca y acá el atributo tampoco aparece.

         Hace falta porque una regla que apunta al titular le gana a un valor HEREDADO aunque esté
         en `:where()` (especificidad cero). Medido: un `<h2>` dentro de un `.doc { font-family:
         Georgia }` perdía la Georgia mientras el `<p>` hermano la conservaba. Sin este atributo, la
         promesa de que «sin declararla nada cambia» era falsa para cualquier app que le ponga la
         fuente a un contenedor y confíe en la herencia. */
      "data-heading-font": "--kapi-font-heading" in rootStyle ? "" : undefined,
      "data-motion": themeState.motion === "reduced" ? "reduced" : undefined,
      "data-density": densityAttribute(density),
      style: { ...style, ...rootStyle },
      /* Con SSR, `kapiThemeScript()` pone `data-theme`/`data-motion` guardados ANTES de hidratar
         (sin flash): difieren del HTML del servidor a propósito. Sólo calla los atributos de esta
         raíz; el tema del cliente los vuelve a escribir apenas hidrata. */
      suppressHydrationWarning: true
    },
    element,
    portalRoot
  };
};

/**
 * Contextos que una raíz `.kapi` da a su subárbol: el tema y la raíz de portales. Los overlays sin
 * ancla (modal, offcanvas, paleta de comandos, toasts…) se montan en ESTA raíz y no en el primer
 * `.kapi` del documento; un `KapiPortalRootProvider` de la app, arriba o adentro, sigue ganando.
 * Interno: lo comparten `KapiShell` y `KapiRoot`.
 */
export const KapiRootScope = ({ wiring, children }: { wiring: KapiRootWiring; children: ReactNode }) => (
  <KapiThemeContext.Provider value={wiring.themeState}>
    <ToneFamilyNamesContext.Provider value={wiring.toneNames}>
      <DragScrollTriggerContext.Provider value={wiring.dragScrollTrigger}>
        <InheritedPortalRootContext.Provider value={wiring.element}>
          <KapiPortalRootProvider root={wiring.portalRoot}>{children}</KapiPortalRootProvider>
        </InheritedPortalRootContext.Provider>
      </DragScrollTriggerContext.Provider>
    </ToneFamilyNamesContext.Provider>
  </KapiThemeContext.Provider>
);

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapi`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapi-font`, `--kapi-primary`…) ganan sobre `style`.
 */
export type KapiRootProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Los componentes que se embeben; quedan dentro de `.kapi` (heredan tokens, tema y fuente). */
  children?: ReactNode;
  /**
   * Namespace de las preferencias guardadas (tema, acento, fuente, movimiento). Default `kapi`
   * (`kapi:theme`…). Dos raíces con el mismo namespace comparten las preferencias guardadas.
   */
  storageNamespace?: string | undefined;
  /**
   * Tema de marca: la identidad del producto. Es la base; el acento y lo que la persona
   * personalizó se aplican encima, pieza por pieza.
   *
   * Plano (`{ primary, bg… }`) vale para los dos esquemas; `{ light, dark }` afina cada uno por
   * separado (un esquema que falta no hereda del otro). Lleva:
   *
   * - los colores (`primary`, `bg`, `ink`…), que sí cambian con el esquema;
   * - `font` y `fontHeading`, las dos familias de la identidad: la segunda emite
   *   `--kapi-font-heading` y por defecto cae en `font`, así que sin declararla nada cambia. Si la
   *   persona eligió su propia fuente, la marca pierde las dos;
   * - `fontMono`, la familia monoespaciada (`--kapi-font-mono`) del código, las teclas, `KapiText mono`
   *   y los campos `mono`; la elección de fuente de la persona no la quita;
   * - `textSize` y `lineHeight`, el tamaño y el interlineado base del texto de la raíz (`"0.9375rem"`,
   *   `"1.6"`): sin declararlos la raíz hereda los de la página, como siempre;
   * - `radii`, la FORMA (píldoras, esquinas de tarjeta). Va arriba del objeto y no dentro de
   *   `light`/`dark`: una píldora es una píldora en los dos esquemas. La preferencia de la persona
   *   (`setRadii`) le gana.
   *
   * Para una ISLA con otro esquema —una tarjeta oscura sobre un hero, en una pantalla clara— va
   * una raíz ANIDADA (`<KapiRoot theme="dark" brandTheme={…}>`), no pisar tokens a mano en un
   * subárbol: varios tokens se DERIVAN una sola vez por raíz, así que pisar `--kapi-ink` deja
   * `--kapi-ink-2` —el color de las etiquetas de los campos, entre otros— con el valor del esquema
   * de afuera. Medido: etiquetas en gris oscuro sobre una tarjeta azul. Compila y se ve roto.
   */
  brandTheme?: KapiBrandTheme | undefined;
  /**
   * Preset de la INSTITUCIÓN: lo común a todos sus sistemas (tipografía y radios y, si los fija,
   * los neutros de los dos esquemas; sin ellos cada sistema los tiñe con su `accent`). Es la capa
   * de abajo: `brandTheme` le gana clave por clave y el color de
   * cada sistema va en `accent`.
   *
   * Lo escribe la app (`KapiInstitutionPreset`): la librería no trae instituciones, porque no es de
   * ninguna. Las fuentes que nombre el preset las carga la app; sin ellas cae en Roboto.
   */
  institution?: KapiInstitutionPreset | undefined;
  /**
   * Color del SISTEMA: un preset con nombre de `KAPI_ACCENTS` (`"teal"`, `"orange"`…, doce tonos
   * validados en los dos esquemas) o cualquier color hex/`rgb()`. Se ajusta solo en cada esquema
   * hasta leerse (AA, 4,5:1) sobre el fondo y la tarjeta, y de él salen el hover, el tinte, el
   * borde y la tinta encima. El color que elija la persona (`setAccent`, `KapiAccentPicker`) ocupa
   * su lugar: también tiñe el fondo.
   *
   * También TIÑE los neutros: el fondo, la tarjeta, los bordes y la tinta de cada esquema toman su
   * tono, con la misma luminosidad que los de kapiuara (fondo lila para un sistema violeta, durazno
   * para uno naranja). Sólo los que nadie fijó: `institution`, `brandTheme` (`bg`, `card`, `line`,
   * `ink`) o un `tokens` (`--kapi-bg`…) le ganan, clave por clave.
   *
   * Uno por esquema con `{ light, dark }` cuando la marca usa otro color en cada uno (azul en claro,
   * dorado en oscuro): cada uno se ajusta igual hasta leerse.
   *
   * Con roles, `{ action, mark }` (`KapiAccentRoles`, cada uno un color o `{ light, dark }`): `action`
   * es lo de arriba (botones, enlaces, texto del activo) y `mark` el color de MARCA, la franja del
   * marco y los indicadores del activo, que va tal cual, sin oscurecer. Un indicador pide 3:1
   * (WCAG 1.4.11): donde la marca no llega queda en el color de acción. Sin `mark`, la marca es la
   * acción, como siempre.
   */
  accent?: KapiAccentSetting | undefined;
  /**
   * Familias de tono propias de la app: colores semánticos nuevos (`navy`, `ember`…) que valen
   * donde un componente acepta `tone`. Cada una es `{ color }` (el esquema claro; el oscuro se
   * adapta solo hasta ser legible) o `{ light, dark }`; de `color` salen el tinte, el borde y la
   * tinta, o se fijan a mano. Para que `tone="navy"` compile hay que declararla en
   * `KapiCustomTones` (ver el README). Declararla fuera del componente o con `useMemo`: un objeto
   * nuevo por render recalcula el tema. Los contrastes se miden con `checkToneFamilyContrast`.
   */
  toneFamilies?: KapiToneFamilies | undefined;
  /**
   * Densidad de la interfaz: qué tan apretados o holgados son los controles. `compact` es para
   * pantallas administrativas con mucha información, `comfortable` para portales públicos y uso
   * táctil; `default` (lo de siempre) no cambia nada. Mueve los tres tamaños de control
   * (`--kapi-ctl-h-sm`, `--kapi-ctl-h` y `--kapi-ctl-h-lg`) escribiendo `data-density` en la raíz,
   * sin estilos inline, así que el CSS de la app sigue ganando. Con puntero táctil los controles
   * no bajan de `--kapi-tap` (44px) en ninguna densidad. Es un ajuste de la app, no una preferencia
   * de la persona: no se guarda. No reemplaza a `size` (que elige un tamaño de UN control).
   */
  density?: KapiDensity | undefined;
  /**
   * Botón que dispara el arrastre para scrollear en TODA la app: `"primary"` (el izquierdo),
   * `"secondary"` (el derecho) o `"both"`. Lo lee cada área que scrollea con `useDragScroll` (hoy
   * `KapiTable`), así el gesto es el mismo en toda la app; un área lo afina con su opción `trigger`.
   * Precedencia: default < esta raíz < `trigger` del área. Una raíz anidada sin valor hereda el de la
   * de arriba. Con el primario hay umbral de 5px (la selección de texto sigue normal hasta ahí), el
   * click que cierra el arrastre se traga, y el área con desborde real muestra `cursor: grab`.
   * @default "secondary"
   */
  dragScrollTrigger?: KapiDragScrollTrigger | undefined;
  /**
   * Tema con el que arranca la app si la persona todavía no eligió uno (`"light"`, `"dark"` o
   * `"system"`): `"light"` empieza claro aunque el SO esté en oscuro. NO se guarda; lo que la persona
   * elige sí, y desde ahí gana. Pasa el mismo valor al script de arranque
   * (`kapiThemeBoot({ defaultPreference })`) para que el primer cuadro no destelle. @default "system"
   */
  defaultThemePreference?: KapiThemePreference | undefined;
  /**
   * Tema que impone la APP: `"light"` o `"dark"`. Gana sobre lo guardado y sobre el sistema.
   *
   * Es para una app host que ya tiene su propio modo oscuro. Sin esto la raíz decide sola —con
   * `localStorage` y `prefers-color-scheme`— y las dos quedan desincronizadas: el host se va a
   * oscuro y lo de la librería se queda en claro, con la tinta clara sobre el fondo oscuro. Medido
   * en un front real: **2,87:1, por debajo del 4,5:1 de WCAG AA**; con el tema sincronizado, 7,00:1.
   *
   * NO SE GUARDA, igual que `density`: es un ajuste de la app, no una preferencia de la persona, y
   * `preference` sigue siendo la que ella eligió. Sin esta prop nada cambia.
   *
   * Y OJO CON LOS INTERRUPTORES DE TEMA DE ADENTRO: con `theme` puesto, un `setTheme()` de un
   * componente del subárbol guarda la preferencia pero no mueve nada, porque lo que se ve es esta
   * prop. Un botón de tema propio parecería roto. Si la app impone el tema, el interruptor es suyo:
   * escondelo o hacelo cambiar el valor que le pasás acá.
   */
  theme?: KapiTheme | undefined;
  /**
   * La raíz OCUPA LA VENTANA en vez de medir lo que su contenido: `100dvh`, recorta, y pinta el
   * fondo de página. Es el mismo marco que monta `KapiShell`, sin su rail, su panel ni su menú de
   * clic derecho.
   *
   * Para qué: una app que ES la página entera pero arma su propio layout —por ejemplo con una
   * cabecera de ancho completo por encima del panel, que `KapiShell` no puede dar porque su panel
   * y su contenido son hermanos de una fila flex—. Sin esto hay que empatarle a mano la
   * especificidad a `.kapi.kapi--embed` (0,2,0) desde la app.
   *
   * Una raíz así apila en COLUMNA (lleva además la clase `kapi--app`) y sus hijos se estiran a lo
   * ancho: cabecera arriba, cuerpo abajo. `.kapi` es una fila porque `KapiShell` necesita el riel
   * al lado del contenido, y en una fila cada hijo se medía por su contenido. Medido antes del
   * arreglo en una app real: 749px de una ventana de 1360.
   *
   * El default sigue siendo embeber, que es para lo que existe `KapiRoot`.
   * @default false
   */
  fullscreen?: boolean | undefined;
};

/**
 * Raíz mínima para embeber componentes en una página que ya existe (una isla en un sitio hecho con
 * otra cosa, un formulario dentro de un CMS). Es un `.kapi` como el de `KapiShell` —tokens, tema,
 * fuente, `dir` y raíz de portales— pero sin el marco de la app: no ocupa la ventana, no recorta
 * ni pinta fondo de página, y no trae rail, panel ni menú de clic derecho. Mide lo que su contenido.
 *
 * Los overlays sin ancla que se abren adentro (modal, offcanvas, confirm, paleta de comandos,
 * toasts) se montan en ESTA raíz: con varias raíces en una página, cada una se queda con los suyos.
 * Para una app entera va `KapiShell`; con `fullscreen` esta raíz ocupa la ventana igual que él,
 * para una app que arma su propio layout (por ejemplo con cabecera de ancho completo).
 *
 *   <KapiRoot>
 *     <KapiButton onClick={…}>Inscribirme</KapiButton>
 *   </KapiRoot>
 */
export const KapiRoot = ({
  children,
  className,
  storageNamespace,
  brandTheme,
  institution,
  accent,
  toneFamilies,
  density,
  dragScrollTrigger,
  theme,
  defaultThemePreference,
  style,
  ref,
  fullscreen = false,
  ...rest
}: KapiRootProps) => {
  const wiring = useKapiRootWiring({
    storageNamespace,
    brandTheme,
    institution,
    accent,
    toneFamilies,
    density,
    dragScrollTrigger,
    theme,
    defaultThemePreference,
    style,
    ref
  });
  return (
    <KapiRootScope wiring={wiring}>
      <div
        {...(wiring.dir ? { dir: wiring.dir } : {})}
        {...rest}
        className={joinClasses("kapi", fullscreen ? "kapi--app" : "kapi--embed", className)}
        {...wiring.attrs}
      >
        {children}
      </div>
    </KapiRootScope>
  );
};
