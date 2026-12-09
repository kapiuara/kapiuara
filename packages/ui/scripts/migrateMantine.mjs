// Codemod Mantine / reactstrap → @kapiuara/ui (lógica pura).
//
// POR QUÉ UN PARSER Y NO TEXTO. `renameBrand.mjs` reemplaza tokens, así que le alcanza con texto. Éste
// reestructura JSX: renombra etiquetas, reescribe atributos, mueve props a un `render` y decide por
// ámbito de import. Con regex, `<Text` también matchearía `<TextInput`, un `Text` local, un string o un
// comentario, y un `>` dentro de `style={{ a: b > c }}` partiría el atributo. Se usa el `typescript` que
// el paquete ya tiene como devDependency (cero dependencias nuevas, cero de runtime): el parser LOCALIZA
// y el texto original se EDITA por rangos, así que el formato, los comentarios y las líneas de cada
// archivo quedan como estaban.
//
// QUÉ GARANTIZA.
//   1. Atómico por elemento: o se traducen TODAS las props de un elemento o no se toca ninguna. Una
//      prop sin traducir pasaría al DOM como atributo desconocido y fallaría en silencio.
//   2. Atómico por familia: `Table` con sus `Table.*` y `Row` con sus `Col` se migran enteros o no se
//      migran. Un `KapiSheetRow` dentro de un `<Table>` de Mantine (o al revés) queda sin estilo.
//   3. Sólo mira identificadores que vienen de `@mantine/core` o `reactstrap` (con alias). Un `Text`
//      local, el `Box` de MUI o `Typography.Text` no existen para él.
//   4. Lo que no traduce lo REPORTA con línea y sugerencia. Nunca adivina.
//   5. La salida se vuelve a parsear: lo que no es JS/TSX válido no se devuelve.
import { readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import ts from "typescript";

export const MANTINE = "@mantine/core";
export const REACTSTRAP = "reactstrap";
export const KAPI = "@kapiuara/ui";

/**
 * Espaciado con nombre del tema por defecto de Mantine, en px. Es la MISMA tabla que `NAMED_SPACING` de
 * `src/components/layout/gapSource.test.ts` (el gate que caza `gap="md"`): un test los ata, así hay una
 * sola verdad. Se traduce a px y no a `--kapi-space-N` porque la escala llega a 24px, salta a 28 y
 * después a 36: el `xl` (32px) no tiene token, y un número en px es exacto siempre.
 */
export const NAMED_SPACING = new Map([
  ["xs", 10],
  ["sm", 12],
  ["md", 16],
  ["lg", 20],
  ["xl", 32]
]);

/** Tamaños de letra del tema por defecto de Mantine, en px. */
export const MANTINE_FONT_PX = new Map([
  ["xs", 12],
  ["sm", 14],
  ["md", 16],
  ["lg", 18],
  ["xl", 20]
]);

/** Escala `--kapi-fs-*` que acepta `KapiTextSize`, por px (un test la ata a `tokens.css`). */
export const KAPI_FONT_BY_PX = new Map([
  [10.5, "3xs"],
  [11, "2xs"],
  [12, "xs"],
  [12.5, "sm"],
  [13, "base"],
  [13.5, "body"],
  [14, "md"],
  [15, "lg"],
  [17, "xl"],
  [19, "2xl"],
  [22, "3xl"],
  [28, "4xl"],
  [36, "5xl"]
]);

/** 16px: el tamaño por defecto de `Text` en Mantine. En Kapi eso es "heredar" (no escribir `size`). */
const MANTINE_DEFAULT_PX = 16;

const WEIGHTS = new Map([
  [400, "regular"],
  [500, "medium"],
  [600, "semibold"],
  [700, "bold"]
]);

const ALIGN = new Map([
  ["left", "start"],
  ["start", "start"],
  ["center", "center"],
  ["right", "end"],
  ["end", "end"],
  ["justify", "justify"]
]);

const AS_TEXT = new Set(["p", "span", "div", "small", "strong", "em", "code", "kbd"]);
const AS_BOX = new Set(["div", "section", "article", "aside", "header", "footer", "main", "nav", "span"]);

/** Un largo CSS que `pad` acepta tal cual (con unidad o función). Un número en string NO: lo descarta el navegador. */
const CSS_LENGTH = /^-?\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|ch)$|^(?:var|calc|clamp|min|max)\([^"'`{}]*\)$/;

const ROUTER_PROPS = [
  "to",
  "replace",
  "state",
  "relative",
  "reloadDocument",
  "preventScrollReset",
  "viewTransition"
];
const NAVLINK_PROPS = [...ROUTER_PROPS, "end", "caseSensitive"];
const NEXT_LINK_PROPS = ["href", "replace", "scroll", "prefetch"];

const SOURCE_EXTENSIONS = new Set([".js", ".jsx", ".tsx", ".mjs"]);
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "coverage"]);

/** Ayuda para lo que sí conocemos y no se traduce solo (inventario de «sin cubrir»). */
const SUGGEST = {
  Group: "KapiCluster (Mantine alinea al centro por defecto: revisa `align` y `wrap`)",
  Stack: "KapiStack (el gap por defecto de Mantine es 16px; el de Kapi, 12px: escribe `gap`)",
  SimpleGrid: "KapiGrid con `cols` o `min`",
  Grid: "KapiGrid columns={12} viewport + KapiCol",
  "Grid.Col": "KapiCol dentro de KapiGrid columns={12}",
  Center: "KapiCenter (aplica un gap de 12px por defecto)",
  Button: "KapiButton",
  Badge: "KapiBadge",
  ThemeIcon: "KapiIconTile (el ícono va en la prop `icon`, no como hijo)",
  Alert: "KapiAlert",
  Card: "KapiCard",
  Modal: "KapiModal",
  Select: "KapiSelect",
  Checkbox: "KapiCheckbox",
  Switch: "KapiSwitch",
  Tabs: "KapiTabs",
  Tooltip: "KapiTooltip",
  Pagination: "KapiPagination",
  Progress: "KapiProgress",
  Skeleton: "KapiSkeleton",
  Textarea: "KapiTextarea",
  TextInput: "KapiInput",
  Avatar: "KapiAvatar",
  Popover: "KapiPopover",
  Accordion: "KapiAccordion",
  ScrollArea: "KapiScrollArea",
  "Table.ScrollContainer":
    "no hace falta: KapiSheet ya scrollea (`maxHeight` fija el encabezado). Quita el contenedor."
};

/** Consejo por prop de estilo de Mantine que Kapi no tiene, para que el reporte diga qué hacer. */
const adviceFor = (name) => {
  if (/^(m|mt|mb|ml|mr|mx|my)$/.test(name))
    return "Kapi no tiene props de margen: el espacio entre hermanos es el `gap` del contenedor (KapiStack, KapiCluster, KapiGrid).";
  if (/^(pt|pb|pl|pr)$/.test(name))
    return "Sólo existen pad / padX / padY (los cuatro lados): usa `style` o una clase.";
  if (/^(p|px|py)$/.test(name))
    return "El relleno sólo existe en KapiBox (pad / padX / padY): envuelve el contenido en un KapiBox.";
  if (/^(w|h|miw|maw|mih|mah)$/.test(name)) return "No hay props de tamaño: usa `style` o una clase.";
  if (/^(bg|bd|bdrs|opacity|pos|display|flex)$/.test(name))
    return "No hay props de estilo: usa `style` o una clase.";
  if (/^(ff|lh|tt|td|fs|lts)$/.test(name)) return "Sin equivalente: usa `style` o una clase.";
  if (name === "hiddenFrom" || name === "visibleFrom")
    return "Sin equivalente: oculta con una media query en tu CSS o con `useMediaQuery` y render condicional.";
  if (name === "classNames" || name === "styles" || name === "unstyled")
    return "`classNames={{ parte: … }}` sólo existe en card, modal, table, select, shell, rail y pageheader: migra primero ese componente (ver «Estilar por partes» en el README).";
  if (name === "variant" || name === "color" || name === "gradient")
    return "Sin equivalente en esta primitiva.";
  return "Esta prop no tiene un equivalente conocido en este codemod.";
};

/* ───────────────────────── lectura de atributos ───────────────────────── */

const attrName = (attr) =>
  ts.isJsxNamespacedName(attr.name) ? `${attr.name.namespace.text}:${attr.name.name.text}` : attr.name.text;

/** Valor literal de un atributo, o `expr` si es dinámico: nunca se interpreta lo que no es literal. */
const readValue = (attr) => {
  const init = attr.initializer;
  if (!init) return { kind: "bool", value: true };
  if (ts.isStringLiteral(init)) return { kind: "string", value: init.text };
  if (ts.isJsxExpression(init) && init.expression) {
    const e = init.expression;
    if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e))
      return { kind: "string", value: e.text };
    if (ts.isNumericLiteral(e)) return { kind: "number", value: Number(e.text) };
    if (e.kind === ts.SyntaxKind.TrueKeyword) return { kind: "bool", value: true };
    if (e.kind === ts.SyntaxKind.FalseKeyword) return { kind: "bool", value: false };
    if (ts.isIdentifier(e)) return { kind: "identifier", value: e.text };
  }
  return { kind: "expr" };
};

/*
 * Style props de Mantine (`mt`, `p`, `w`, `ta`…). Kapi no las tiene y es deliberado: el espaciado
 * vive en los tokens y en los componentes de layout, no suelto en cada elemento. Pero BORRARLAS
 * cambiaría el dibujo, así que viajan a `style`, todas juntas en uno solo: un `style` por prop
 * sería el atributo repetido, el mismo defecto que tuvo `className` con `Code`.
 */
const ESPACIO_MANTINE_A_KAPI = new Map([
  // Medido: la escala de Mantine cae exacta en la de Kapi. xl (32px) no tiene token y se marca.
  ["xs", "5"], // 10px
  ["sm", "6"], // 12px
  ["md", "8"], // 16px
  ["lg", "10"] // 20px
]);

/** Una style prop → una propiedad CSS. */
const STYLE_PROPS = new Map([
  ["m", "margin"],
  ["mt", "marginTop"],
  ["mb", "marginBottom"],
  ["ml", "marginLeft"],
  ["mr", "marginRight"],
  ["ms", "marginInlineStart"],
  ["me", "marginInlineEnd"],
  ["p", "padding"],
  ["pt", "paddingTop"],
  ["pb", "paddingBottom"],
  ["pl", "paddingLeft"],
  ["pr", "paddingRight"],
  ["ps", "paddingInlineStart"],
  ["pe", "paddingInlineEnd"]
]);

/** Una style prop → DOS propiedades (los ejes). */
const STYLE_PROPS_EJE = new Map([
  ["mx", ["marginInlineStart", "marginInlineEnd"]],
  ["my", ["marginTop", "marginBottom"]],
  ["px", ["paddingInlineStart", "paddingInlineEnd"]],
  ["py", ["paddingTop", "paddingBottom"]]
]);

/*
 * Props booleanas que en Mantine son puro CSS. `fullWidth` es literalmente `width: 100%`: no hay
 * prop en Kapi porque el ancho lo decide el contenedor, pero borrarla cambiaría el dibujo. Entra
 * por la misma pasada que las style props para no abrir un segundo `style`.
 */
const STYLE_PROPS_BOOL = new Map([["fullWidth", [["width", '"100%"']]]]);

/** Style props que NO son espaciado: el valor viaja literal, sin pasar por la escala. */
const STYLE_PROPS_LITERAL = new Map([
  ["w", "width"],
  ["h", "height"],
  ["miw", "minWidth"],
  ["mih", "minHeight"],
  ["maw", "maxWidth"],
  ["mah", "maxHeight"],
  ["ta", "textAlign"],
  ["tt", "textTransform"],
  ["fs", "fontStyle"],
  ["fw", "fontWeight"],
  ["lh", "lineHeight"],
  ["opacity", "opacity"]
]);

const esStyleProp = (n) =>
  STYLE_PROPS.has(n) || STYLE_PROPS_EJE.has(n) || STYLE_PROPS_LITERAL.has(n) || STYLE_PROPS_BOOL.has(n);

/**
 * Valor de una style prop de espaciado, ya listo para el objeto `style`.
 * Devuelve `{ texto }` o `{ error }` cuando la escala no llega.
 */
const valorEspaciado = (v) => {
  if (v.kind === "string") {
    const token = ESPACIO_MANTINE_A_KAPI.get(v.value);
    if (token) return { texto: `"var(--kapi-space-${token})"` };
    return {
      error: `\`${v.value}\` no tiene token de espaciado equivalente`,
      consejo:
        v.value === "xl"
          ? "La escala de Kapi llega a 28px (`--kapi-space-14`); 32px no existe. Elegí uno o escribí el valor."
          : "Usá un token `--kapi-space-*` o un número."
    };
  }
  if (v.kind === "number") return { texto: String(v.value) };
  return { error: "el valor no es una constante", consejo: "Escribí el valor o pasalo por `style`." };
};

/** Valor literal (no espaciado): el texto que ya tenía, entrecomillado si era string. */
const valorLiteral = (v) => {
  if (v.kind === "string") return { texto: JSON.stringify(v.value) };
  if (v.kind === "number") return { texto: String(v.value) };
  return { error: "el valor no es una constante", consejo: "Escribí el valor o pasalo por `style`." };
};

const flag = (message, suggestion) => ({ flag: message, suggestion });
const to = (...attrs) => ({ to: attrs });

/* ───────────────────────── traducción de props ───────────────────────── */

const nearest = (px) => {
  const sorted = [...KAPI_FONT_BY_PX.keys()].sort((a, b) => Math.abs(a - px) - Math.abs(b - px) || a - b);
  const best = Math.abs(sorted[0] - px);
  return sorted.filter((s) => Math.abs(s - px) === best).map((s) => `\`${KAPI_FONT_BY_PX.get(s)}\` (${s}px)`);
};

const sizeHandler = (comp) => (v) => {
  let px;
  if (v.kind === "string") {
    if (comp === "Title" && /^h[1-6]$/.test(v.value))
      return flag(
        `size="${v.value}" es el tamaño de encabezado de Mantine`,
        "En KapiTitle el tamaño sale de `level`; para otro, `size` de la escala (xs…4xl)."
      );
    if (MANTINE_FONT_PX.has(v.value)) px = MANTINE_FONT_PX.get(v.value);
    else {
      const m = /^(\d+(?:\.\d+)?)px$/.exec(v.value);
      if (!m)
        return flag(
          `el tamaño "${v.value}" no es uno de Mantine ni px`,
          "Elige un `size` de la escala de Kapi (xs…4xl)."
        );
      px = Number(m[1]);
    }
  } else if (v.kind === "number") px = v.value;
  else
    return flag(
      "el tamaño no es un literal",
      "Resuélvelo a mano con un `size` de la escala de Kapi (xs…4xl)."
    );
  if (px === MANTINE_DEFAULT_PX && comp === "Text") return to(); // el default de Mantine = heredar
  const token = KAPI_FONT_BY_PX.get(px);
  if (token === undefined)
    return flag(
      `${px}px no tiene token exacto en la escala de Kapi`,
      `Elige el más cercano: ${nearest(px).join(" o ")}.`
    );
  return to(`size="${token}"`);
};

const weightHandler = (v) => {
  let n;
  if (v.kind === "number") n = v.value;
  else if (v.kind === "string") {
    if (v.value === "bold") n = 700;
    else if (v.value === "normal") n = 400;
    else if (/^\d+$/.test(v.value)) n = Number(v.value);
  }
  const weight = n === undefined ? undefined : WEIGHTS.get(n);
  if (weight === undefined)
    return flag(
      "el peso no es 400, 500, 600 ni 700",
      "KapiText sólo tiene regular, medium, semibold y bold."
    );
  return to(`weight="${weight}"`);
};

const alignHandler = (v) => {
  const align = v.kind === "string" ? ALIGN.get(v.value) : undefined;
  return align === undefined
    ? flag(
        "la alineación no es literal o no es left/center/right/justify",
        "Usa `align` con start, center, end o justify."
      )
    : to(`align="${align}"`);
};

const colorHandler = (comp) => (v) => {
  if (comp === "Text" && v.kind === "string" && v.value === "dimmed") return to("muted");
  return flag(
    v.kind === "string" ? `el color "${v.value}" no tiene equivalente exacto` : "el color no es un literal",
    comp === "Text"
      ? 'Los colores de Kapi son tonos semánticos: `tone="danger"`, `"success"`, `"warning"`, `"info"`, `"primary"`; o `muted` para el atenuado.'
      : `${comp === "Anchor" ? "KapiAnchor" : "KapiTitle"} no pinta con un color de Mantine: usa \`style\`/clase, o un tono en KapiTitle.`
  );
};

const clampHandler = (v) =>
  v.kind === "number" && Number.isInteger(v.value) && v.value >= 1
    ? to(`truncate={${v.value}}`)
    : flag("lineClamp no es un entero literal", "Escribe `truncate={n}` con el número de líneas.");

const truncateHandler = (v) => {
  if (v.kind === "bool") return v.value ? to("truncate") : to();
  if (v.kind === "string" && v.value === "end") return to("truncate");
  return flag(
    '`truncate` de Mantine con valor distinto de true/"end"',
    "KapiText sólo corta al final (`truncate`); para cortar al principio usa CSS."
  );
};

const spacingHandler = (target) => (v) => {
  if (v.kind === "number") return to(`${target}={${v.value}}`);
  if (v.kind === "string") {
    if (NAMED_SPACING.has(v.value)) return to(`${target}={${NAMED_SPACING.get(v.value)}}`);
    if (CSS_LENGTH.test(v.value)) return to(`${target}="${v.value}"`);
    if (/^\d+(?:\.\d+)?$/.test(v.value))
      return flag(
        `"${v.value}" es un número en string`,
        `El navegador lo descarta en silencio: escribe ${target}={${v.value}}.`
      );
  }
  return flag(
    "el relleno no es un número, un largo con unidad ni un nombre de la escala",
    "Escribe `pad` como número (px) o un largo CSS con unidad."
  );
};

/*
 * Mantine escribe la alineación con el vocabulario de CSS (`flex-start`, `space-between`) y Kapi
 * con el suyo, más corto. Traducirlo es la mitad del trabajo de migrar un layout, y hacerlo a
 * mano en decenas de archivos es justo donde se cuelan los errores.
 */
const FLEX_JUSTIFY = new Map([
  ["flex-start", "start"],
  ["start", "start"],
  ["center", "center"],
  ["flex-end", "end"],
  ["end", "end"],
  ["space-between", "between"]
]);

const FLEX_ALIGN = new Map([
  ["flex-start", "start"],
  ["start", "start"],
  ["center", "center"],
  ["flex-end", "end"],
  ["end", "end"],
  ["stretch", "stretch"],
  ["baseline", "baseline"]
]);

const enumHandler =
  (prop, tabla, extra = "") =>
  (v) =>
    v.kind === "string" && tabla.has(v.value)
      ? tabla.get(v.value) === "start" && prop === "justify"
        ? to() // `start` es el valor por defecto de Kapi: escribirlo es ruido.
        : to(`${prop}="${tabla.get(v.value)}"`)
      : flag(
          `\`${prop}\` no es un valor conocido`,
          `Kapi acepta ${[...new Set(tabla.values())].map((x) => `\`${x}\``).join(", ")}.${extra}`
        );

/**
 * `Group` y `Stack` de Mantine contra `KapiCluster` y `KapiStack`. El `gap` sale en PÍXELES
 * exactos y no en un token de la escala de Kapi: al migrar un front lo que no se puede mover es
 * el diseño, y un token sería una suposición sobre cuánto mide.
 */
const flexTranslator = (kapi, esFila) => (ctx) => {
  const handlers = {
    gap: spacingHandler("gap"),
    align: enumHandler("align", FLEX_ALIGN),
    ...(esFila
      ? {
          justify: enumHandler("justify", FLEX_JUSTIFY),
          // En Mantine es una cadena de CSS; en Kapi, un booleano. `wrap` ya es el default.
          wrap: (v) =>
            v.kind === "string" && ["wrap", "nowrap"].includes(v.value)
              ? v.value === "nowrap"
                ? to("wrap={false}")
                : to()
              : flag('`wrap` no es "wrap" ni "nowrap"', "Kapi lo escribe como booleano: `wrap={false}`.")
        }
      : {})
  };
  return { name: kapi, add: "", ...translateAttributes(ctx, handlers) };
};

/*
 * Mantine nombra el aspecto de un botón con `variant` y un vocabulario propio; Kapi usa otro.
 * `default` de Mantine NO es el relleno sólido: es el botón blanco con borde, o sea `outline`.
 * Confundirlos es el error que más se cuela al migrar a mano, porque el nombre suena a "normal".
 */
const BUTTON_VARIANT = new Map([
  ["filled", "solid"],
  ["light", "tonal"],
  ["outline", "outline"],
  ["default", "outline"],
  ["subtle", "ghost"],
  ["transparent", "ghost"]
]);

/** `warn` abreviado en el tema de Mantine contra el nombre entero del tono en Kapi. */
const TONE = new Map([
  ["danger", "danger"],
  ["warn", "warning"],
  ["warning", "warning"],
  ["info", "info"],
  ["success", "success"]
]);

const toneHandler = (comp) => (v) =>
  v.kind === "string" && TONE.has(v.value)
    ? to(`tone="${TONE.get(v.value)}"`)
    : flag(
        `\`color\` no es un tono de ${comp}`,
        "Kapi sólo tiene `info`, `success`, `warning` y `danger`: un color suelto se escribe con una clase."
      );

/** `Alert` de Mantine contra `KapiAlert`. */
const alertTranslator = (ctx) => {
  const handlers = {
    color: toneHandler("KapiAlert"),
    // KapiAlert dibuja un solo aspecto, y es el de `light`. Pedirlo es redundante, no un bloqueo.
    variant: (v) =>
      v.kind === "string" && v.value === "light"
        ? to()
        : flag('`variant` no es "light"', "KapiAlert tiene un único aspecto: quita la prop.")
  };
  return { name: "KapiAlert", add: "", ...translateAttributes(ctx, handlers, new Set(["icon"])) };
};

/** `Button` de Mantine contra `KapiButton`. */
const buttonTranslator = (ctx) => {
  const handlers = {
    variant: (v) =>
      v.kind === "string" && BUTTON_VARIANT.has(v.value)
        ? to(`variant="${BUTTON_VARIANT.get(v.value)}"`)
        : flag("`variant` no es un aspecto conocido", "Kapi tiene `solid`, `tonal`, `outline` y `ghost`."),
    color: toneHandler("KapiButton"),
    // Kapi tiene tres tamaños, no cinco. `xs` y `xl` no se aproximan solos: cambiarían el diseño.
    size: (v) =>
      v.kind === "string" && ["sm", "md", "lg"].includes(v.value)
        ? to(`size="${v.value}"`)
        : flag(
            "`size` no es `sm`, `md` ni `lg`",
            "KapiButton tiene tres tamaños: elige el más cercano a mano."
          ),
    leftSection: (v, c, attr) => to(`icon${attr.getText(c.sf).slice("leftSection".length)}`),
    rightSection: (v, c, attr) => to(`endIcon${attr.getText(c.sf).slice("rightSection".length)}`)
  };
  return {
    name: "KapiButton",
    add: [
      ctx.has("size") ? "" : 'size="sm"',
      ctx.has("color") || ctx.valorDe("variant") === "default" ? "" : 'tone="primary"'
    ]
      .filter(Boolean)
      .join(" "),
    ...translateAttributes(ctx, handlers, new Set(["type", "disabled", "loading", "form", "name", "value"]))
  };
};

/**
 * Los campos de Mantine (`TextInput`, `Textarea`) contra `KapiInput` y `KapiTextarea`. Kapi ya
 * trae la etiqueta, la ayuda y el error en el propio campo, así que no hace falta envolverlo.
 * `sm` se escribe porque es lo que Mantine dibuja sin que se lo pidan y Kapi no.
 */
const fieldTranslator = (kapi) => (ctx) => {
  const handlers = {
    description: (v, c, attr) => to(`help${attr.getText(c.sf).slice("description".length)}`),
    leftSection: (v, c, attr) => to(`startIcon${attr.getText(c.sf).slice("leftSection".length)}`),
    rightSection: (v, c, attr) => to(`endIcon${attr.getText(c.sf).slice("rightSection".length)}`),
    // `withAsterisk` es el nombre largo de `required` en Mantine: marcan lo mismo.
    withAsterisk: (v) => (v.kind === "bool" && v.value ? to("required") : to()),
    // Mantine cuelga `className` del envoltorio externo del campo; Kapi lo cuelga del control
    // interno y expone el envoltorio como `fieldClassName`. Traducirlo literal mueve la clase de
    // elemento, así que una regla de layout escrita contra ella deja de alcanzar lo que medía.
    // ...pero sólo cuando hay etiqueta: sin ella Kapi no dibuja envoltorio y `fieldClassName` se
    // descarta en silencio, así que la clase desaparecería del documento. Sin etiqueta NO se
    // registra manejador: el atributo pasa intacto por la lista de abajo y así no se emite una
    // edición que se solape con la que agrega la marca de migración.
    ...(ctx.has("label")
      ? {
          className: (v, c, attr) => to(`fieldClassName${attr.getText(c.sf).slice("className".length)}`)
        }
      : {}),
    size: (v) =>
      v.kind === "string" && ["sm", "md", "lg"].includes(v.value)
        ? to(`size="${v.value}"`)
        : flag("`size` no es `sm`, `md` ni `lg`", "Kapi tiene tres tamaños de campo.")
  };
  return {
    name: kapi,
    mueveClassName: ctx.has("label"),
    add: ctx.has("size") ? "" : 'size="sm"',
    ...translateAttributes(
      ctx,
      handlers,
      new Set([
        "className",
        "label",
        "required",
        "error",
        "placeholder",
        "value",
        "defaultValue",
        "disabled",
        "readOnly",
        "type",
        "name",
        "autoComplete",
        "autoFocus",
        "maxLength",
        "minLength",
        "inputMode",
        "pattern",
        "rows",
        "minRows",
        "maxRows",
        "form"
      ])
    )
  };
};

/**
 * `Checkbox` de Mantine contra `KapiCheckbox`. El vocabulario coincide salvo en un punto:
 * `KapiCheckbox` sólo acepta `label` y las props nativas, no tiene ranura para una descripción.
 * Traducirla igual deja el texto como nodo suelto dentro del `<label>`, que no reserva alto y se
 * desborda sobre lo que sigue (medido: la raíz queda en 20px donde Mantine mide 68), así que se
 * avisa y el elemento se deja como está.
 */
const checkboxTranslator = (ctx) => ({
  name: "KapiCheckbox",
  add: "",
  ...translateAttributes(
    ctx,
    {
      // `KapiCheckbox` dibuja la descripción con `help`, dentro de la misma etiqueta y
      // anunciada por `aria-describedby`. Antes acá había un `flag`: el hueco se cerró.
      description: (v, c, attr) => to(`help${attr.getText(c.sf).slice("description".length)}`)
    },
    new Set([
      "label",
      "checked",
      "defaultChecked",
      "indeterminate",
      "disabled",
      "readOnly",
      "value",
      "name",
      "required",
      "error"
    ])
  )
});

/** `Skeleton` de Mantine contra `KapiSkeleton`. */
const skeletonTranslator = (ctx) => {
  const handlers = {
    // `circle` de Mantine redondea del todo; Kapi lo pide como radio.
    circle: (v) =>
      v.kind === "bool" && v.value
        ? to('radius="999px"')
        : flag("`circle` no es un booleano literal", 'Escribe `radius="999px"`.'),
    radius: (v) =>
      v.kind === "number"
        ? to(`radius="${v.value}px"`)
        : v.kind === "string"
          ? to(`radius="${NAMED_RADIUS.get(v.value) ?? v.value}"`)
          : flag("`radius` no es un literal", "Escribe el radio como largo CSS.")
  };
  return {
    name: "KapiSkeleton",
    add: "",
    ...translateAttributes(ctx, handlers, new Set(["width", "height", "visible", "animate"]))
  };
};

/** Radios con nombre del tema por defecto de Mantine, en px. */
const NAMED_RADIUS = new Map([
  ["xs", "2px"],
  ["sm", "4px"],
  ["md", "8px"],
  ["lg", "16px"],
  ["xl", "32px"]
]);

/* ───────────────────────── traductores por componente ───────────────────────── */

const PASSTHROUGH = (name, extra) =>
  name === "key" ||
  name === "ref" ||
  name === "className" ||
  name === "style" ||
  name === "id" ||
  name === "role" ||
  name === "title" ||
  name === "tabIndex" ||
  /^(aria|data)-/.test(name) ||
  /^on[A-Z]/.test(name) ||
  extra.has(name);

/**
 * Recorre los atributos de un elemento y decide qué hacer con cada uno. Devuelve las acciones por
 * atributo y los bloqueos: si hay UN bloqueo, el elemento no se toca.
 */
const translateAttributes = (ctx, handlers, extraPassthrough = new Set()) => {
  const actions = new Map();
  const blockers = [];
  const produced = new Map();
  const block = (node, prop, message, suggestion) => blockers.push({ node, prop, message, suggestion });
  const consumed = new Set();
  // Style props ya resueltas por la pasada de abajo: el bucle principal no las vuelve a tocar.
  const yaResueltos = new Set();
  const props = ctx.opening.attributes.properties;

  // Props de ruteo que viajan al `render` cuando `component={Link}`.
  const routing = ctx.routing;
  if (routing) {
    for (const a of props)
      if (ts.isJsxAttribute(a) && routing.names.includes(attrName(a)) && a !== routing.componentAttr)
        consumed.add(a);
  }

  /*
   * Pasada previa de style props. Van todas juntas a UN solo `style`: la primera lo escribe entero
   * y las demás se borran. Una por atributo dejaría `style` repetido, que es JSX inválido y React
   * se queda con el último — el mismo defecto que tuvo `className`.
   */
  // Sólo las que el componente NO traduce por su cuenta: `KapiBox` ya convierte `p`/`px`/`py` en
  // `pad`/`padX`/`padY`, y una prop de verdad siempre le gana a un `style` suelto.
  const estilos = props.filter(
    (a) => ts.isJsxAttribute(a) && esStyleProp(attrName(a)) && !handlers[attrName(a)]
  );
  if (estilos.length > 0) {
    const yaTieneStyle = props.some((a) => ts.isJsxAttribute(a) && attrName(a) === "style");
    if (yaTieneStyle) {
      block(
        estilos[0],
        attrName(estilos[0]),
        "hay style props y un `style` propio a la vez: no se sabe cuál gana",
        "Juntá las style props dentro del `style` que ya escribiste."
      );
      for (const a of estilos) yaResueltos.add(a);
    } else {
      const entradas = [];
      let roto = false;
      for (const attr of estilos) {
        const name = attrName(attr);
        const v = readValue(attr);
        if (STYLE_PROPS_BOOL.has(name)) {
          // Sólo cuenta puesta de verdad: `fullWidth={false}` no escribe nada.
          if (v.kind === "bool" && v.value)
            for (const [prop, valor] of STYLE_PROPS_BOOL.get(name)) entradas.push(`${prop}: ${valor}`);
          continue;
        }
        const literal = STYLE_PROPS_LITERAL.has(name);
        const r = literal ? valorLiteral(v) : valorEspaciado(v);
        if (r.error) {
          block(attr, name, r.error, r.consejo);
          roto = true;
          continue;
        }
        const destinos = literal
          ? [STYLE_PROPS_LITERAL.get(name)]
          : STYLE_PROPS_EJE.has(name)
            ? STYLE_PROPS_EJE.get(name)
            : [STYLE_PROPS.get(name)];
        for (const d of destinos) entradas.push(`${d}: ${r.texto}`);
      }
      if (!roto && entradas.length > 0) {
        produced.set("style", estilos[0]);
        actions.set(estilos[0], { replace: `style={{ ${entradas.join(", ")} }}` });
        for (const a of estilos.slice(1)) actions.set(a, { remove: true });
      }
      for (const a of estilos) yaResueltos.add(a);
    }
  }

  for (const attr of props) {
    if (ts.isJsxSpreadAttribute(attr)) {
      block(
        attr,
        "...",
        "hay un spread de props (`{...props}`): no se puede saber qué trae",
        "Escribe las props una por una y vuelve a correr el codemod."
      );
      continue;
    }
    if (yaResueltos.has(attr)) continue;
    const name = attrName(attr);
    const source = attr.getText(ctx.sf);
    if (/mantine/i.test(source)) {
      block(
        attr,
        name,
        "el valor referencia internos de Mantine (`--mantine-*`, clases `mantine-*`)",
        "Reemplázalo por un token `--kapi-*` o una clase propia."
      );
      continue;
    }
    if (consumed.has(attr)) {
      actions.set(attr, { remove: true });
      continue;
    }
    const handler = handlers[name];
    let result;
    if (handler) result = handler(readValue(attr), ctx, attr);
    else if (PASSTHROUGH(name, extraPassthrough)) {
      if (name === "style") {
        const init = attr.initializer;
        const e = init && ts.isJsxExpression(init) ? init.expression : undefined;
        if (e && (ts.isArrowFunction(e) || ts.isFunctionExpression(e))) {
          block(attr, name, "`style` es una función de tema (sólo Mantine la entiende)", "Pásale un objeto.");
          continue;
        }
      }
      continue;
    } else result = flag(`la prop \`${name}\` no tiene equivalente`, adviceFor(name));

    if (result.flag !== undefined) {
      block(attr, name, result.flag, result.suggestion);
      continue;
    }
    for (const out of result.to) {
      const prop = out.split("=")[0];
      if (produced.has(prop)) {
        block(attr, name, `dos props de Mantine se traducen a \`${prop}\``, "Deja sólo una.");
        break;
      }
      produced.set(prop, attr);
    }
    actions.set(attr, result.to.length === 0 ? { remove: true } : { replace: result.to.join(" ") });
  }
  return { actions, blockers, produced };
};

const makeCtx = (sf, imports, opening, comp) => ({
  sf,
  imports,
  opening,
  comp,
  routing: undefined,
  has: (n) => opening.attributes.properties.some((a) => ts.isJsxAttribute(a) && attrName(a) === n),
  valorDe: (n) => {
    const a = opening.attributes.properties.find((x) => ts.isJsxAttribute(x) && attrName(x) === n);
    return a && a.initializer && ts.isStringLiteral(a.initializer) ? a.initializer.text : undefined;
  }
});

/** `component` de las primitivas de texto/caja: `as`, `render` para un router, o bloqueo. */
const componentHandler =
  (allowedAs, { dropWhen } = {}) =>
  (v, ctx, attr) => {
    if (v.kind === "string") {
      if (dropWhen === v.value) return to();
      if (allowedAs.has(v.value)) return to(`as="${v.value}"`);
      return flag(
        `component="${v.value}" no es un elemento que ${ctx.comp === "Box" ? "KapiBox" : "KapiText"} dibuje`,
        `Usa \`render={<${v.value} />}\` o un elemento de: ${[...allowedAs].join(", ")}.`
      );
    }
    if (v.kind === "identifier") {
      const imp = ctx.imports.get(v.value);
      let names;
      if (
        imp &&
        (imp.source === "react-router-dom" || imp.source === "react-router") &&
        imp.kind === "named"
      ) {
        if (imp.imported === "Link") names = ROUTER_PROPS;
        else if (imp.imported === "NavLink") names = NAVLINK_PROPS;
      } else if (imp && imp.source === "next/link" && imp.kind === "default") names = NEXT_LINK_PROPS;
      if (names) {
        ctx.routing = { names, componentAttr: attr };
        const moved = ctx.opening.attributes.properties
          .filter((a) => ts.isJsxAttribute(a) && names.includes(attrName(a)) && a !== attr)
          .map((a) => a.getText(ctx.sf));
        return to(`render={<${v.value}${moved.length ? ` ${moved.join(" ")}` : ""} />}`);
      }
    }
    return flag(
      "`component` no es un string ni el Link de un router conocido",
      "Escribe `render={<MiComponente … />}` a mano (el elemento recibe las clases, el estilo y los handlers)."
    );
  };

const noop = () => to();

const textFamily = (comp, kapi) => (ctx) => {
  const own = (what, hint) => () => flag(`${kapi} no tiene ${what}`, hint);
  const handlers = {
    size: sizeHandler(comp),
    fz: sizeHandler(comp),
    fw: weightHandler,
    c: colorHandler(comp),
    ...(comp === "Anchor"
      ? {
          ta: own("alineación", "Alinea con el contenedor."),
          lineClamp: own("`lineClamp`", "Envuélvelo en un KapiText con `truncate`."),
          truncate: own("`truncate`", "Envuélvelo en un KapiText con `truncate`."),
          underline: (v) =>
            v.kind === "string" && ["hover", "always", "never"].includes(v.value)
              ? to(`underline="${v.value}"`)
              : flag(
                  '`underline` no es "hover", "always" ni "never"',
                  '`not-hover` no existe: usa `underline="always"` o `"hover"`.'
                ),
          component: componentHandler(new Set(), { dropWhen: "a" })
        }
      : {
          ta: alignHandler,
          lineClamp: clampHandler,
          truncate: truncateHandler
        }),
    ...(comp === "Text"
      ? {
          span: (v) =>
            v.kind === "bool"
              ? v.value
                ? to('as="span"')
                : to()
              : flag("`span` no es booleano literal", 'Escribe `as="span"`.'),
          inherit: (v, c) =>
            v.kind === "bool" && (!v.value || !(c.has("size") || c.has("fz") || c.has("fw")))
              ? noop()
              : flag("`inherit` junto a size/fw/fz", "Quita `inherit` y decide el tamaño y el peso."),
          component: componentHandler(AS_TEXT)
        }
      : {}),
    ...(comp === "Title"
      ? {
          order: (v) =>
            v.kind === "number" && Number.isInteger(v.value) && v.value >= 1 && v.value <= 6
              ? to(`level={${v.value}}`)
              : flag("`order` no es un literal de 1 a 6", "Escribe `level={n}`."),
          component: () =>
            flag("KapiTitle siempre dibuja un h1–h6", "Quita `component` o usa KapiText para otro elemento.")
        }
      : {})
  };
  const ownedProps = comp === "Anchor" ? new Set(["href", "target", "rel", "download"]) : new Set();
  const handlersWithCtx = handlers;
  // `component` debe resolverse antes que el resto, porque decide qué props viajan al `render`.
  const props = ctx.opening.attributes.properties;
  const componentAttr = props.find((a) => ts.isJsxAttribute(a) && attrName(a) === "component");
  if (componentAttr && handlersWithCtx.component)
    handlersWithCtx.component(readValue(componentAttr), ctx, componentAttr);
  const result = translateAttributes(ctx, handlersWithCtx, ownedProps);
  const add = [];
  if (comp === "Title" && !ctx.has("order")) add.push("level={1}");
  return { name: kapi, add: add.join(" "), ...result };
};

const boxTranslator = (ctx) => {
  const props = ctx.opening.attributes.properties;
  const componentAttr = props.find((a) => ts.isJsxAttribute(a) && attrName(a) === "component");
  const component = componentHandler(AS_BOX);
  if (componentAttr) component(readValue(componentAttr), ctx, componentAttr);
  const result = translateAttributes(ctx, {
    p: spacingHandler("pad"),
    px: spacingHandler("padX"),
    py: spacingHandler("padY"),
    component
  });
  return { name: "KapiBox", add: "", ...result };
};

const cellTranslator =
  (kapi, { scope }) =>
  (ctx) => {
    const result = translateAttributes(
      ctx,
      { ta: alignHandler },
      new Set(["colSpan", "rowSpan", ...(scope ? ["scope", "headers", "abbr"] : [])])
    );
    return { name: kapi, add: "", ...result };
  };

const sectionTranslator = (kapi) => (ctx) => ({ name: kapi, add: "", ...translateAttributes(ctx, {}) });

const tableRootTranslator = (ctx) => {
  const sug = {
    horizontalSpacing: "Sin equivalente: la sangría horizontal de celda no se mueve con la densidad.",
    withTableBorder: "KapiSheet ya dibuja su propia superficie y borde.",
    withColumnBorders: "Sin equivalente: usa CSS sobre las celdas.",
    withRowBorders: "Sin equivalente: usa CSS sobre las filas.",
    stickyHeader: "Pasa `maxHeight` a KapiSheet: con él el encabezado queda fijo.",
    stickyHeaderOffset: "Pasa `maxHeight` a KapiSheet.",
    captionSide: "Usa la prop `caption` de KapiSheet (sólo para lectores de pantalla).",
    layout: "Sin equivalente (`layout` de KapiSheet significa otra cosa: tabla de maquetación).",
    data: "Sin equivalente: arma las filas a mano o usa KapiTable."
  };
  const handlers = {
    striped: (v) =>
      v.kind === "bool"
        ? v.value
          ? to()
          : to("striped={false}")
        : flag(
            `striped=${v.kind === "string" ? `"${v.value}"` : "…"} (odd/even)`,
            "KapiSheet tiene cebra sí/no, sin elegir paridad."
          ),
    highlightOnHover: (v) =>
      v.kind === "bool"
        ? v.value
          ? to("rowHover")
          : to()
        : flag("`highlightOnHover` no es booleano literal", "Escribe `rowHover`.")
  };
  for (const [name, text] of Object.entries(sug))
    handlers[name] = () => flag(`la prop \`${name}\` no tiene equivalente exacto`, text);
  handlers.verticalSpacing = () => to();
  const result = translateAttributes(ctx, handlers);
  // Mantine no hace cebra por defecto y KapiSheet sí.
  const add = ctx.has("striped") ? "" : "striped={false}";
  const notes = [];
  if (ctx.has("className") || ctx.has("style"))
    notes.push("`className`/`style` de la tabla ahora caen en el contenedor con scroll, no en el <table>.");
  /* `verticalSpacing` se descarta, no bloquea: el espaciado de fila SÍ tiene equivalente desde que
     `--kapi-row-y` se mueve con la densidad, pero se decide una vez en la raíz y no por tabla. Se
     avisa porque un drop silencioso dejaría la tabla con otra densidad sin que nadie se entere. */
  if (ctx.has("verticalSpacing"))
    notes.push(
      "`verticalSpacing` descartada: en Kapi el alto de fila es una decisión de la app, no de cada tabla. " +
        'Pasa `density="compact"` (o `"comfortable"`) a KapiRoot y lo toman TODAS las tablas.'
    );
  return { name: "KapiSheet", add, ...result, notes };
};

const tableCaption = () => ({
  name: null,
  blockers: [
    {
      prop: undefined,
      message: "Table.Caption no tiene equivalente como elemento",
      suggestion:
        "Usa la prop `caption` de KapiSheet (queda sólo para lectores de pantalla) y el título visible va fuera de la tabla."
    }
  ],
  actions: new Map()
});

const rowTranslator = (ctx) => {
  const hint = {
    form: "Sin equivalente.",
    noGutters: "Usa `gap={0}` en KapiGrid.",
    tag: "KapiGrid dibuja un <div>.",
    xs: "Sin equivalente (row-cols).",
    sm: "Sin equivalente (row-cols).",
    md: "Sin equivalente (row-cols).",
    lg: "Sin equivalente (row-cols).",
    xl: "Sin equivalente (row-cols)."
  };
  const handlers = Object.fromEntries(
    Object.entries(hint).map(([k, h]) => [k, () => flag(`la prop \`${k}\` de Row no se traduce`, h)])
  );
  const result = translateAttributes(ctx, handlers);
  const notes = [
    "El gutter de Bootstrap es de 24px en horizontal y 0 en vertical; KapiGrid usa su `gap` por defecto (12px). Si el espaciado importa, pasa `gap` a cada KapiGrid migrado."
  ];
  return { name: "KapiGrid", add: "columns={12} viewport", ...result, notes, noteOncePerFile: true };
};

const BREAKPOINTS = ["xs", "sm", "md", "lg", "xl", "xxl"];

const colTranslator = (ctx) => {
  const span = [];
  const handlers = {};
  for (const bp of BREAKPOINTS)
    handlers[bp] = (v) => {
      let n;
      if (v.kind === "number") n = v.value;
      else if (v.kind === "string" && /^\d+$/.test(v.value)) n = Number(v.value);
      if (n === undefined || !Number.isInteger(n) || n < 1 || n > 12)
        return flag(
          v.kind === "bool" || (v.kind === "string" && v.value === "auto")
            ? `\`${bp}\` ${v.kind === "bool" ? "sin valor" : '"auto"'} (ancho según el contenido o columnas iguales)`
            : `\`${bp}\` no es un número literal de 1 a 12 (objeto, expresión o fuera de rango)`,
          "KapiCol sólo tiene `span` numérico por breakpoint: escribe el span que quieres."
        );
      span.push([bp, n]);
      return { to: [] }; // el primero se reescribe más abajo
    };
  const result = translateAttributes(ctx, handlers);
  const bpAttrs = ctx.opening.attributes.properties.filter(
    (a) => ts.isJsxAttribute(a) && BREAKPOINTS.includes(attrName(a))
  );
  if (bpAttrs.length === 0)
    result.blockers.push({
      prop: undefined,
      message: "Col sin tamaños: en Bootstrap son columnas de ancho igual",
      suggestion: "Escribe el `span` de cada columna (p. ej. span={6}); KapiCol sin span ocupa toda la fila."
    });
  else if (result.blockers.length === 0) {
    const ordered = BREAKPOINTS.filter((bp) => span.some(([b]) => b === bp)).map((bp) => [
      bp,
      span.find(([b]) => b === bp)[1]
    ]);
    const text =
      ordered.length === 1 && ordered[0][0] === "xs"
        ? `span={${ordered[0][1]}}`
        : `span={{ ${ordered.map(([b, n]) => `${b}: ${n}`).join(", ")} }}`;
    result.actions.set(bpAttrs[0], { replace: text });
  }
  return { name: "KapiCol", add: "", ...result };
};

/*
 * `SimpleGrid` de Mantine reparte en columnas fijas; `KapiGrid` reparte por ancho mínimo y acepta
 * `cols` cuando se lo pedís explícito. `spacing` es el `gap` de Kapi, con el mismo filo del número
 * en string: `spacing="4"` compila y el navegador lo descarta en silencio.
 */
const simpleGridTranslator = (ctx) => ({
  name: "KapiGrid",
  add: "",
  ...translateAttributes(ctx, {
    spacing: spacingHandler("gap"),
    verticalSpacing: () =>
      flag(
        "`verticalSpacing` no tiene equivalente",
        "`KapiGrid` usa un solo `gap` para las dos direcciones."
      ),
    cols: (v) =>
      v.kind === "number"
        ? to(`cols={${v.value}}`)
        : flag(
            "`cols` no es un número literal",
            "Si es un objeto por breakpoint, `KapiGrid` lo resuelve con `min`: quita `cols`."
          )
  })
});

/* `in` es el estado abierto de Mantine; en Kapi todo panel que se abre usa `open`. */
const collapseTranslator = (ctx) => ({
  name: "KapiCollapse",
  add: "",
  ...translateAttributes(
    ctx,
    {
      in: (v, c, attr) => to(`open${attr.getText(c.sf).slice("in".length)}`),
      transitionDuration: () =>
        flag(
          "`transitionDuration` no tiene equivalente",
          "La duración de Kapi es intrínseca al componente y sale de `--kapi-dur-*`."
        )
    },
    new Set(["children"])
  )
});

/* `KapiCenter` ya centra en los dos ejes: `inline` no agrega nada. */
const centerTranslator = (ctx) => ({
  name: "KapiCenter",
  add: "",
  ...translateAttributes(ctx, { inline: () => to() }, new Set(["className", "style", "children"]))
});

/** Lados de tooltip de Mantine que Kapi nombra igual, sin el sufijo de alineación. */
const TOOLTIP_SIDE = new Map([
  ["top", "top"],
  ["bottom", "bottom"],
  ["left", "left"],
  ["right", "right"]
]);

/* `label` es el texto de la burbuja en los dos; lo que cambia es cómo se nombra el lado. */
const tooltipTranslator = (ctx) => ({
  name: "KapiTooltip",
  add: "",
  ...translateAttributes(
    ctx,
    {
      position: (v) =>
        v.kind === "string" && TOOLTIP_SIDE.has(v.value)
          ? to(`prefer="${TOOLTIP_SIDE.get(v.value)}"`)
          : flag(
              "`position` no es un lado simple",
              "Kapi lo llama `prefer` y acepta top, bottom, left y right."
            ),
      withArrow: () => to()
    },
    new Set(["label", "disabled", "openDelay", "multiline", "children"])
  )
});

/*
 * Paleta de Mantine → `KapiTone`. Mantine nombra COLORES (`red`, `teal`) y Kapi nombra INTENCIONES
 * (`danger`, `success`), así que la traducción es una decisión, no un renombre: `red` es peligro y
 * `teal` es éxito porque es lo que significan en el tema por defecto de Mantine, no porque sean
 * "el mismo color". El rojo de Kapi se llama `danger`; `error` no existe, se borró.
 */
const PALETA_A_TONO = new Map([
  ["red", "danger"],
  ["error", "danger"],
  ["danger", "danger"],
  ["green", "success"],
  ["teal", "success"],
  ["success", "success"],
  ["yellow", "warning"],
  ["orange", "warning"],
  ["warn", "warning"],
  ["warning", "warning"],
  ["blue", "info"],
  ["cyan", "info"],
  ["info", "info"],
  ["gray", "neutral"],
  ["grey", "neutral"]
]);

/* `color` de Mantine es el token semántico que Kapi llama `tone`. */
const badgeTranslator = (ctx) => ({
  name: "KapiBadge",
  add: "",
  ...translateAttributes(
    ctx,
    {
      color: (v) =>
        v.kind === "string" && PALETA_A_TONO.has(v.value)
          ? to(`tone="${PALETA_A_TONO.get(v.value)}"`)
          : flag(
              "`color` no es un tono conocido",
              `Kapi acepta ${[...new Set(PALETA_A_TONO.values())].join(", ")}.`
            ),
      variant: (v) =>
        v.kind === "string" && ["light", "filled", "outline", "default"].includes(v.value)
          ? to(`variant="${v.value === "filled" ? "solid" : "subtle"}"`)
          : flag("`variant` no es conocido", "Kapi tiene `subtle` y `solid`.")
    },
    new Set(["size", "children", "className"])
  )
});

/* El separador. `my`/`mb` son márgenes de Mantine que en Kapi los pone el layout que lo contiene. */
const dividerTranslator = (ctx) => ({
  name: "KapiDivider",
  add: "",
  ...translateAttributes(
    ctx,
    {
      variant: (v) =>
        v.kind === "string" && v.value === "dashed"
          ? to("dashed")
          : v.kind === "string" && v.value === "solid"
            ? to()
            : flag("`variant` no es `solid` ni `dashed`", "Kapi sólo distingue esas dos."),
      labelPosition: () =>
        flag("`labelPosition` no tiene equivalente", "`KapiDivider` centra el texto siempre.")
    },
    new Set(["label", "orientation", "className"])
  )
});

/* El interruptor: Kapi lo trata como control de formulario y le pide la etiqueta por `label`. */
const switchTranslator = (ctx) => ({
  name: "KapiSwitch",
  add: "",
  ...translateAttributes(
    ctx,
    {
      // Mismo cierre de hueco que en la casilla: `KapiSwitch` ya tiene `help`.
      description: (v, c, attr) => to(`help${attr.getText(c.sf).slice("description".length)}`),
      onLabel: () => flag("`onLabel` no tiene equivalente", "Kapi no escribe texto adentro del riel."),
      offLabel: () => flag("`offLabel` no tiene equivalente", "Kapi no escribe texto adentro del riel.")
    },
    new Set([
      "label",
      "checked",
      "defaultChecked",
      "onChange",
      "disabled",
      "readOnly",
      "name",
      "value",
      "required",
      "className"
    ])
  )
});

/*
 * `PasswordInput` de Mantine es un componente aparte; en Kapi es el mismo campo con `type` y el
 * botón del ojo pedido explícito (`reveal`). Se escribe el `reveal` siempre: Mantine lo dibuja por
 * defecto y omitirlo sacaría un botón que el usuario ya tenía.
 */
const passwordTranslator = (ctx) => {
  const base = fieldTranslator("KapiInput")(ctx);
  return {
    ...base,
    add: [base.add, 'type="password"', "reveal"].filter(Boolean).join(" ")
  };
};

/*
 * `Code` en línea NO es un componente de Kapi, y es a propósito: `.kapi-code` es una CLASE porque
 * no lleva lógica (ver CLAUDE.md). O sea que la traducción es a HTML pelado con la clase, y el
 * import de Mantine desaparece sin ganar uno nuevo. `block` es otra cosa: ése sí es
 * `KapiCodeBlock`, con su botón de copiar y su resaltado, así que no se adivina.
 */
const codeTranslator = (ctx) => ({
  name: "code",
  add: 'className="kapi-code"',
  ...translateAttributes(
    ctx,
    {
      block: () =>
        flag(
          "`block` es otro componente, no otra prop",
          "El bloque de código de Kapi es `KapiCodeBlock`, con copiar y resaltado."
        ),
      color: () => flag("`color` no tiene equivalente", "`.kapi-code` sale de los tokens del tema."),
      className: () =>
        flag("ya hay una `className` propia", "`.kapi-code` es una clase: únela a mano con la tuya.")
    },
    new Set(["children"])
  )
});

/*
 * El select. Mantine entrega `data` (strings u objetos) y Kapi `options` con `value`/`label`, así
 * que sólo se traduce el nombre: convertir la forma del arreglo exigiría leer su contenido, que
 * casi siempre viene de una variable.
 */
const selectTranslator = (ctx) => {
  const base = fieldTranslator("KapiSelect")(ctx);
  return {
    ...base,
    ...translateAttributes(
      ctx,
      {
        data: () =>
          flag(
            "`data` se llama `options` y lleva `{ value, label }`",
            "Renombra la prop y, si pasás strings sueltos, mapealos a objetos."
          ),
        searchable: (v, c, attr) => to(`searchable${attr.getText(c.sf).slice("searchable".length)}`),
        clearable: (v, c, attr) => to(`clearable${attr.getText(c.sf).slice("clearable".length)}`),
        nothingFoundMessage: () =>
          flag(
            "`nothingFoundMessage` se configura por locale",
            "Kapi lo saca de `DEFAULT_SELECT_LABELS` o del `KapiLocaleProvider`."
          )
      },
      new Set([
        "label",
        "value",
        "defaultValue",
        "onChange",
        "placeholder",
        "disabled",
        "required",
        "error",
        "name",
        "multiple",
        "className"
      ])
    )
  };
};

/*
 * El avatar. Kapi pide el NOMBRE y saca las iniciales solo; Mantine recibe las iniciales ya hechas
 * como hijo. Por eso `children` se marca: dos letras sueltas no dicen de qué nombre salieron.
 */
const avatarTranslator = (ctx) => ({
  name: "KapiAvatar",
  add: "",
  ...translateAttributes(
    ctx,
    {
      color: (v) =>
        v.kind === "string" && PALETA_A_TONO.has(v.value)
          ? to(`tone="${PALETA_A_TONO.get(v.value)}"`)
          : flag("`color` no es un tono conocido", "Kapi acepta los tonos semánticos."),
      radius: () => flag("`radius` no tiene equivalente", "El avatar de Kapi es siempre circular.")
    },
    new Set(["src", "alt", "size", "name", "initials", "className"])
  )
});

/** Registro: fuente → ruta del componente → { traductor, nombre en Kapi, familia }. */
const REGISTRY = {
  [MANTINE]: {
    Text: { translate: textFamily("Text", "KapiText") },
    Title: { translate: textFamily("Title", "KapiTitle") },
    Anchor: { translate: textFamily("Anchor", "KapiAnchor") },
    Box: { translate: boxTranslator },
    Group: { translate: flexTranslator("KapiCluster", true) },
    Stack: { translate: flexTranslator("KapiStack", false) },
    Alert: { translate: alertTranslator },
    Button: { translate: buttonTranslator },
    TextInput: { translate: fieldTranslator("KapiInput") },
    Textarea: { translate: fieldTranslator("KapiTextarea") },
    Checkbox: { translate: checkboxTranslator },
    Skeleton: { translate: skeletonTranslator },
    SimpleGrid: { translate: simpleGridTranslator },
    Collapse: { translate: collapseTranslator },
    Center: { translate: centerTranslator },
    Tooltip: { translate: tooltipTranslator },
    Badge: { translate: badgeTranslator },
    Divider: { translate: dividerTranslator },
    Switch: { translate: switchTranslator },
    PasswordInput: { translate: passwordTranslator },
    Code: { translate: codeTranslator },
    Select: { translate: selectTranslator },
    Avatar: { translate: avatarTranslator },
    Table: { translate: tableRootTranslator, family: "mantine-table", role: "root", slot: true },
    "Table.Thead": {
      translate: sectionTranslator("KapiSheetHead"),
      family: "mantine-table",
      role: "member",
      slot: true
    },
    "Table.Tbody": {
      translate: sectionTranslator("KapiSheetBody"),
      family: "mantine-table",
      role: "member",
      slot: true
    },
    "Table.Tfoot": {
      translate: sectionTranslator("KapiSheetFoot"),
      family: "mantine-table",
      role: "member",
      slot: true
    },
    "Table.Tr": {
      translate: sectionTranslator("KapiSheetRow"),
      family: "mantine-table",
      role: "member",
      slot: true
    },
    "Table.Th": {
      translate: cellTranslator("KapiSheetHeaderCell", { scope: true }),
      family: "mantine-table",
      role: "member"
    },
    "Table.Td": {
      translate: cellTranslator("KapiSheetCell", { scope: false }),
      family: "mantine-table",
      role: "member"
    },
    "Table.Caption": { translate: tableCaption, family: "mantine-table", role: "member" }
  },
  [REACTSTRAP]: {
    Row: { translate: rowTranslator, family: "reactstrap-grid", role: "root" },
    Col: { translate: colTranslator, family: "reactstrap-grid", role: "member" }
  }
};

/* ───────────────────────── análisis del archivo ───────────────────────── */

const collectImports = (sf) => {
  const map = new Map();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
    const clause = st.importClause;
    if (!clause || clause.isTypeOnly) continue;
    const source = st.moduleSpecifier.text;
    if (clause.name) map.set(clause.name.text, { source, imported: "default", kind: "default", decl: st });
    const nb = clause.namedBindings;
    if (nb && ts.isNamedImports(nb))
      for (const el of nb.elements) {
        if (el.isTypeOnly) continue;
        map.set(el.name.text, {
          source,
          imported: (el.propertyName ?? el.name).text,
          kind: "named",
          decl: st,
          spec: el
        });
      }
    else if (nb && ts.isNamespaceImport(nb))
      map.set(nb.name.text, { source, imported: "*", kind: "namespace", decl: st });
  }
  return map;
};

/** Nombres declarados fuera de los imports: si uno coincide con un import de Mantine, no se sabe a cuál se refiere. */
const collectDeclared = (sf) => {
  const names = new Set();
  const addBinding = (n) => {
    if (!n) return;
    if (ts.isIdentifier(n)) names.add(n.text);
    else if (ts.isObjectBindingPattern(n) || ts.isArrayBindingPattern(n))
      for (const el of n.elements) if (ts.isBindingElement(el)) addBinding(el.name);
  };
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node))
      addBinding(node.name);
    else if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name)
      names.add(node.name.text);
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return names;
};

const resolveTag = (tagName, imports) => {
  const fromSource = (imp) =>
    imp && (imp.source === MANTINE || imp.source === REACTSTRAP) && imp.kind === "named";
  if (ts.isIdentifier(tagName)) {
    const imp = imports.get(tagName.text);
    return fromSource(imp)
      ? { source: imp.source, path: imp.imported, local: tagName.text, ident: tagName }
      : undefined;
  }
  if (
    ts.isPropertyAccessExpression(tagName) &&
    ts.isIdentifier(tagName.expression) &&
    ts.isIdentifier(tagName.name)
  ) {
    const imp = imports.get(tagName.expression.text);
    return fromSource(imp)
      ? {
          source: imp.source,
          path: `${imp.imported}.${tagName.name.text}`,
          local: tagName.expression.text,
          ident: tagName.expression
        }
      : undefined;
  }
  return undefined;
};

/**
 * Reescribe una lista de imports con nombre conservando su forma: si estaba en varias líneas, sigue en
 * varias (misma sangría y coma final); si estaba en una, queda en una.
 */
const formatNamed = (sf, nb, texts) => {
  const original = nb.getText(sf);
  if (!original.includes("\n") || nb.elements.length === 0) return `{ ${texts.join(", ")} }`;
  const text = sf.getFullText();
  const indentAt = (pos) => /^[ \t]*/.exec(text.slice(text.lastIndexOf("\n", pos - 1) + 1))[0];
  const inner = indentAt(nb.elements[0].getStart(sf));
  const outer = indentAt(nb.end - 1);
  const trailing = nb.elements.hasTrailingComma ? "," : "";
  return `{\n${texts.map((t) => `${inner}${t}`).join(",\n")}${trailing}\n${outer}}`;
};

const lineOf = (sf, pos) => {
  const { line, character } = sf.getLineAndCharacterOfPosition(pos);
  return { line: line + 1, column: character + 1 };
};

const applyEdits = (text, edits) => {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let out = text;
  let floor = Infinity;
  for (const e of sorted) {
    if (e.end > floor) throw new Error("ediciones solapadas");
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    floor = e.start;
  }
  return out;
};

const parse = (text, filename) =>
  ts.createSourceFile(
    filename,
    text,
    ts.ScriptTarget.Latest,
    true,
    extname(filename) === ".tsx" ? ts.ScriptKind.TSX : ts.ScriptKind.JSX
  );

const parseErrors = (sf) => sf.parseDiagnostics ?? [];

/**
 * Migra un archivo. Devuelve `{ text, changed, converted, report, remaining }`:
 * `report` lista, con línea y columna, lo que NO se tradujo (`untranslated`), lo que no cubre este
 * codemod (`unsupported`), avisos de lo que sí se tradujo pero conviene mirar (`note`) y errores (`error`).
 */
export const migrateMantine = (source, { filename = "input.jsx", markClass = "" } = {}) => {
  const unchanged = (report = [], extra = {}) => ({
    text: source,
    changed: false,
    converted: 0,
    report,
    remaining: [],
    ...extra
  });
  if (!source.includes(MANTINE) && !source.includes(REACTSTRAP)) return unchanged();
  const sf = parse(source, filename);
  const errors = parseErrors(sf);
  if (errors.length > 0) {
    const pos = lineOf(sf, errors[0].start ?? 0);
    return unchanged([
      {
        level: "error",
        ...pos,
        message: `el archivo no se pudo parsear: ${ts.flattenDiagnosticMessageText(errors[0].messageText, "\n")}`,
        suggestion: "Corrige el archivo y vuelve a correr el codemod; no se tocó."
      }
    ]);
  }
  const imports = collectImports(sf);
  const declared = collectDeclared(sf);
  const eol = source.includes("\r\n") ? "\r\n" : "\n";

  /* 1. Elementos de Mantine / reactstrap. */
  const infos = new Map();
  const ordered = [];
  const visit = (node) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = resolveTag(opening.tagName, imports);
      if (tag) {
        const reg = REGISTRY[tag.source]?.[tag.path];
        const info = {
          node,
          opening,
          closing: ts.isJsxElement(node) ? node.closingElement : undefined,
          tag,
          reg,
          blockers: [],
          notes: []
        };
        infos.set(node, info);
        ordered.push(info);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  /* 2. Plan por elemento. */
  const report = [];
  const summaries = [];
  for (const info of ordered) {
    const at = lineOf(sf, info.opening.getStart(sf));
    const label = info.tag.path;
    if (!info.reg) {
      info.unsupported = true;
      report.push({
        level: "unsupported",
        ...at,
        component: label,
        message: `<${label}> de ${info.tag.source} no está cubierto por este codemod`,
        suggestion: SUGGEST[label] ?? "Sin equivalente mapeado: migra a mano."
      });
      continue;
    }
    if (declared.has(info.tag.local)) {
      info.blockers.push({
        node: info.opening,
        prop: undefined,
        message: `el nombre \`${info.tag.local}\` está declarado de nuevo en el archivo (oculta al import de Mantine): no se sabe a cuál se refiere`,
        suggestion: "Renombra la variable local y vuelve a correr el codemod."
      });
      info.plan = { actions: new Map(), blockers: [] };
      continue;
    }
    const ctx = makeCtx(sf, imports, info.opening, label);
    info.plan = info.reg.translate(ctx);
    info.blockers.push(...info.plan.blockers);
    info.notes.push(...(info.plan.notes ?? []));
  }

  /* 3. Familias: la raíz y sus miembros se migran enteros o no se migran. */
  const rootOf = (info) => {
    for (let p = info.node.parent; p; p = p.parent) {
      const other = infos.get(p);
      if (other && other.reg?.family === info.reg.family && other.reg.role === "root") return other;
    }
    return undefined;
  };
  const groupMembers = new Map();
  /*
   * Familias que tienen algún miembro HUÉRFANO en este archivo.
   *
   * Un huérfano no se puede atribuir a una raíz: viaja por props. El caso real es un helper con
   * `<Table><Table.Tbody>{filas}</Table.Tbody></Table>` y las `filas` armadas en una expresión
   * hermana del mismo archivo. Léxicamente el huérfano no está dentro de ninguna raíz, pero en
   * runtime termina adentro de una.
   *
   * Si la raíz migra y él no, el resultado COMPILA y revienta al renderizar: un `Table.Tr` de
   * Mantine dentro de un `KapiSheetBody` no encuentra el contexto de `Table` («Table component was
   * not found in the tree»). Por eso un huérfano envenena TODAS las raíces de su familia en el
   * archivo: cuál lo recibe es justo lo que no se puede determinar.
   *
   * Lo encontró el piloto de `portal`: la raíz migraba, el huérfano quedaba, y el codemod informaba
   * 0 errores mientras 4 tests que estaban verdes se caían.
   *
   * VALE TAMBIÉN PARA REACTSTRAP, y ahí la razón es distinta de la del `slot`. De `slot` se sacó a
   * `Row` porque bloqueaba por un QUIZÁS: un componente propio en el slot *podría* emitir un `Col`,
   * y como `Col` no lee contexto de nadie, no había crash que justificara recortar cobertura. Un
   * huérfano no es un quizás: ES un `Col`, y un `Col` sin migrar adentro de un `KapiGrid` pierde su
   * span y la fila se dibuja mal. No revienta como Mantine, pero rompe callado, que es peor de
   * encontrar. Certeza contra sospecha: por eso una regla aplica a las dos familias y la otra no.
   */
  const familiasHuerfanas = new Set();
  for (const info of ordered) {
    if (!info.reg || !info.reg.family || info.reg.role !== "member") continue;
    const root = rootOf(info);
    info.root = root;
    if (!root) {
      info.blockers.push({
        node: info.opening,
        prop: undefined,
        message: `<${info.tag.path}> sin su ${info.reg.family === "mantine-table" ? "<Table>" : "<Row>"} a la vista en este archivo: no se puede migrar sólo una parte`,
        suggestion: "Migra el componente que contiene la raíz junto con éste, o hazlo a mano."
      });
      familiasHuerfanas.add(info.reg.family);
      continue;
    }
    if (!groupMembers.has(root)) groupMembers.set(root, []);
    groupMembers.get(root).push(info);
  }

  /*
   * Un SLOT DE MIEMBRO con algo que este codemod no puede ver.
   *
   * `slot: true` marca a los elementos cuyos hijos son MIEMBROS y no contenido: dentro de un
   * `<Table.Tbody>` va un `Table.Tr`, no texto. Si ahí hay un componente propio, puede estar
   * emitiendo el miembro desde otro archivo —y entonces migrar la raíz lo deja sin su contexto: un
   * `Table.Tr` de Mantine dentro de un `KapiSheetBody` tira «Table component was not found in the
   * tree». El resultado COMPILA, así que no lo frena nada.
   *
   * Lo encontró el piloto de `portal`: `<Table><Table.Tbody><FilasEsqueleto/>` migró entera y con
   * razón según todo lo que el codemod veía, y rompió un test que estaba verde.
   *
   * LA GUARDA ES ANGOSTA A PROPÓSITO, porque la ancha es peor que el defecto:
   *
   * - Un componente propio DENTRO de una celda es contenido: no bloquea. Si bloqueara, casi ninguna
   *   tabla real migraría.
   * - Un elemento nativo (`<tr>`) tampoco: `KapiSheetBody` dibuja un `<tbody>` y el `<tr>` sigue
   *   siendo válido. Sólo los componentes (mayúscula) pueden emitir un miembro ajeno.
   * - `{rows.map((x) => <Table.Tr/>)}` SÍ migra: TODO lo que ese `.map` entrega es un miembro, así
   *   que está verificado. Es el patrón dominante y romperlo sería inaceptable.
   * - Lo que bloquea es que ALGO de lo entregado no se pueda verificar: un identificador suelto
   *   (`{filas}`), o un componente propio aunque esté al lado de un miembro visible
   *   (`{cargando ? <FilasEsqueleto/> : filas.map(…)}`). Ver `entregasDe`, abajo.
   *
   * OJO AL LEER: la regla NO es «¿hay algún miembro a la vista?». Ésa fue la primera versión y
   * tenía el agujero justo en el patrón de carga de arriba.
   */
  /**
   * Los elementos JSX que una expresión puede ENTREGAR al slot, o `null` si no se puede saber.
   *
   * La primera versión de esta guarda preguntaba «¿hay ALGÚN miembro visible acá adentro?» y, si lo
   * había, dejaba pasar la expresión entera. Eso tenía el agujero justo en el patrón más común:
   * `{cargando ? <FilasEsqueleto/> : filas.map((x) => <Table.Tr/>)}` tiene un `Table.Tr` a la vista,
   * así que pasaba, y la familia migraba con el componente opaco adentro. O sea el mismo
   * «Table component was not found in the tree» que la guarda venía a cerrar.
   *
   * La pregunta correcta no es si hay un miembro, es si TODO lo que la expresión puede entregar se
   * puede verificar. Por eso esto recorre las posiciones de resultado —las dos ramas de un ternario,
   * el cuerpo del callback de un `.map`, los elementos de un array, el lado derecho de un `&&`— y
   * devuelve `null` en cuanto llega a algo que no sabe leer (un identificador, una llamada ajena).
   */
  const UNIR = (listas) => (listas.some((l) => l === null) ? null : listas.flat());
  const entregasDe = (nodo) => {
    if (nodo === undefined) return [];
    if (ts.isJsxText(nodo)) return [];
    if (ts.isParenthesizedExpression(nodo)) return entregasDe(nodo.expression);
    if (ts.isJsxExpression(nodo)) return entregasDe(nodo.expression);
    if (ts.isJsxElement(nodo) || ts.isJsxSelfClosingElement(nodo)) return [nodo];
    if (ts.isJsxFragment(nodo)) return UNIR(nodo.children.map(entregasDe));
    if (ts.isConditionalExpression(nodo))
      return UNIR([entregasDe(nodo.whenTrue), entregasDe(nodo.whenFalse)]);
    if (ts.isBinaryExpression(nodo)) {
      const k = nodo.operatorToken.kind;
      // `cond && <X/>` sólo puede entregar la derecha; `a || b` y `a ?? b`, cualquiera de las dos.
      if (k === ts.SyntaxKind.AmpersandAmpersandToken) return entregasDe(nodo.right);
      if (k === ts.SyntaxKind.BarBarToken || k === ts.SyntaxKind.QuestionQuestionToken)
        return UNIR([entregasDe(nodo.left), entregasDe(nodo.right)]);
      return null;
    }
    if (ts.isArrayLiteralExpression(nodo)) return UNIR(nodo.elements.map(entregasDe));
    if (
      ts.isCallExpression(nodo) &&
      ts.isPropertyAccessExpression(nodo.expression) &&
      (nodo.expression.name.text === "map" || nodo.expression.name.text === "flatMap")
    )
      return UNIR(nodo.arguments.map(entregasDe));
    if (ts.isArrowFunction(nodo) || ts.isFunctionExpression(nodo)) {
      if (!ts.isBlock(nodo.body)) return entregasDe(nodo.body);
      const salidas = [];
      let sabemos = true;
      const ver = (n) => {
        if (ts.isFunctionLike(n)) return; // un closure de adentro no entrega a ESTE slot
        if (ts.isReturnStatement(n)) {
          const e = entregasDe(n.expression);
          if (e === null) sabemos = false;
          else salidas.push(...e);
        }
        ts.forEachChild(n, ver);
      };
      ts.forEachChild(nodo.body, ver);
      return sabemos ? salidas : null;
    }
    // Lo que no renderiza nada es inofensivo; el resto, no se sabe.
    if (
      nodo.kind === ts.SyntaxKind.NullKeyword ||
      nodo.kind === ts.SyntaxKind.TrueKeyword ||
      nodo.kind === ts.SyntaxKind.FalseKeyword ||
      ts.isStringLiteral(nodo) ||
      ts.isNumericLiteral(nodo) ||
      (ts.isIdentifier(nodo) && nodo.text === "undefined")
    )
      return [];
    return null;
  };
  const tagDe = (el) => (ts.isJsxElement(el) ? el.openingElement : el).tagName;
  const nombreDe = (el) => tagDe(el).getText(sf);
  /**
   * ¿Es un COMPONENTE, o un elemento nativo?
   *
   * Se decide sobre el AST y no sobre el texto, porque la regla de JSX no es «empieza en
   * mayúscula»: sólo el **identificador suelto en minúscula** es un elemento nativo. `<ui.Fila/>`
   * es un member expression, o sea un componente, y puede emitir un `Table.Tr` igual que cualquier
   * otro. Con la comparación sobre el texto se colaba.
   */
  const esComponente = (el) => {
    const tag = tagDe(el);
    return !ts.isIdentifier(tag) || /^[A-Z]/.test(tag.text);
  };

  for (const info of ordered) {
    if (!info.reg?.slot || !info.reg.family || !ts.isJsxElement(info.node)) continue;
    for (const hijo of info.node.children) {
      const entregas = entregasDe(hijo);
      let opaco;
      if (entregas === null) {
        const expr = ts.isJsxExpression(hijo) ? hijo.expression : hijo;
        opaco = `{${(expr?.getText(sf) ?? "?").slice(0, 24)}}`;
      } else {
        // Sólo un COMPONENTE puede emitir un miembro ajeno; un elemento nativo dibuja lo que dice.
        const ajeno = entregas.find((e) => infos.get(e)?.reg?.family !== info.reg.family && esComponente(e));
        if (ajeno === undefined) continue;
        opaco = `<${nombreDe(ajeno)} />`;
      }
      info.blockers.push({
        node: hijo,
        prop: undefined,
        message: `en el lugar de un miembro de <${info.tag.path}> hay algo que este codemod no puede ver (\`${opaco}\`): si eso emite un <${info.reg.family === "mantine-table" ? "Table.Tr" : "Col"}>, migrar la familia lo deja sin su contexto`,
        suggestion:
          "Migra a mano la familia junto con lo que dibuja sus partes, o pasá las partes ya migradas."
      });
    }
  }
  for (const info of ordered) {
    if (!info.reg) continue;
    if (info.reg.family && info.reg.role === "root") {
      const members = groupMembers.get(info) ?? [];
      // Un huérfano de la familia en este archivo alcanza: ver `familiasHuerfanas`.
      const huerfana = familiasHuerfanas.has(info.reg.family);
      const bad = huerfana || info.blockers.length > 0 || members.some((m) => m.blockers.length > 0);
      info.accepted = !bad;
      for (const m of members) m.accepted = !bad;
      if (bad) {
        const untouched = [info, ...members].filter((i) => i.blockers.length === 0).length;
        const at = lineOf(sf, info.opening.getStart(sf));
        summaries.push({
          level: "untranslated",
          group: true,
          ...at,
          component: info.tag.path,
          message: huerfana
            ? `Se dejaron sin tocar ${untouched} elementos de la familia (<${info.tag.path}> y los de adentro): hay partes de la familia sueltas en este archivo y no se sabe de qué raíz son.`
            : `Se dejaron sin tocar ${untouched} elementos de la familia (<${info.tag.path}> y los de adentro): se migra entera o no se migra.`,
          suggestion: "Resuelve los avisos de arriba y vuelve a correr el codemod."
        });
      }
    } else if (!info.reg.family) info.accepted = info.blockers.length === 0;
  }
  for (const info of ordered)
    if (info.reg?.family && info.reg.role === "member" && info.accepted === undefined) info.accepted = false;

  /* 4. Reporte de bloqueos y avisos. */
  for (const info of ordered) {
    for (const b of info.blockers) {
      const at = lineOf(sf, (b.node ?? info.opening).getStart(sf));
      report.push({
        level: "untranslated",
        ...at,
        component: info.tag.path,
        prop: b.prop,
        message: b.message,
        suggestion: b.suggestion
      });
    }
  }
  let noteOnce = false;
  for (const info of ordered) {
    if (!info.accepted) continue;
    for (const n of info.notes) {
      if (info.plan.noteOncePerFile) {
        if (noteOnce) continue;
        noteOnce = true;
      }
      report.push({
        level: "note",
        ...lineOf(sf, info.opening.getStart(sf)),
        component: info.tag.path,
        message: n
      });
    }
  }

  /* 5. Ediciones de las etiquetas aceptadas. */
  const accepted = ordered.filter((i) => i.accepted);
  const edits = [];
  const replacedIdents = new Set();
  const needed = new Set();
  for (const info of accepted) {
    const { plan, opening, closing } = info;
    // Un nombre en minúscula es un elemento del HOST (`<code>`), no un componente: JSX lo
    // resuelve solo, y pedirlo al import de la librería rompe el build con «Missing export».
    if (/^[A-Z]/.test(plan.name)) needed.add(plan.name);
    replacedIdents.add(info.tag.ident);
    const nameNode = opening.tagName;
    const atributos = opening.attributes.properties;
    // Cuando el traductor se llevó la clase propia al envoltorio (`fieldClassName`), ya no hay
    // un `className` al que pegarle la marca: hay que escribir uno nuevo para el control.
    const claseExistente =
      markClass &&
      !plan.mueveClassName &&
      atributos.find(
        (a) =>
          ts.isJsxAttribute(a) &&
          attrName(a) === "className" &&
          a.initializer &&
          ts.isStringLiteral(a.initializer)
      );
    // Si el traductor escribió una `className` propia (`Code` → `.kapi-code`), la marca se FUSIONA
    // adentro en vez de entrar como segundo atributo: dos `className` son JSX inválido y React se
    // queda con el último, así que la clase de Kapi se perdía entera.
    const claseDelPlan = plan.add ? /className="([^"]*)"/.exec(plan.add) : null;
    const planConMarca =
      claseDelPlan && markClass
        ? plan.add.replace(claseDelPlan[0], `className="${claseDelPlan[1]} ${markClass}"`)
        : plan.add;
    const marcaSuelta =
      markClass &&
      !claseDelPlan &&
      (plan.mueveClassName || !atributos.some((a) => ts.isJsxAttribute(a) && attrName(a) === "className"));
    const extra = [planConMarca, marcaSuelta ? `className="${markClass}"` : ""].filter(Boolean).join(" ");
    edits.push({
      start: nameNode.getStart(sf),
      end: nameNode.end,
      text: `${plan.name}${extra ? ` ${extra}` : ""}`
    });
    if (claseExistente)
      edits.push({
        start: claseExistente.initializer.getStart(sf),
        end: claseExistente.initializer.end,
        text: `"${claseExistente.initializer.text} ${markClass}"`
      });
    if (closing) {
      replacedIdents.add(resolveTag(closing.tagName, imports)?.ident);
      edits.push({ start: closing.tagName.getStart(sf), end: closing.tagName.end, text: plan.name });
    }
    const props = opening.attributes.properties;
    let prevEnd = opening.typeArguments ? opening.typeArguments.end + 1 : nameNode.end;
    for (const attr of props) {
      const action = plan.actions.get(attr);
      if (action?.replace !== undefined)
        edits.push({ start: attr.getStart(sf), end: attr.end, text: action.replace });
      else if (action?.remove) edits.push({ start: prevEnd, end: attr.end, text: "" });
      prevEnd = attr.end;
    }
  }

  /* 6. Imports. */
  const lineStart = (pos) => {
    let i = pos;
    while (i > 0 && (source[i - 1] === " " || source[i - 1] === "\t")) i -= 1;
    return i === 0 || source[i - 1] === "\n" ? i : pos;
  };
  const lineEnd = (pos) => (source.startsWith("\r\n", pos) ? pos + 2 : source[pos] === "\n" ? pos + 1 : pos);
  const stillUsed = (local) => {
    let used = false;
    const walk = (node) => {
      if (used || ts.isImportDeclaration(node)) return;
      if (ts.isIdentifier(node) && node.text === local && !replacedIdents.has(node)) used = true;
      ts.forEachChild(node, walk);
    };
    walk(sf);
    return used;
  };
  const touchedLocals = new Set(accepted.map((i) => i.tag.local));
  const decls = new Map();
  for (const [local, imp] of imports) {
    if ((imp.source !== MANTINE && imp.source !== REACTSTRAP) || imp.kind !== "named") continue;
    if (!decls.has(imp.decl)) decls.set(imp.decl, []);
    decls.get(imp.decl).push({ local, spec: imp.spec, imported: imp.imported });
  }
  const remaining = [];
  const removedDecls = new Set();
  for (const [decl, specs] of decls) {
    const removed = new Set(
      specs.filter((s) => touchedLocals.has(s.local) && !stillUsed(s.local)).map((s) => s.spec)
    );
    const kept = specs.filter((s) => !removed.has(s.spec));
    remaining.push(...kept.map((s) => s.imported));
    if (removed.size === 0) continue;
    const clause = decl.importClause;
    const nb = clause.namedBindings;
    const total = nb.elements.length;
    const keptTexts = nb.elements.filter((el) => !removed.has(el)).map((el) => el.getText(sf));
    if (keptTexts.length === 0 && total === removed.size) {
      if (clause.name) edits.push({ start: clause.name.end, end: nb.end, text: "" });
      else {
        removedDecls.add(decl);
        edits.push({ start: lineStart(decl.getStart(sf)), end: lineEnd(decl.end), text: "" });
      }
    } else edits.push({ start: nb.getStart(sf), end: nb.end, text: formatNamed(sf, nb, keptTexts) });
  }
  if (needed.size > 0) {
    const kapiDecl = sf.statements.find(
      (s) =>
        ts.isImportDeclaration(s) &&
        ts.isStringLiteral(s.moduleSpecifier) &&
        s.moduleSpecifier.text === KAPI &&
        s.importClause &&
        !s.importClause.isTypeOnly &&
        s.importClause.namedBindings &&
        ts.isNamedImports(s.importClause.namedBindings)
    );
    if (kapiDecl) {
      const nb = kapiDecl.importClause.namedBindings;
      const names = new Set(nb.elements.map((el) => el.getText(sf)));
      const missing = [...needed].filter((n) => !names.has(n));
      if (missing.length > 0)
        edits.push({
          start: nb.getStart(sf),
          end: nb.end,
          text: formatNamed(
            sf,
            nb,
            [...names, ...missing].sort((a, b) => a.localeCompare(b))
          )
        });
    } else {
      const importsList = sf.statements.filter(ts.isImportDeclaration);
      const first = importsList[0];
      const last = importsList.at(-1);
      const quote = first.moduleSpecifier.getText(sf)[0];
      const semi = first.getText(sf).endsWith(";") ? ";" : "";
      const line = `import { ${[...needed].sort((a, b) => a.localeCompare(b)).join(", ")} } from ${quote}${KAPI}${quote}${semi}`;
      const at = lineEnd(last.end);
      edits.push(
        at === last.end
          ? { start: at, end: at, text: `${eol}${line}` }
          : { start: at, end: at, text: `${line}${eol}` }
      );
    }
  }

  let text;
  try {
    text = applyEdits(source, edits);
  } catch (error) {
    return unchanged([
      ...report,
      {
        level: "error",
        line: 1,
        column: 1,
        message: `no se pudo aplicar el cambio (${error.message}); el archivo no se tocó`
      }
    ]);
  }
  if (text !== source && parseErrors(parse(text, filename)).length > 0)
    return unchanged([
      ...report,
      {
        level: "error",
        line: 1,
        column: 1,
        message: "el resultado no parseaba; el archivo no se tocó",
        suggestion: "Es un defecto del codemod: guarda el archivo y repórtalo."
      }
    ]);

  const rank = { error: 0, untranslated: 1, unsupported: 2, note: 3 };
  report.sort((a, b) => a.line - b.line || a.column - b.column || rank[a.level] - rank[b.level]);
  return {
    text,
    changed: text !== source,
    converted: accepted.length,
    report: [...report, ...summaries],
    remaining
  };
};

/* ───────────────────────── diff unificado ───────────────────────── */

/** Diff unificado (3 líneas de contexto) entre dos textos, sin dependencias. Vacío si son iguales. */
export const unifiedDiff = (before, after, label = "file") => {
  if (before === after) return "";
  const a = before.split("\n");
  const b = after.split("\n");
  // El `\n` final no es una línea más.
  if (a.at(-1) === "" && b.at(-1) === "") {
    a.pop();
    b.pop();
  }
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p += 1;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s += 1;
  const A = a.slice(p, a.length - s);
  const B = b.slice(p, b.length - s);
  if (A.length * B.length > 16_000_000)
    return `--- a/${label}\n+++ b/${label}\n(diff demasiado grande para mostrarlo)\n`;
  const w = B.length + 1;
  const dp = new Uint32Array((A.length + 1) * w);
  for (let i = A.length - 1; i >= 0; i -= 1)
    for (let j = B.length - 1; j >= 0; j -= 1)
      dp[i * w + j] =
        A[i] === B[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
  const ops = a.slice(0, p).map((t) => [" ", t]);
  let i = 0;
  let j = 0;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && A[i] === B[j]) {
      ops.push([" ", A[i]]);
      i += 1;
      j += 1;
    } else if (i < A.length && (j === B.length || dp[(i + 1) * w + j] >= dp[i * w + j + 1])) {
      ops.push(["-", A[i]]);
      i += 1;
    } else {
      ops.push(["+", B[j]]);
      j += 1;
    }
  }
  for (const t of a.slice(a.length - s)) ops.push([" ", t]);
  const CONTEXT = 3;
  const changed = ops.flatMap(([k], idx) => (k === " " ? [] : [idx]));
  const hunks = [];
  for (const idx of changed) {
    const last = hunks.at(-1);
    if (last && idx - last.end <= CONTEXT * 2) last.end = idx;
    else hunks.push({ start: idx, end: idx });
  }
  const out = [`--- a/${label}`, `+++ b/${label}`];
  for (const h of hunks) {
    const from = Math.max(0, h.start - CONTEXT);
    const to = Math.min(ops.length - 1, h.end + CONTEXT);
    const slice = ops.slice(from, to + 1);
    const oldStart = ops.slice(0, from).filter(([k]) => k !== "+").length + 1;
    const newStart = ops.slice(0, from).filter(([k]) => k !== "-").length + 1;
    out.push(
      `@@ -${oldStart},${slice.filter(([k]) => k !== "+").length} +${newStart},${slice.filter(([k]) => k !== "-").length} @@`
    );
    for (const [k, t] of slice) out.push(`${k}${t}`);
  }
  return `${out.join("\n")}\n`;
};

/* ───────────────────────── archivos ───────────────────────── */

/**
 * Archivos fuente bajo una ruta. Nunca sale de ella: no sigue enlaces simbólicos, y sólo acepta como
 * archivo lo que `isFile()` confirma (un directorio llamado `x.jsx` existe, y leerlo tira EISDIR; es el
 * mismo filo que documenta `renameBrand.test.mjs`). Saltea `node_modules`, `dist`, `build` y ocultos.
 */
export const listSourceFiles = (root) => {
  const found = [];
  const stat = statSync(root);
  if (stat.isFile()) return SOURCE_EXTENSIONS.has(extname(root)) ? [root] : [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith(".")) walk(join(dir, entry.name));
      } else if (
        entry.isFile() &&
        SOURCE_EXTENSIONS.has(extname(entry.name)) &&
        !entry.name.endsWith(".d.ts")
      ) {
        found.push(join(dir, entry.name));
      }
    }
  };
  walk(root);
  return found;
};
