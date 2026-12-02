import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

/*
 * Las convenciones de API, hechas gate.
 *
 * Por qué existe. El resto de las convenciones del design system ya se sostienen solas:
 * `publicApi.test.ts` fija los exports nombre por nombre, `cssOwnership` impide dos dueños de una
 * clase, `tokensSource` prohíbe declarar tokens fuera del paquete, `gapSource` caza un largo sin
 * unidad, `deprecationPointer` exige que un `@deprecated` diga con qué reemplazarlo. Todo eso es
 * mecánico y está cubierto.
 *
 * Lo que NO estaba cubierto es justo lo que define cómo se SIENTE usar la librería: que `tone`
 * sea siempre un color, que el contrato de apertura de un overlay sea el mismo en todos, que
 * `onChange` entregue el valor salvo cuando el componente es un `<input>` de verdad. Esas reglas
 * estaban escritas en CLAUDE.md y sostenidas por disciplina, no por un test.
 *
 * Y la disciplina ya falló una vez: `KapiChatDivider` usaba `tone="day" | "unread"`, que no es un
 * color, y pasó todos los gates durante meses porque ninguno miraba eso. Una convención que nadie
 * verifica es una convención que se erosiona; este archivo la convierte en un error de CI.
 *
 * `propsDocCoverage.test.mjs` verifica que cada prop TENGA descripción. Este verifica que cada
 * prop CUMPLA la convención. Comparten el mismo extractor, que ya resuelve los literales detrás
 * de un alias de tipo (`literals`) y resume el passthrough nativo (`native`).
 *
 * Cómo agregar una excepción: va al mapa que corresponda, con el motivo escrito. Una excepción
 * sin motivo no sirve de nada dentro de seis meses, que es exactamente el problema que este
 * archivo vino a resolver.
 */

const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";

/**
 * Valores que puede tomar un color semántico. Son los de `KapiTone` (`src/components/tone.ts`)
 * más `error`, el alias viejo de `danger` que todavía se acepta, y `auto`, con el que
 * `KapiAvatar` deriva el color del nombre.
 */
const TONOS = new Set(["neutral", "primary", "success", "info", "warning", "danger", "error", "auto"]);

/**
 * Vocabulario de tamaño: la escala compartida `xs · sm · md · lg · xl` (`KapiSize`,
 * `src/components/scaleLogic.ts`). `full` sólo lo usan los modales, que ocupan la pantalla entera.
 */
const TAMANOS = new Set(["xs", "sm", "md", "lg", "xl", "full"]);

/**
 * Props `size` que no son el tamaño de un CONTROL, con el motivo. El vocabulario de arriba es la
 * escala de alto de los controles (botón, input, select); la familia de texto elige un cuerpo de
 * letra de la escala `--kapi-fs-*` (`3xs` a `4xl`), que es otro eje con otros doce escalones.
 */
const TAMANO_EXENTO = new Map(
  ["KapiText.size", "KapiTitle.size", "KapiAnchor.size"].map((clave) => [
    clave,
    "es un cuerpo de letra de la escala tipográfica `--kapi-fs-*` (3xs a 4xl), no el alto de un " +
      "control. Forzarlo a sm/md/lg dejaría sin nombre a la mitad de los tamaños de texto que hay."
  ])
);

/**
 * Props `tone` que aceptan valores que no son un color, con el motivo. Las props `@deprecated` no
 * entran acá: son el eje viejo por definición y el gate las saltea solo.
 */
const TONO_EXENTO = new Map([
  [
    "KapiBadge.tone",
    "retrocompatibilidad: antes de la convergencia el color iba en `variant` y la forma en " +
      "`tone`, así que las dos props siguen aceptando los dos ejes hasta 1.0. `resolveBadgeLook` " +
      "decide cuál es cuál."
  ],
  [
    "KapiConfirm.tone",
    "`question` es el rol semántico de un diálogo que pregunta (el default, sin color de alarma). " +
      "Es un tono de verdad, sólo que propio de este componente."
  ]
]);

/**
 * Componentes con `open` que no siguen el contrato de overlay, con el motivo. Son los que tienen
 * `open` sin SER un overlay descartable.
 */
const APERTURA_EXENTA = new Map([
  [
    "KapiCollapse",
    "no trae disparador: es la pieza desnuda que pliega contenido, y el botón lo pone la app. " +
      "Nada de adentro puede cerrarlo, así que `onClose` sería una prop muerta y `defaultOpen` " +
      "prometería un estado interno que no existe. Mismo criterio que `KapiLoading`."
  ],
  [
    "KapiLoading",
    "el usuario no puede cerrarlo: tapa la pantalla mientras algo carga y lo baja quien lo subió. " +
      "La convención pide `onClose` sólo si el usuario puede cerrar."
  ],
  [
    "KapiRailAccount",
    "no es un overlay: es el botón que lo dispara. Su `open` sólo alimenta `aria-expanded`; el " +
      "menú lo pone la app (normalmente `KapiAccountMenu`, que sí tiene `open`/`onClose`)."
  ]
]);

/**
 * Componentes que no aceptan `className`/`style` a propósito, con el motivo: no dibujan ninguna
 * caja propia, así que no hay elemento donde ponerlos.
 */
const SIN_CAJA_EXENTO = new Map([
  ["KapiContextSections", "devuelve un Fragment: no tiene elemento raíz donde poner una clase."],
  ["KapiDialogHost", "monta los diálogos imperativos; no dibuja nada propio."],
  ["KapiLocaleProvider", "es un provider de contexto: no emite DOM."],
  ["KapiOffcanvasStack", "es la pila imperativa (`push`/`close`); los paneles son los que dibujan."],
  ["KapiOverlayPortal", "es el portal: su hijo es el que dibuja."],
  ["KapiPortalRootProvider", "es un provider de contexto: no emite DOM."],
  ["KapiThemeScript", "emite un `<script>` para evitar el flash de tema, no una caja."]
]);

/** Las razones de cierre (`src/components/closeReason.ts`). */
const RAZONES = new Set([
  "escape",
  "outside",
  "backdrop",
  "close-button",
  "cancel",
  "item-selected",
  "unavailable"
]);

/**
 * Overlays que emiten UNA sola razón a propósito, con el motivo. Son los que tienen un único
 * camino de cierre de verdad; el resto tiene que emitir más de una o reenviar la que recibe.
 */
const RAZON_UNICA_EXENTA = new Map([
  [
    "KapiAlert",
    "tiene un solo camino de cierre: la X que dibuja cuando le pasás `onClose`. No tiene fondo, no " +
      "escucha Escape y no es descartable de otra forma, así que `close-button` es la única razón " +
      "posible."
  ],
  [
    "KapiWizard",
    "no es un overlay: es un flujo inline. Su `onClose` es opcional y lo llama sólo el «Cancelar» " +
      "del primer paso, que es un abandono deliberado."
  ]
]);

/** Primer parámetro declarado de una prop función, o `null` si no se puede leer. */
const primerParametro = (type) => {
  const m = /\(([^)]*)\)\s*=>/.exec(type ?? "");
  if (!m) return null;
  const arg = m[1].split(",")[0]?.trim();
  if (!arg) return null;
  const i = arg.indexOf(":");
  return i === -1 ? arg : arg.slice(i + 1).trim();
};

const leerComponentes = () => {
  const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
  const { components } = extractPropsDoc(program, join(SRC, "index.ts"), { root: SRC });
  expect(components.length).toBeGreaterThan(0);
  return components;
};

/** Props propias que siguen vivas (una `@deprecated` es un alias y no se juzga por la convención). */
const vivas = (component) => component.props.filter((p) => !p.deprecated);

/**
 * Tipos nativos cuyo `onChange` es el del propio elemento: son los tres controles de formulario
 * que React tipa con su propio `onChange`, así que el componente lo reenvía tal cual.
 */
const PASSTHROUGH_DE_CONTROL = ["InputHTMLAttributes", "TextareaHTMLAttributes", "SelectHTMLAttributes"];

/**
 * Mensaje si el componente rompe el contrato de `onChange`, o `null` si lo cumple.
 *
 * Vive aparte y es puro para poder probarlo con componentes sintéticos, y esa prueba no es un
 * lujo: la primera versión de esta regla detectaba el evento con `/\bEvent</`, y ese `\b` no
 * matchea nunca —en `ChangeEvent<…>` no hay límite de palabra entre la `e` y la `E`—, así que el
 * gate pasaba en verde sin mirar un solo componente. Un gate que no puede fallar no es un gate.
 */
export const violaContratoDeOnChange = (component) => {
  const onChange = vivas(component).find((p) => p.name === "onChange");
  if (!onChange) return null;
  const arg = primerParametro(onChange.type);
  if (!arg || !/Event</.test(arg)) return null;
  if (component.native?.sources?.some((s) => PASSTHROUGH_DE_CONTROL.includes(s))) return null;
  return (
    `${component.name}.onChange entrega \`${arg}\` sin ser un envoltorio de un control nativo ` +
    `(${component.file}). Entregá el valor ya tipado, o declará el passthrough de ` +
    `\`${PASSTHROUGH_DE_CONTROL.join("` / `")}\`.`
  );
};

/**
 * Mensajes de las props `tone`/`*Tone` del componente que aceptan algo que no es un color.
 * Devuelve una lista porque un componente puede tener varias (`tone`, `badgeTone`, `iconTone`).
 */
export const violaTono = (component) =>
  vivas(component)
    .filter((p) => /^tone$|Tone$/.test(p.name) && p.literals?.length)
    .filter((p) => !TONO_EXENTO.has(`${component.name}.${p.name}`))
    .map((p) => ({ p, ajenos: p.literals.filter((v) => !TONOS.has(v)) }))
    .filter(({ ajenos }) => ajenos.length)
    .map(
      ({ p, ajenos }) =>
        `${component.name}.${p.name} acepta [${ajenos.join(" | ")}], que no son colores ` +
        `(${component.file}). Un eje que no es color se llama \`variant\`; si de verdad es un ` +
        `color, sumalo a \`KapiTone\` en src/components/tone.ts.`
    );

/**
 * Mensaje si el overlay mezcla los dos contratos de apertura, o `null` si cumple.
 *
 * Cuál toca lo decide si el componente sabe manejar su propio estado: con `defaultOpen` es la
 * tríada genérica `open`/`defaultOpen`/`onOpenChange`; sin él, la app es la dueña y avisa con
 * `onClose`. Mezclarlos deja al consumidor adivinando cuál mirar.
 */
export const violaAperturaDeOverlay = (component) => {
  const n = vivas(component).map((p) => p.name);
  if (!n.includes("open") || APERTURA_EXENTA.has(component.name)) return null;
  const problema = n.includes("defaultOpen")
    ? !n.includes("onOpenChange")
      ? "tiene `defaultOpen` pero no `onOpenChange`"
      : n.includes("onClose")
        ? "mezcla los dos contratos: tiene `defaultOpen` y `onClose`"
        : null
    : !n.includes("onClose")
      ? "tiene `open` sin `defaultOpen` ni `onClose`, así que nadie puede enterarse del cierre"
      : null;
  return problema ? `${component.name} ${problema} (${component.file}).` : null;
};

/** Mensajes de las props `size` del componente que usan un nombre fuera del vocabulario. */
export const violaVocabularioDeSize = (component) =>
  vivas(component)
    .filter((p) => p.name === "size" && p.literals?.length)
    .filter((p) => !TAMANO_EXENTO.has(`${component.name}.${p.name}`))
    .map((p) => p.literals.filter((v) => !TAMANOS.has(v)))
    .filter((ajenos) => ajenos.length)
    .map(
      (ajenos) =>
        `${component.name}.size acepta [${ajenos.join(" | ")}] (${component.file}). El ` +
        `vocabulario es ${[...TAMANOS].join(" · ")}; un subconjunto está bien, un nombre nuevo no.`
    );

/**
 * Un componente que no deja personalizar su caja: le falta `className`, `style`, o los dos.
 *
 * Por qué las dos mitades son una sola regla. Que falte UNA de las dos es una sorpresa —el
 * consumidor descubre el hueco recién cuando lo necesita— y medido antes del gate eran dos en 126
 * (`KapiNavBadge` y `KapiTabPanel`, los dos dibujan caja). Que falten LAS DOS no lo miraba nada, así
 * que un componente nuevo que se olvidara el passthrough entero pasaba en verde: la regla anterior
 * comparaba una contra la otra y "ninguna" las hacía iguales.
 *
 * Los que heredan atributos nativos (`native.count`) ya traen las dos. Los que no dibujan ninguna
 * caja —un provider, un portal, un Fragment— no pueden aceptar ninguna, y van en `SIN_CAJA_EXENTO`
 * con el motivo.
 */
export const noDejaPersonalizarLaCaja = (component) => {
  if (component.native?.count || SIN_CAJA_EXENTO.has(component.name)) return null;
  const n = vivas(component).map((p) => p.name);
  const faltan = ["className", "style"].filter((k) => !n.includes(k));
  if (!faltan.length) return null;
  const lista = faltan.map((k) => `\`${k}\``).join(" ni ");
  return (
    `${component.name} no acepta ${lista} (${component.file}). Si dibuja una caja, van los dos; ` +
    `si no dibuja ninguna, va en SIN_CAJA_EXENTO con el motivo.`
  );
};

/**
 * Un overlay cuyo `onClose` promete una razón y cuyo cuerpo la colapsa a una sola constante.
 *
 * Por qué hace falta mirar el CUERPO. La regla de más abajo verifica la FIRMA, y eso no alcanza:
 * `KapiCanvasForm` declaraba `(reason: KapiCloseReason) => void`, pasaba el `onClose` del
 * consumidor a su `KapiOffcanvas` —que ya calculaba bien la razón— y el envoltorio del medio la
 * recibía y la tiraba, clavando `onClose("escape")`. El tipo decía la verdad y el cuerpo mentía, así
 * que el gate pasaba en verde mientras la X, el fondo y el botón Cancelar llegaban todos como un
 * Escape accidental, que es justo la distinción que la razón existe para dar.
 *
 * Qué mira. Un componente cumple si emite más de una razón literal (tiene varios caminos y los
 * distingue) o si reenvía la que recibe (`onClose(reason)`, o le pasa su propio `onClose` a un
 * hijo). Si emite exactamente una y nunca reenvía, o tiene un solo camino de cierre de verdad
 * —y entonces va en `RAZON_UNICA_EXENTA` con el motivo— o está colapsando los demás.
 *
 * Lo que NO caza, dicho de frente. Un componente que emite tres razones puede igual poner la
 * equivocada en un camino: eso lo cubre un test por camino, no un escáner, y por eso los doce
 * overlays tienen el suyo. Y el conteo de literales es textual —cuenta cualquier string del archivo
 * que sea una razón, aunque esté en un comentario o en un tipo—, así que puede contar de más y dejar
 * pasar un colapso. Erra del lado de no molestar: esta regla cierra el caso concreto que ya pasó,
 * que es el de colapsar todo a una.
 */
export const colapsaLaRazon = (component, leer = (f) => readFileSync(join(SRC, f), "utf8")) => {
  const onClose = vivas(component).find((p) => p.name === "onClose");
  if (!onClose || !/KapiCloseReason/.test(onClose.type ?? "")) return null;
  if (RAZON_UNICA_EXENTA.has(component.name)) return null;

  const src = leer(component.file);
  const literales = new Set(
    [...src.matchAll(/["']([a-z-]+)["']/g)].map((m) => m[1]).filter((v) => RAZONES.has(v))
  );
  if (literales.size > 1) return null;

  // El reenvío se ata a la misma línea a propósito: con `\s*` el `{\n  onClose,` del propio
  // destructuring contaba como reenvío y la regla no cazaba nada.
  const reenvia =
    /\bonClose\s*\??\.?\(\s*[A-Za-z_$][\w$]*\s*\)/.test(src) ||
    /[=:?][ \t]*onClose[ \t]*[;,):]/.test(src) ||
    /onClose=\{[ \t]*onClose[ \t]*\}/.test(src);
  if (reenvia) return null;

  const emite = literales.size === 1 ? `sólo \`${[...literales][0]}\`` : "ninguna razón";
  return (
    `${component.name}.onClose promete una razón y emite ${emite} (${component.file}). ` +
    `Reenviá la que recibís (\`onClose(reason)\`) o emitila por camino; si de verdad tiene un ` +
    `solo camino de cierre, va en RAZON_UNICA_EXENTA con el motivo.`
  );
};

/** Componente sintético para las pruebas negativas: sólo lo que las reglas miran. */
const falso = (props, { name = "KapiFalso", sources = [] } = {}) => ({
  name,
  file: "falso.tsx",
  native: { sources },
  props
});

describe("convenciones de API", () => {
  const components = leerComponentes();

  it("`tone` siempre es un color semántico", () => {
    expect(components.flatMap(violaTono)).toEqual([]);
  });

  it("un overlay se abre y se cierra siempre igual", () => {
    expect(components.map(violaAperturaDeOverlay).filter(Boolean)).toEqual([]);
  });

  it("`onChange` entrega el valor, salvo en los envoltorios de un control nativo", () => {
    // Un compuesto entrega lo que el consumidor eligió ya tipado; un envoltorio de un control
    // nativo entrega el evento, como lo haría el elemento pelado. La diferencia se nota al
    // escribir el handler, así que la regla es que se pueda deducir de qué componente es.
    expect(components.map(violaContratoDeOnChange).filter(Boolean)).toEqual([]);
  });

  it("`size` usa un solo vocabulario", () => {
    expect(components.flatMap(violaVocabularioDeSize)).toEqual([]);
  });

  it("todo componente que dibuja una caja acepta `className` y `style`", () => {
    expect(components.map(noDejaPersonalizarLaCaja).filter(Boolean)).toEqual([]);
  });

  it("`onClose` dice por qué se cerró", () => {
    // Sin la razón, la app no distingue "apretó Cancelar" de "se le fue el dedo al fondo", y no
    // puede preguntar "¿descartás los cambios?" sólo cuando corresponde. El veto ya lo da el modo
    // controlado; lo que faltaba era saber qué pasó.
    const malas = [];
    for (const c of components) {
      const onClose = vivas(c).find((p) => p.name === "onClose");
      if (!onClose || /KapiCloseReason/.test(onClose.type ?? "")) continue;
      malas.push(
        `${c.name}.onClose no recibe la razón (${c.file}). Tipalo ` +
          `\`(reason: KapiCloseReason) => void\` y pasá la razón en cada camino de cierre.`
      );
    }
    expect(malas).toEqual([]);
  });

  it("`onClose` no colapsa la razón a una constante", () => {
    expect(components.map((c) => colapsaLaRazon(c)).filter(Boolean)).toEqual([]);
  });

  it("cada excepción nombra el componente que la pide", () => {
    // Una excepción que sobrevive al componente que la justificaba es ruido que nadie borra.
    const nombres = new Set(components.map((c) => c.name));
    const huerfanas = [
      ...[...TONO_EXENTO.keys()].map((k) => k.split(".")[0]),
      ...APERTURA_EXENTA.keys(),
      ...RAZON_UNICA_EXENTA.keys(),
      ...SIN_CAJA_EXENTO.keys()
    ].filter((n) => !nombres.has(n));
    expect(huerfanas).toEqual([]);
  });
});

/*
 * Las pruebas de arriba dicen «la librería cumple». Estas dicen «la regla puede detectar que no
 * cumple», que NO es lo mismo y es lo que de verdad sostiene al gate.
 *
 * Existen porque ya pasó: la regla de `onChange` nació con un `/\bEvent</` que no matchea nunca,
 * salteaba los 126 componentes y pasaba en verde sin mirar nada, mientras el CHANGELOG la
 * anunciaba como gateada. Una regla rota y una librería impecable se ven exactamente igual desde
 * las pruebas de arriba. Cada regla nueva entra acá con su caso que falla.
 */
describe("las reglas pueden fallar de verdad", () => {
  it("`tone`: detecta valores que no son color, y respeta deprecadas y exenciones", () => {
    expect(violaTono(falso([{ name: "tone", literals: ["day", "unread"] }]))).toHaveLength(1);
    expect(violaTono(falso([{ name: "tone", literals: ["day", "unread"] }]))[0]).toMatch(
      /KapiFalso\.tone acepta \[day \| unread\]/
    );
    // Un sufijo `*Tone` también cuenta: así se detectó `badgeTone`.
    expect(violaTono(falso([{ name: "badgeTone", literals: ["on", "off"] }]))).toHaveLength(1);

    // Deja pasar: colores, un subconjunto, el alias legado `error`, y `auto` de KapiAvatar.
    expect(violaTono(falso([{ name: "tone", literals: ["danger", "info"] }]))).toEqual([]);
    expect(violaTono(falso([{ name: "tone", literals: ["error", "auto"] }]))).toEqual([]);
    // Una prop deprecada es el eje viejo por definición, no se juzga.
    expect(violaTono(falso([{ name: "tone", literals: ["solid"], deprecated: "usar `variant`" }]))).toEqual(
      []
    );
    // Y una exención escrita se respeta por nombre de componente.
    expect(violaTono(falso([{ name: "tone", literals: ["solid"] }], { name: "KapiBadge" }))).toEqual([]);
  });

  it("`open`: detecta los tres contratos rotos, y respeta las exenciones", () => {
    const props = (...nombres) => nombres.map((name) => ({ name }));

    expect(violaAperturaDeOverlay(falso(props("open", "defaultOpen")))).toMatch(
      /`defaultOpen` pero no `onOpenChange`/
    );
    expect(violaAperturaDeOverlay(falso(props("open", "defaultOpen", "onOpenChange", "onClose")))).toMatch(
      /mezcla los dos contratos/
    );
    expect(violaAperturaDeOverlay(falso(props("open")))).toMatch(/sin `defaultOpen` ni `onClose`/);

    // Deja pasar: los dos contratos bien formados, y lo que no es un overlay.
    expect(violaAperturaDeOverlay(falso(props("open", "defaultOpen", "onOpenChange")))).toBeNull();
    expect(violaAperturaDeOverlay(falso(props("open", "onClose")))).toBeNull();
    expect(violaAperturaDeOverlay(falso(props("value", "onChange")))).toBeNull();
    expect(violaAperturaDeOverlay(falso(props("open"), { name: "KapiLoading" }))).toBeNull();
  });

  it("`onChange`: detecta el evento de React sin passthrough de control nativo", () => {
    const conOnChange = (type, sources) => falso([{ name: "onChange", type }], { sources });

    expect(violaContratoDeOnChange(conOnChange("(event: ChangeEvent<HTMLDivElement>) => void", []))).toMatch(
      /KapiFalso\.onChange/
    );
    expect(
      violaContratoDeOnChange(conOnChange("(event: React.FormEvent<HTMLFormElement>) => void", []))
    ).toMatch(/KapiFalso\.onChange/);

    // Deja pasar: los tres envoltorios de control nativo, y cualquier `onChange` de valor.
    for (const source of PASSTHROUGH_DE_CONTROL) {
      expect(
        violaContratoDeOnChange(conOnChange("(event: ChangeEvent<HTMLElement>) => void", [source]))
      ).toBeNull();
    }
    expect(violaContratoDeOnChange(conOnChange("(value: string) => void", []))).toBeNull();
  });

  it("`onClose`: detecta el cuerpo que colapsa la razón, y respeta reenvíos y exenciones", () => {
    const onClose = { name: "onClose", type: "(reason: KapiCloseReason) => void" };
    const leer = (texto) => () => texto;

    // una sola razón literal y sin reenviar: es el bug que ya pasó
    expect(colapsaLaRazon(falso([onClose]), leer('onClose("escape");'))).toMatch(/emite sólo `escape`/);
    // ninguna razón
    expect(colapsaLaRazon(falso([onClose]), leer("onClose();"))).toMatch(/emite ninguna razón/);
    // más de una: distingue sus caminos
    expect(colapsaLaRazon(falso([onClose]), leer('onClose("escape"); onClose("backdrop");'))).toBeNull();
    // reenvía la que recibe
    expect(colapsaLaRazon(falso([onClose]), leer('x("escape"); onClose(reason);'))).toBeNull();
    expect(colapsaLaRazon(falso([onClose]), leer("onClose?.(razonQueSea);"))).toBeNull();
    // le pasa su propio onClose a un hijo, o lo aliasa
    expect(colapsaLaRazon(falso([onClose]), leer("const pedir = loading ? noop : onClose;"))).toBeNull();
    expect(colapsaLaRazon(falso([onClose]), leer("<Hijo onClose={onClose} />"))).toBeNull();
    // El destructuring NO cuenta como reenvío. Son dos guardas: `{` no está en la clase del prefijo,
    // y el espacio es de la misma línea. Con la forma original —`{` en la clase Y `\s*`, que cruza el
    // salto— `{\n  onClose,` matcheaba, el detector decía que TODOS reenviaban y la regla no cazaba
    // nada. Por eso el fixture pone `onClose` primero en el destructuring: con otra prop delante no
    // reproduce el bug, y el test pasa en verde con la regla rota.
    expect(
      colapsaLaRazon(falso([onClose]), leer('const {\n  onClose,\n  open,\n} = props;\nonClose("escape");'))
    ).toMatch(/emite sólo `escape`/);
    // sin `onClose`, o con un `onClose` que no promete razón: no aplica
    expect(colapsaLaRazon(falso([]), leer('onClose("escape");'))).toBeNull();
    expect(
      colapsaLaRazon(falso([{ name: "onClose", type: "() => void" }]), leer('onClose("escape");'))
    ).toBeNull();
    // exento por tener un solo camino de cierre de verdad
    expect(
      colapsaLaRazon(falso([onClose], { name: "KapiAlert" }), leer('onClose("close-button");'))
    ).toBeNull();
  });

  it("`className`/`style`: detecta que falte una, que falten las dos, y respeta passthrough y exenciones", () => {
    const clase = { name: "className", type: "string | undefined" };
    const estilo = { name: "style", type: "CSSProperties | undefined" };

    // las dos: pasa
    expect(noDejaPersonalizarLaCaja(falso([clase, estilo]))).toBeNull();
    // una sola: falla, y nombra la que falta
    expect(noDejaPersonalizarLaCaja(falso([clase]))).toMatch(/no acepta `style`/);
    expect(noDejaPersonalizarLaCaja(falso([estilo]))).toMatch(/no acepta `className`/);
    // ninguna: falla nombrando las dos. La regla anterior lo dejaba pasar, porque comparaba una
    // contra la otra y "ninguna" las hacía iguales.
    expect(noDejaPersonalizarLaCaja(falso([]))).toMatch(/no acepta `className` ni `style`/);
    // passthrough nativo: ya las trae
    expect(
      noDejaPersonalizarLaCaja({ ...falso([]), native: { count: 3, sources: ["HTMLAttributes"] } })
    ).toBeNull();
    // exento por no dibujar caja
    expect(noDejaPersonalizarLaCaja(falso([], { name: "KapiLocaleProvider" }))).toBeNull();
    // una prop deprecada no cuenta como aceptada
    expect(noDejaPersonalizarLaCaja(falso([clase, { ...estilo, deprecated: "usar className" }]))).toMatch(
      /no acepta `style`/
    );
  });

  it("`size`: detecta un nombre fuera del vocabulario", () => {
    expect(violaVocabularioDeSize(falso([{ name: "size", literals: ["tiny", "huge"] }]))).toHaveLength(1);
    expect(violaVocabularioDeSize(falso([{ name: "size", literals: ["tiny", "huge"] }]))[0]).toMatch(
      /KapiFalso\.size acepta \[tiny \| huge\]/
    );
    // `middle` es el caso real: Ant Design lo retiró justamente por ser el raro del vocabulario.
    expect(violaVocabularioDeSize(falso([{ name: "size", literals: ["middle"] }]))).toHaveLength(1);

    // Deja pasar: el vocabulario entero y cualquier subconjunto.
    expect(violaVocabularioDeSize(falso([{ name: "size", literals: ["sm", "md", "lg", "full"] }]))).toEqual(
      []
    );
    expect(violaVocabularioDeSize(falso([{ name: "size", literals: ["sm", "md"] }]))).toEqual([]);

    // La escala tipográfica es la excepción documentada, y sólo para la familia de texto.
    const escala = [{ name: "size", literals: ["xs", "4xl"] }];
    expect(violaVocabularioDeSize(falso(escala, { name: "KapiText" }))).toEqual([]);
    expect(violaVocabularioDeSize(falso(escala, { name: "KapiButton" }))).toHaveLength(1);
  });
});
