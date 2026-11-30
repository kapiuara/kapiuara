import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { KAPI_SLOTS } from "./slotCatalog";

/*
 * Gate del override por partes. Ver `slotCatalog.ts` para el contrato.
 *
 * Un mecanismo que 20 componentes implementan y 106 no es peor que ninguno, porque parece
 * disponible y silenciosamente no lo está. Este gate hace que esa diferencia sea VISIBLE y que no
 * pueda crecer sola:
 *
 *   1. toda parte con clase propia (`kapi-<bloque>__<elemento>`) que dibuja el código está en el
 *      catálogo, o su bloque figura en `PENDING_BLOCKS` (la lista de lo que falta, con nombre) o la
 *      clase en `NOT_A_SLOT` (con el motivo). Un componente nuevo con partes que no declara nada
 *      pone esto en rojo y NOMBRA el archivo y la clase.
 *   2. lo que está en las listas de excepción tiene que seguir siendo cierto: un bloque pendiente que
 *      ya no dibuja partes, o que quedó cubierto, también falla. La lista sólo puede achicarse.
 *   3. un `.tsx` que usa `slot()` no escribe a mano la clase de una parte declarada (quedaría sin
 *      `data-slot` ni `classNames`, que es exactamente el agujero).
 *   4. cada clase del catálogo existe en algún CSS (una parte inventada o con typo no pasa).
 *   5. el catálogo está fijado nombre por nombre: quitar o renombrar una parte es un cambio de API.
 *
 * El DOM real (que cada parte declarada se dibuja, con su `data-slot` y su `classNames`) lo prueba
 * `slots.test.tsx`.
 *
 * Límite honesto: el escáner ve las clases con forma de elemento BEM (`bloque__elemento`), que son
 * las de 96 bloques. Las clases planas (`kapi-table-shell`, `kapi-tabletools`) sólo las cubre el
 * catálogo cuando alguien las declara a mano; un componente con partes de clase plana que no figura
 * en el catálogo no se detecta acá.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const FILES = walk(SRC).filter((f) => !/\.test\.tsx?$/.test(f) && !/\.types\.test\./.test(f));
const SOURCES = FILES.filter((f) => /\.tsx?$/.test(f) && !f.endsWith("slotCatalog.ts"));
const CSS = FILES.filter((f) => f.endsWith(".css"));

/** Sin comentarios: una clase nombrada en un comentario no es una parte dibujada. */
const stripComments = (code: string): string =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

const rel = (f: string): string => relative(SRC, f).split("\\").join("/");

const ELEMENT = /(?<![\w-])(kapi[a-z0-9]*(?:-[a-z0-9]+)*)__([a-z0-9]+(?:-[a-z0-9]+)*)/g;

/** clase de elemento → archivos que la dibujan */
const drawn = new Map<string, Set<string>>();
for (const file of SOURCES) {
  const code = stripComments(readFileSync(file, "utf8"));
  for (const m of code.matchAll(ELEMENT)) {
    const cls = `${m[1]}__${m[2]}`;
    (drawn.get(cls) ?? drawn.set(cls, new Set()).get(cls)!).add(rel(file));
  }
}

const catalogClasses = new Set<string>();
for (const parts of Object.values(KAPI_SLOTS))
  for (const cls of Object.values(parts as Record<string, string | null>))
    if (cls?.includes("__")) catalogClasses.add(cls);

const blockOf = (cls: string): string => cls.split("__")[0]!;

/**
 * Bloques con partes de clase propia que todavía NO declaran sus slots. Es la lista de lo que falta,
 * y sólo puede achicarse: cada bloque que se cubre sale de acá en el mismo commit.
 */
const PENDING_BLOCKS: readonly string[] = [
  "kapi-ac",
  "kapi-accesscard",
  "kapi-accordion",
  "kapi-acct",
  "kapi-actcol",
  "kapi-annotation",
  "kapi-badge",
  "kapi-bell",
  "kapi-btn",
  "kapi-cell",
  "kapi-comment",
  "kapi-composer",
  "kapi-cpanel",
  "kapi-ctxitem",
  "kapi-ctxlist",
  "kapi-ctxmenu",
  "kapi-ctxpanel",
  "kapi-ctxrec",
  "kapi-ctxslot",
  "kapi-divider-labeled",
  "kapi-dl",
  "kapi-dropdown",
  "kapi-evcal",
  "kapi-expandcol",
  "kapi-file",
  "kapi-file-viewer",
  "kapi-filterpill",
  "kapi-inputgroup",
  // Los tres gráficos se convierten juntos: comparten el marco y la tabla, y declarar uno solo
  // dejaría tres componentes hermanos con contratos distintos.
  "kapi-masonry",
  "kapi-navbadge",
  "kapi-panelgroup",
  "kapi-scroll-area",
  "kapi-slider",
  "kapi-statcard",
  "kapi-step",
  "kapi-steps",
  "kapi-tablefilter",
  "kapi-tablefoot",
  "kapi-tabletools",
  "kapi-tabs",
  "kapi-tag",
  "kapi-timeline",
  "kapi-tip",
  "kapi-tree",
  "kapi-truncate",
  "kapi-wz"
];

/**
 * Elementos de bloques ya cubiertos que NO son una parte que un consumidor quiera retocar, con el
 * motivo. Un wrapper estructural o un texto sólo para lectores de pantalla no es un slot.
 */
const NOT_A_SLOT: Readonly<Record<string, string>> = {
  "kapi-collapse__clip":
    "existe sólo para que la fila del grid pueda llegar a 0fr (`min-height: 0; overflow: hidden`); retocarlo rompería la animación",
  kapisel__inputwrap: "wrapper de posicionamiento del input y su placeholder; sin estilo propio que retocar",
  "kapisel__opt-body": "contenedor interno del texto de la opción; se retoca desde `option`",
  "kapisel__group-list": "`<ul role=group>` estructural; se retoca desde `group`",
  kapisel__sr: "texto sólo para lectores de pantalla",
  "kapi-rail__ext": "ícono de enlace externo, dentro de `item`",
  "kapi-rail__sr": "texto sólo para lectores de pantalla",
  "kapi-pageheader__sentinel": "centinela de scroll invisible (`aria-hidden`), sin estilo",
  "kapi-bubble__time":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (la hora hereda su aspecto de `.kapi-bubble__meta`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `time` y se retoca por ahí",
  "kapi-barchart__slot":
    "wrapper de `KapiTooltip` que lleva el dato de la columna como custom properties (`--kapi-chart-slot`, `--kapi-chart-y`) y reparte el ancho entre barras; `KapiTooltip` no reenvía `data-*`, así que no podría llevar `data-slot`, y retocarlo rompería la geometría. La marca visible es `bar`",
  "kapi-linechart__dotwrap":
    "wrapper de `KapiTooltip` que posiciona el punto desde `--kapi-chart-x`/`--kapi-chart-y`; `KapiTooltip` no reenvía `data-*` y retocarlo desplaza el punto del dato. La marca visible es `dot`",
  "kapi-scatterchart__dotwrap":
    "wrapper de `KapiTooltip` que posiciona el punto desde `--kapi-chart-x`/`--kapi-chart-y`; `KapiTooltip` no reenvía `data-*` y retocarlo desplaza el punto del dato. La marca visible es `dot`",
  "kapi-heatmap__cellwrap":
    "wrapper de `KapiTooltip` de cada celda (la grilla la ubica por orden); `KapiTooltip` no reenvía `data-*`. La marca visible es `cell`",
  "kapi-menubtn__chevron":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (la flecha hereda tamaño y color del botón). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `chevron` y se retoca por ahí",
  "kapi-menubtn__menu":
    "el menú desplegable de `KapiMenuButton`: lo dibuja `MenuList`, que sólo reenvía `className`/`style`/`id`/ARIA y no `data-*` (lo comparten `KapiContextMenu` y el menú de cuenta), así que no podría llevar `data-slot`. Además lo posicionan `usePlacement` y sus modificadores `--top`/`--bottom`/`--left`/`--right`. La marca visible del componente es `root`",
  "kapi-checklist__search":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el buscador es un `KapiInput` y toma su aspecto de `.kapi-inputbox`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `search` y se retoca por ahí",
  "kapi-facets__pending":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (la etiqueta de la faceta pendiente es un `KapiTag` y toma su aspecto de `.kapi-tag`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `pending` y se retoca por ahí",
  "kapi-facets__menu":
    "el menú desplegable de `KapiFacetedSearch`: lo dibuja `KapiPopover`, que no reenvía `data-*` (sólo `className`, `id`, ARIA y los props propios del popover), así que no podría llevar `data-slot`. Además lo posiciona el popover. Lo que hay adentro (`empty`, `option`, `count`, `facet`, `hint`) sí son partes",
  "kapi-avatargroup__more":
    'clase vestigial: no la estiliza NINGÚN CSS del paquete (el "+N" se distingue por el `tone="neutral"` de su avatar). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `more` y se retoca por ahí'
};

/**
 * Partes de un componente YA cubierto que se dibujan pero todavía no son slot, con el motivo. A
 * diferencia de `NOT_A_SLOT`, acá la parte SÍ es retocable en principio y falta hacerla.
 */
const DEFERRED_ELEMENTS: Readonly<Record<string, string>> = {
  "kapi-rail__avatar": "avatar del ítem de cuenta (`KapiRailAccount`, componente sin convertir)",
  "kapi-rail__more":
    "es la clase del envoltorio de `KapiMenuButton`, que no reenvía `data-*` ni `classNames`: sale cuando lo haga"
};

/** Archivos sin convertir que usan clases de partes ya declaradas por otro componente (se comparten). */
const SHARED_UNCONVERTED: readonly string[] = [
  "components/layout/KapiRailAccount.tsx" // `kapi-rail__item` / `__label`: el ítem de cuenta del pie del rail
];

/** Clases del catálogo que existen en el DOM pero ninguna regla CSS las nombra (hoy no tienen estilo propio). */
const NO_CSS_RULE: Readonly<Record<string, string>> = {
  kapisel__group: "`<li>` de un grupo del menú: sin estilo propio (el estilo está en su etiqueta y su lista)"
};

describe("override por partes: cobertura", () => {
  it("toda parte con clase propia está declarada, pendiente o justificada", () => {
    const missing: string[] = [];
    for (const [cls, files] of drawn) {
      if (catalogClasses.has(cls)) continue;
      if (PENDING_BLOCKS.includes(blockOf(cls))) continue;
      if (cls in NOT_A_SLOT || cls in DEFERRED_ELEMENTS) continue;
      missing.push(`  .${cls}  (${[...files].join(", ")})`);
    }
    expect(
      missing,
      `Partes que se dibujan sin declarar su slot. Declará la parte en KAPI_SLOTS (slotCatalog.ts) y dibujala con slot(), o, si es un wrapper sin sentido para el consumidor, ponela en NOT_A_SLOT con el motivo:\n${missing.join("\n")}`
    ).toEqual([]);
  });

  it("las excepciones siguen siendo ciertas (la lista de pendientes sólo se achica)", () => {
    const stale: string[] = [];
    for (const block of PENDING_BLOCKS) {
      const live = [...drawn.keys()].filter((c) => blockOf(c) === block && !catalogClasses.has(c));
      if (live.length === 0)
        stale.push(`  ${block}: ya no dibuja partes sin declarar; sacalo de PENDING_BLOCKS`);
    }
    for (const [name, list] of [
      ["NOT_A_SLOT", NOT_A_SLOT],
      ["DEFERRED_ELEMENTS", DEFERRED_ELEMENTS]
    ] as const)
      for (const cls of Object.keys(list)) {
        if (!drawn.has(cls)) stale.push(`  .${cls}: ya no se dibuja; sacala de ${name}`);
        if (catalogClasses.has(cls)) stale.push(`  .${cls}: está en el catálogo; sacala de ${name}`);
      }
    expect(stale, stale.join("\n")).toEqual([]);
  });

  it("un .tsx convertido no escribe a mano la clase de una parte declarada", () => {
    const bypass: string[] = [];
    const unconvertedSeen = new Set<string>();
    for (const file of SOURCES.filter((f) => f.endsWith(".tsx"))) {
      const code = stripComments(readFileSync(file, "utf8"));
      const usesSlot = /\bslot\(\s*[A-Z]+_SLOTS\b/.test(code);
      for (const cls of catalogClasses) {
        if (!new RegExp(`(?<![.\\w-])${cls}(?![\\w-])`).test(code)) continue;
        if (usesSlot) bypass.push(`  ${rel(file)} escribe "${cls}" a mano: dibujala con slot()`);
        else if (SHARED_UNCONVERTED.includes(rel(file))) unconvertedSeen.add(rel(file));
        else
          bypass.push(
            `  ${rel(file)} usa "${cls}" (clase declarada) sin pasar por slot(): convertilo o listalo en SHARED_UNCONVERTED`
          );
      }
    }
    const staleShared = SHARED_UNCONVERTED.filter((f) => !unconvertedSeen.has(f)).map(
      (f) => `  ${f}: ya no usa clases declaradas; sacalo de SHARED_UNCONVERTED`
    );
    expect([...bypass, ...staleShared], [...bypass, ...staleShared].join("\n")).toEqual([]);
  });

  it("cada clase del catálogo existe en algún CSS", () => {
    const css = CSS.map((f) => readFileSync(f, "utf8")).join("\n");
    const phantom: string[] = [];
    for (const [component, parts] of Object.entries(KAPI_SLOTS))
      for (const [part, cls] of Object.entries(parts as Record<string, string | null>)) {
        if (!cls) continue;
        if (cls in NO_CSS_RULE) continue;
        if (!new RegExp(`\\.${cls}(?![\\w-])`).test(css))
          phantom.push(`  ${component}.${part}: .${cls} no está en ningún CSS`);
      }
    expect(phantom, phantom.join("\n")).toEqual([]);
  });
});

/**
 * El contrato, nombre por nombre. Es una copia a propósito: tocar `KAPI_SLOTS` sin tocar esto pone
 * el test en rojo. AGREGAR una parte o un componente es un cambio de API menor (va al CHANGELOG);
 * QUITAR o RENOMBRAR una parte (o cambiar su clase) es un breaking change (no se conserva el nombre viejo).
 */
const EXPECTED_SLOTS: Record<string, Record<string, string | null>> = {
  codeBlock: {
    root: "kapi-codeblock",
    bar: "kapi-codeblock__bar",
    title: "kapi-codeblock__title",
    copy: null,
    pre: "kapi-codeblock__pre",
    numbers: "kapi-codeblock__nums",
    code: "kapi-codeblock__code"
  },
  diff: {
    root: "kapi-diff",
    bar: "kapi-diff__bar",
    empty: "kapi-diff__empty",
    body: "kapi-diff__body",
    hunk: null,
    skip: "kapi-diff__skip",
    row: "kapi-diff__row",
    cell: "kapi-diff__cell",
    number: "kapi-diff__num",
    sign: "kapi-diff__sign",
    text: "kapi-diff__text"
  },
  highlight: {
    root: null,
    hit: "kapi-highlight__hit"
  },
  toc: {
    root: null,
    heading: "kapi-toc__heading",
    list: "kapi-toc__list",
    item: "kapi-toc__item",
    link: "kapi-toc__link"
  },
  card: {
    root: "kapi-card",
    header: "kapi-panelcard__head",
    title: null,
    actions: "kapi-panelcard__actions",
    body: "kapi-card__body",
    footer: "kapi-card__foot"
  },
  modal: {
    overlay: "kapi-modal-overlay",
    root: "kapi-modal",
    header: "kapi-modal__head",
    title: "kapi-modal__title",
    subtitle: "kapi-modal__sub",
    close: "kapi-modal__x",
    body: "kapi-modal__body",
    footer: "kapi-modal__foot"
  },
  table: {
    root: "kapi-table-shell",
    toolbar: "kapi-tabletools",
    scrollArea: null,
    table: "kapi-table2",
    datasetNotice: "kapi-table__dataset",
    pagination: "kapi-tablefoot"
  },
  select: {
    root: null,
    icon: "kapisel__icon",
    label: "kapisel__chiplabel",
    values: "kapisel__values",
    single: "kapisel__single",
    placeholder: "kapisel__placeholder",
    tag: "kapisel__chip",
    tagLabel: "kapisel__chip-label",
    tagRemove: "kapisel__chip-x",
    input: "kapisel__input",
    combo: "kapisel__combo",
    spinner: "kapisel__spinner",
    clear: "kapisel__clear",
    caret: "kapisel__caret",
    menu: "kapisel__menu",
    list: "kapisel__list",
    group: "kapisel__group",
    groupLabel: "kapisel__group-label",
    option: "kapisel__opt",
    check: "kapisel__check",
    status: "kapisel__status"
  },
  shell: {
    root: "kapi",
    content: "kapi-content",
    reopen: "kapi-content__reopen"
  },
  rail: {
    root: "kapi-rail",
    brand: "kapi-rail__brand",
    start: "kapi-rail__start",
    scroll: "kapi-rail__scroll",
    indicator: "kapi-rail__indicator",
    item: "kapi-rail__item",
    label: "kapi-rail__label",
    separator: "kapi-rail__sep",
    end: "kapi-rail__end"
  },
  pageheader: {
    root: "kapi-pageheader",
    reopen: "kapi-pageheader__reopen",
    main: "kapi-pageheader__main",
    breadcrumb: "kapi-pageheader__breadcrumb",
    titleRow: "kapi-pageheader__titlerow",
    title: "kapi-pageheader__title",
    subtitle: "kapi-pageheader__subtitle",
    meta: "kapi-pageheader__meta",
    actions: "kapi-pageheader__actions"
  },
  alert: {
    root: "kapi-alert",
    icon: "kapi-alert__ico",
    body: "kapi-alert__body",
    title: "kapi-alert__title",
    message: "kapi-alert__msg",
    close: "kapi-alert__close"
  },
  countdown: {
    root: "kapi-countdown",
    prefix: "kapi-countdown__prefix",
    time: "kapi-countdown__time"
  },
  empty: {
    root: "kapi-empty",
    icon: "kapi-empty__icon",
    title: "kapi-empty__title",
    description: "kapi-empty__desc",
    action: "kapi-empty__action"
  },
  shortcutsHelp: {
    group: "kapi-shortcuts__group",
    groupTitle: "kapi-shortcuts__title",
    list: "kapi-shortcuts__list",
    row: "kapi-shortcuts__row",
    keys: "kapi-shortcuts__keys",
    description: "kapi-shortcuts__what"
  },
  avatarGroup: {
    root: "kapi-avatargroup",
    item: "kapi-avatargroup__item",
    // Sin clase propia: `.kapi-avatargroup__more` no existe en ningún CSS (ver `avatarGroupSlots.ts`).
    more: null
  },
  messageBubble: {
    root: "kapi-bubble",
    author: "kapi-bubble__author",
    reply: "kapi-bubble__reply",
    text: "kapi-bubble__text",
    media: "kapi-bubble__media",
    meta: "kapi-bubble__meta",
    // Sin clase propia: `.kapi-bubble__time` no existe en ningún CSS (ver `messageBubbleSlots.ts`).
    time: null,
    status: "kapi-bubble__status"
  },
  composer: {
    root: "kapi-chatcomposer",
    field: "kapi-chatcomposer__field",
    side: "kapi-chatcomposer__side",
    input: "kapi-chatcomposer__input",
    send: "kapi-chatcomposer__send"
  },
  chatDivider: { root: "kapi-chatdiv", label: "kapi-chatdiv__label" },
  chatList: {
    root: "kapi-chatlist",
    item: "kapi-chatlist__item",
    avatar: "kapi-chatlist__avatar",
    main: "kapi-chatlist__main",
    top: "kapi-chatlist__top",
    name: "kapi-chatlist__name",
    time: "kapi-chatlist__time",
    bottom: "kapi-chatlist__bottom",
    preview: "kapi-chatlist__preview"
  },
  chatThread: {
    root: "kapi-chatthread",
    scroll: "kapi-chatthread__scroll",
    content: "kapi-chatthread__content",
    pill: "kapi-chatthread__pill"
  },
  typingIndicator: {
    root: "kapi-typing",
    dots: "kapi-typing__dots",
    dot: "kapi-typing__dot",
    text: "kapi-typing__text"
  },
  barChart: {
    root: "kapi-barchart",
    head: "kapi-barchart__head",
    title: "kapi-barchart__title",
    empty: "kapi-barchart__empty",
    tablewrap: "kapi-barchart__tablewrap",
    table: "kapi-barchart__table",
    serie: "kapi-barchart__serie",
    swatch: "kapi-barchart__swatch",
    legend: "kapi-barchart__legend",
    legenditem: "kapi-barchart__legenditem",
    plot: "kapi-barchart__plot",
    axis: "kapi-barchart__axis",
    tick: "kapi-barchart__tick",
    ticklabel: "kapi-barchart__ticklabel",
    groups: "kapi-barchart__groups",
    group: "kapi-barchart__group",
    bars: "kapi-barchart__bars",
    bar: "kapi-barchart__bar",
    value: "kapi-barchart__value",
    cat: "kapi-barchart__cat"
  },
  lineChart: {
    root: "kapi-linechart",
    head: "kapi-linechart__head",
    title: "kapi-linechart__title",
    empty: "kapi-linechart__empty",
    tablewrap: "kapi-linechart__tablewrap",
    table: "kapi-linechart__table",
    serie: "kapi-linechart__serie",
    swatch: "kapi-linechart__swatch",
    legend: "kapi-linechart__legend",
    legenditem: "kapi-linechart__legenditem",
    plot: "kapi-linechart__plot",
    axis: "kapi-linechart__axis",
    tick: "kapi-linechart__tick",
    ticklabel: "kapi-linechart__ticklabel",
    canvas: "kapi-linechart__canvas",
    svg: "kapi-linechart__svg",
    area: "kapi-linechart__area",
    line: "kapi-linechart__line",
    dot: "kapi-linechart__dot",
    endlabel: "kapi-linechart__endlabel",
    cats: "kapi-linechart__cats",
    cat: "kapi-linechart__cat"
  },
  scatterChart: {
    root: "kapi-scatterchart",
    head: "kapi-scatterchart__head",
    title: "kapi-scatterchart__title",
    empty: "kapi-scatterchart__empty",
    tablewrap: "kapi-scatterchart__tablewrap",
    table: "kapi-scatterchart__table",
    serie: "kapi-scatterchart__serie",
    swatch: "kapi-scatterchart__swatch",
    legend: "kapi-scatterchart__legend",
    legenditem: "kapi-scatterchart__legenditem",
    plot: "kapi-scatterchart__plot",
    axisy: "kapi-scatterchart__axisy",
    ticky: "kapi-scatterchart__ticky",
    tickx: "kapi-scatterchart__tickx",
    ticklabel: "kapi-scatterchart__ticklabel",
    canvas: "kapi-scatterchart__canvas",
    dot: "kapi-scatterchart__dot",
    axisx: "kapi-scatterchart__axisx"
  },
  sparkline: {
    root: "kapi-sparkline",
    svg: "kapi-sparkline__svg",
    area: "kapi-sparkline__area",
    line: "kapi-sparkline__line",
    last: "kapi-sparkline__last"
  },
  heatmap: {
    root: "kapi-heatmap",
    head: "kapi-heatmap__head",
    title: "kapi-heatmap__title",
    empty: "kapi-heatmap__empty",
    tablewrap: "kapi-heatmap__tablewrap",
    table: "kapi-heatmap__table",
    plot: "kapi-heatmap__plot",
    grid: "kapi-heatmap__grid",
    corner: "kapi-heatmap__corner",
    colhead: "kapi-heatmap__colhead",
    rowhead: "kapi-heatmap__rowhead",
    cell: "kapi-heatmap__cell",
    legend: "kapi-heatmap__legend",
    legenditem: "kapi-heatmap__legenditem",
    swatch: "kapi-heatmap__swatch"
  },
  toast: {
    root: "kapi-toasts",
    urgent: "kapi-toasts__urgent",
    item: "kapi-toast",
    icon: "kapi-toast__icon",
    message: "kapi-toast__msg",
    description: "kapi-toast__desc",
    action: "kapi-toast__action",
    close: "kapi-toast__x"
  },
  fab: {
    root: "kapi-fab-wrap",
    panel: "kapi-fab-panel",
    panelHead: "kapi-fab-panel__head",
    panelTitle: "kapi-fab-panel__title",
    panelClose: "kapi-fab-panel__close",
    panelBody: "kapi-fab-panel__body",
    actions: "kapi-fab-actions",
    action: "kapi-fab-act",
    actionLabel: "kapi-fab-act__label",
    actionButton: "kapi-fab-act__btn",
    main: "kapi-fab-main",
    mainIcon: "kapi-fab-main__ico"
  },
  progress: {
    root: null,
    head: "kapi-progress__head",
    label: "kapi-progress__label",
    value: "kapi-progress__value",
    bar: "kapi-progress__bar",
    fill: "kapi-progress__fill",
    ring: "kapi-progress__ring",
    track: "kapi-progress__track",
    arc: "kapi-progress__arc",
    center: "kapi-progress__center"
  },
  tour: {
    root: "kapi-tour",
    highlight: "kapi-tour__hl",
    pop: "kapi-tour__pop",
    close: "kapi-tour__x",
    title: "kapi-tour__title",
    description: "kapi-tour__desc",
    foot: "kapi-tour__foot",
    progress: "kapi-tour__prog",
    footActions: "kapi-tour__foot-actions"
  },
  bulkBar: {
    root: "kapi-bulk-bar",
    label: "kapi-bulk-bar__label",
    actions: "kapi-bulk-bar__actions"
  },
  offlineBanner: {
    root: null,
    icon: "kapi-offline-banner__icon",
    text: "kapi-offline-banner__text"
  },
  unsavedBar: {
    root: "kapi-unsaved-bar",
    label: "kapi-unsaved-bar__label",
    dot: "kapi-unsaved-bar__dot",
    actions: "kapi-unsaved-bar__actions"
  },
  commandPalette: {
    root: "kapi-cmdk",
    search: "kapi-cmdk__search",
    searchIcon: "kapi-cmdk__search-icon",
    input: "kapi-cmdk__input",
    list: "kapi-cmdk__list",
    group: "kapi-cmdk__group",
    groupLabel: "kapi-cmdk__group-label",
    item: "kapi-cmdk__item",
    icon: "kapi-cmdk__icon",
    label: "kapi-cmdk__label",
    trailing: "kapi-cmdk__trailing",
    empty: "kapi-cmdk__empty",
    footer: "kapi-cmdk__foot"
  },
  confirm: {
    icon: "kapi-confirm__icon",
    title: "kapi-confirm__title",
    message: "kapi-confirm__msg",
    error: "kapi-confirm__error"
  },
  viewport: {
    root: "kapi-viewport",
    stage: "kapi-viewport__stage",
    controls: "kapi-viewport__controls"
  },
  imageViewer: {
    root: "kapi-imgviewer",
    bar: "kapi-imgviewer__bar",
    title: "kapi-imgviewer__title",
    count: "kapi-imgviewer__count",
    stage: "kapi-imgviewer__stage",
    img: "kapi-imgviewer__img",
    prev: "kapi-imgviewer__prev",
    next: "kapi-imgviewer__next",
    caption: "kapi-imgviewer__caption"
  },
  loading: {
    overlay: "kapi-loading-overlay",
    root: "kapi-loading",
    message: "kapi-loading__msg"
  },
  menuButton: {
    root: "kapi-menubtn",
    chevron: null
  },
  shapeSheet: {
    root: "kapi-shape",
    fab: "kapi-shape__fab",
    sheet: "kapi-shape__sheet",
    head: "kapi-shape__head",
    title: "kapi-shape__title",
    close: "kapi-shape__close",
    body: "kapi-shape__body"
  },
  offcanvas: {
    root: "kapi-offc",
    dock: "kapi-offc__dock",
    panel: "kapi-offc__panel",
    resize: "kapi-offc__resize",
    head: "kapi-offc__head",
    title: "kapi-modal__title",
    subtitle: "kapi-modal__sub",
    close: "kapi-modal__x",
    body: "kapi-offc__body",
    footer: "kapi-offc__foot",
    companion: "kapi-offc__companion",
    companionHead: "kapi-offc__head",
    companionTitle: "kapi-modal__title",
    companionSubtitle: "kapi-modal__sub",
    companionClose: "kapi-modal__x",
    companionBody: "kapi-offc__body",
    companionFooter: "kapi-offc__foot"
  },
  splitModal: {
    overlay: "kapi-modal-overlay",
    split: null,
    root: "kapi-modal",
    header: "kapi-modal__head",
    title: "kapi-modal__title",
    subtitle: "kapi-modal__sub",
    close: "kapi-modal__x",
    body: "kapi-modal__body",
    footer: "kapi-modal__foot",
    aside: "kapi-splitmodal__aside",
    asideHeader: "kapi-modal__head",
    asideTitle: "kapi-modal__title",
    asideClose: "kapi-modal__x",
    asideBody: "kapi-modal__body",
    asideFooter: "kapi-modal__foot"
  },
  input: {
    root: null,
    control: "kapi-inputbox__control",
    icon: "kapi-inputbox__icon",
    affix: "kapi-inputbox__affix",
    reveal: "kapi-inputbox__reveal",
    clear: "kapi-inputbox__clear",
    kbd: "kapi-inputbox__kbd"
  },
  switch: {
    root: null,
    control: "kapi-switch",
    track: "kapi-switch__track"
  },
  checkCard: {
    root: null,
    title: "kapi-checkcard__t",
    description: "kapi-checkcard__s"
  },
  checklist: {
    root: "kapi-checklist",
    label: "kapi-checklist__label",
    search: null,
    bulk: "kapi-checklist__bulk",
    bulkButton: null,
    list: "kapi-checklist__list",
    option: "kapi-checklist__option",
    box: "kapi-checklist__box",
    text: "kapi-checklist__text",
    name: "kapi-checklist__name",
    description: "kapi-checklist__desc",
    empty: "kapi-checklist__empty"
  },
  rating: {
    root: null,
    star: "kapi-rating__star",
    base: "kapi-rating__base",
    fill: "kapi-rating__fill"
  },
  segmented: {
    root: "kapi-seg",
    indicator: "kapi-seg__indicator",
    button: "kapi-seg__btn",
    icon: "kapi-seg__ico",
    count: "kapi-seg__n"
  },
  pinInput: {
    root: "kapi-pin",
    box: "kapi-pin__box"
  },
  numberStepper: {
    root: null,
    decrease: "kapi-stepper__btn",
    input: "kapi-stepper__input",
    increase: "kapi-stepper__btn"
  },
  tagInput: {
    root: null,
    box: "kapi-taginput__box",
    tags: "kapi-taginput__tags",
    item: "kapi-taginput__item",
    input: "kapi-taginput__input",
    error: "kapi-taginput__error"
  },
  searchChip: {
    root: null,
    icon: "kapi-searchchip__icon",
    input: "kapi-searchchip__input",
    clear: "kapi-searchchip__clear"
  },
  fileUpload: {
    root: "kapi-upload-wrap",
    zone: "kapi-upload",
    icon: "kapi-upload__ico",
    body: "kapi-upload__body",
    title: "kapi-upload__t",
    hint: "kapi-upload__s",
    input: "kapi-upload__input",
    list: "kapi-upload__list",
    file: "kapi-upload__file",
    fileIcon: "kapi-upload__fileico",
    name: "kapi-upload__name",
    size: "kapi-upload__size",
    remove: null,
    progress: "kapi-upload__progress"
  },
  facetedSearch: {
    root: "kapi-facets",
    icon: "kapi-facets__icon",
    pending: null,
    date: "kapi-facets__date",
    input: "kapi-facets__input",
    clear: "kapi-facets__clear",
    empty: "kapi-facets__empty",
    option: "kapi-facets__opt",
    count: "kapi-facets__count",
    facet: "kapi-facets__facet",
    hint: "kapi-facets__hint"
  },
  calendar: {
    root: "kapi-dp__cal",
    head: "kapi-dp__head",
    prevMonth: "kapi-dp__nav",
    title: "kapi-dp__title",
    nextMonth: "kapi-dp__nav",
    grid: "kapi-dp__grid",
    row: "kapi-dp__row",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day"
  },
  datePicker: {
    root: "kapi-dp",
    field: "kapi-dp__field",
    label: "kapi-dp__label",
    input: "kapi-dp__input",
    toggle: "kapi-dp__toggle",
    pop: "kapi-dp__pop",
    calendar: "kapi-dp__cal",
    head: "kapi-dp__head",
    prevMonth: "kapi-dp__nav",
    title: "kapi-dp__title",
    nextMonth: "kapi-dp__nav",
    grid: "kapi-dp__grid",
    row: "kapi-dp__row",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day",
    foot: "kapi-dp__foot",
    clear: "kapi-dp__link",
    today: "kapi-dp__link",
    time: "kapi-dp__time",
    timeColumns: "kapi-dp__time-cols",
    timeColumn: "kapi-dp__time-col",
    timeOption: "kapi-dp__time-opt"
  },
  dateRangePicker: {
    root: "kapi-dp",
    field: "kapi-dp__field",
    label: "kapi-dp__label",
    input: "kapi-dp__input",
    toggle: "kapi-dp__toggle",
    pop: "kapi-dp__pop",
    calendar: "kapi-dp__cal",
    head: "kapi-dp__head",
    prevMonth: "kapi-dp__nav",
    title: "kapi-dp__title",
    nextMonth: "kapi-dp__nav",
    grid: "kapi-dp__grid",
    row: "kapi-dp__row",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day",
    foot: "kapi-dp__foot",
    clear: "kapi-dp__link",
    hint: "kapi-dp__hint",
    open: "kapi-dp__open",
    openEnd: "kapi-dp__link",
    openStart: "kapi-dp__link"
  }
};

describe("override por partes: contrato fijado", () => {
  it("KAPI_SLOTS coincide con la lista fijada", () => {
    expect(KAPI_SLOTS as unknown).toEqual(EXPECTED_SLOTS);
  });
});
