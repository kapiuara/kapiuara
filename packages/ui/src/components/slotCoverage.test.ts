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
 *
 * ESTÁ VACÍA desde el lote 14 (los últimos tres fueron `kapi-dp`, `kapi-inputgroup` y `kapi-tip`):
 * no queda ningún bloque con partes sin declarar. Se deja la lista —y no se borra el mecanismo—
 * porque es la única salida legítima para un bloque nuevo que entre con partes y todavía no se
 * convierta; la regla 2 la mantiene honesta en los dos sentidos (un bloque ya cubierto que se
 * agregue acá falla, y uno pendiente que se cubra también).
 */
const PENDING_BLOCKS: readonly string[] = [];

/**
 * Elementos de bloques ya cubiertos que NO son una parte que un consumidor quiera retocar, con el
 * motivo. Un wrapper estructural o un texto sólo para lectores de pantalla no es un slot.
 */
const NOT_A_SLOT: Readonly<Record<string, string>> = {
  "kapi-barchart__room":
    "sizer invisible de los valores de un gráfico acostado: repite sus textos sin alto para que la grilla les reserve lugar. No se ve ni se lee; la marca visible es `value`",
  "kapi-barchart__valuebox":
    "caja de posición de la etiqueta de valor de una barra horizontal (la mantiene dentro del trazado); lo que se retoca es la etiqueta",
  "kapi-launcher__state":
    "contenedor del estado de carga o de error del panel; lo que se ve es un `KapiSpinner` o un `KapiEmpty`, que se retocan con los suyos",
  "kapi-collapse__clip":
    "existe sólo para que la fila del grid pueda llegar a 0fr (`min-height: 0; overflow: hidden`); retocarlo rompería la animación",
  kapisel__inputwrap: "wrapper de posicionamiento del input y su placeholder; sin estilo propio que retocar",
  "kapisel__opt-body": "contenedor interno del texto de la opción; se retoca desde `option`",
  "kapisel__group-list": "`<ul role=group>` estructural; se retoca desde `group`",
  kapisel__sr: "texto sólo para lectores de pantalla",
  kapisel__unresolved:
    "estado del valor mientras su opción no llegó (el «…» apagado): un modificador de la parte `value`, no una parte",
  "kapi-overflow-menu__group":
    "grupo interno del ⋯ con los ítems de un `KapiMenuButton` pasado como acción (un error de uso que se aplana); se retoca desde `overflowMenu` del dueño",
  "kapi-ctxslot__bartext":
    "envoltorio del título y la sección dentro de la fila `bar`, sólo para cortar con puntos suspensivos; se retoca desde `bar`",
  "kapi-rail__ext": "ícono de enlace externo, dentro de `item`",
  "kapi-rail__sr": "texto sólo para lectores de pantalla",
  "kapi-rail__more-icon":
    "envoltorio que lleva el ícono de un ítem del rail al tamaño de menú dentro del «Más»; el ícono es el de la app",
  "kapi-accesscard__sr":
    "texto sólo para lectores de pantalla (el aviso de pestaña nueva del enlace con `newTab`)",
  "kapi-bell__sr": "texto sólo para lectores de pantalla (la marca «Sin leer» de cada notificación)",
  "kapi-accordion__clip":
    "igual que `kapi-collapse__clip`, del que copia el CSS exacto (`min-height: 0; overflow: hidden`): existe sólo para que la fila del grid pueda llegar a 0fr, y retocarlo rompería la animación",
  "kapi-accordion__title":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el título hereda del botón, `.kapi-accordion__trigger`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte que se retoca es `trigger`",
  "kapi-cpanel__stripbtn":
    "lo dibuja `KapiCollapsiblePanelStripButton`, un componente aparte que el consumidor usa él mismo y que ya recibe su propio `className`: `classNames` del panel nunca le llegaría",
  "kapi-navbadge__sr": "texto sólo para lectores de pantalla",
  "kapi-searchtrigger__label":
    "KapiSearchTrigger no tiene `classNames`: es un botón chico de un solo dibujo, y el texto lo da `label`",
  "kapi-searchtrigger__kbd": "el atajo de KapiSearchTrigger, una `.kapi-kbd` que se oculta en el celular",
  "kapi-toolbar__separator":
    "lo dibuja `KapiToolbarSeparator`, un componente aparte que la app usa ella misma y que recibe su propio `className`",
  "kapi-imageframe__img":
    "KapiImageFrame no tiene `classNames`: es un marco con una sola imagen adentro, y la imagen la da `src`",
  "kapi-tabpanel__printtitle":
    "el título de papel de `KapiTabPanel printTitle`: KapiTabPanel no tiene `classNames` y el título lo da la prop",
  "kapi-pdfpage__canvas":
    "KapiPdfPage no tiene `classNames`: el canvas es de pdf.js, que lo dibuja por la ref",
  "kapi-pdfpage__text": "KapiPdfPage no tiene `classNames`: la capa de texto la llena pdf.js por la ref",
  "kapi-fieldset__legend":
    "KapiFieldset no tiene `classNames`: es un `<fieldset>` sin aspecto, y quien quiera otra `legend` la escribe como primer hijo",
  "kapi-steps__sr":
    "texto sólo para lectores de pantalla (dice el estado del paso, que visualmente se ve por la forma del marcador)",
  "kapi-tabletools__chip":
    "no existe suelta: el CSS sólo define `kapi-tabletools__chip--icon`, un modificador del chip compartido (`.kapi-filterchip`). No hay elemento propio que retocar",
  "kapi-tabletools__colsearch":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el buscador de columnas hereda del menú). Se sigue emitiendo por si alguna app la apunta desde afuera",
  "kapi-tabletools__columns":
    "segunda clase del MISMO elemento cuya parte es `columnsMenu`: un elemento lleva un solo `data-slot`, y ése es el del menú de columnas",
  "kapi-dropdown__menu":
    "otra clase del mismo elemento que `columnsMenu` (con `--up`/`--down`, que la posicionan). Se retoca por `columnsMenu`",
  "kapi-tablefilter__col":
    'la dibuja un `KapiSelect`, que tiene `data-slot` propio y no reenvía el de afuera: un elemento lleva un solo `data-slot`, y ahí gana el del select. Mismo caso que `kapi-barchart__slot`. Se alcanza con `[data-slot="select-root"]` dentro del filtro',
  "kapi-tablefilter__group":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete. El grupo lo dibuja `KapiInputGroup`, que ya recibe su propio `className`",
  "kapi-tree__sr":
    "texto sólo para lectores de pantalla (el estado de carga, el error de un nodo y la región viva de los movimientos); retocarlo rompería el recorte que lo mantiene invisible",
  "kapi-tree__back-text": "texto del botón, dentro de `back`",
  "kapi-tree__error": "párrafo del error de una rama, dentro de `empty`",
  "kapi-tree__pad":
    "relleno de la virtualización: dos `<li aria-hidden>` con el alto en px que reservan el espacio de los nodos que no se dibujan; retocarlo desalinea el scroll",
  "kapi-pageheader__sentinel": "centinela de scroll invisible (`aria-hidden`), sin estilo",
  "kapi-dp__row":
    'la fila de la grilla de días (`role="row"`): su única regla CSS es `display: contents`, o sea que NO genera caja. Un consumidor no tiene nada que retocar ahí (el navegador descarta todo lo que no se herede) y cambiarle el `display` saca a los días de la grilla, que es lo que alinea las columnas con los encabezados. Las partes son `grid` y `day`',
  "kapi-bubble__time":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (la hora hereda su aspecto de `.kapi-bubble__meta`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `time` y se retoca por ahí",
  "kapi-barchart__slot":
    'wrapper de `KapiTooltip` que lleva el dato de la columna como custom properties (`--kapi-chart-slot`, `--kapi-chart-y`) y reparte el ancho entre barras; desde el lote 14 ese elemento lleva el `data-slot` del tooltip (`tooltip`) y `KapiTooltip` sigue sin reenviar `data-*` (sus props son `KapiRootProps`, no hay `{...rest}`), así que no puede llevar el del gráfico: un elemento lleva uno solo. Retocarlo además rompería la geometría. La marca visible es `bar`, y el envoltorio se alcanza con `[data-slot="tooltip"]` dentro del gráfico',
  "kapi-linechart__dotwrap":
    "wrapper de `KapiTooltip` que posiciona el punto desde `--kapi-chart-x`/`--kapi-chart-y`; desde el lote 14 ese elemento lleva el `data-slot` del tooltip y `KapiTooltip` sigue sin reenviar `data-*`, así que no puede llevar el del gráfico. Retocarlo desplaza el punto del dato. La marca visible es `dot`",
  "kapi-scatterchart__dotwrap":
    "wrapper de `KapiTooltip` que posiciona el punto desde `--kapi-chart-x`/`--kapi-chart-y`; desde el lote 14 ese elemento lleva el `data-slot` del tooltip y `KapiTooltip` sigue sin reenviar `data-*`, así que no puede llevar el del gráfico. Retocarlo desplaza el punto del dato. La marca visible es `dot`",
  "kapi-fieldchip__grip":
    "el asa del chip compartido por `KapiPivot` y `KapiColumnPicker`, decorativa (`aria-hidden`). La marca visible es `chip`",
  "kapi-fieldchip__label":
    "el botón del chip compartido: ocupa todo el chip y hereda su aspecto. La marca visible es `chip`",
  "kapi-fieldchip__text": "recorta el nombre del campo con puntos suspensivos; no tiene aspecto propio",
  "kapi-fieldchip__summary": "sólo pinta el filtro escrito después del nombre, dentro de `chip`",
  "kapi-fieldchip__remove": "la × del chip compartido; hereda el aspecto de `chip`",
  "kapi-fieldpop__title": "el nombre del campo arriba de lo que abre el chip. La marca visible es `panel`",
  "kapi-fieldpop__hint": "la ayuda del filtro dentro de `panel`",
  "kapi-fieldpop__actions": "acomoda los botones de `panel`, que son `KapiButton` con su propio `data-slot`",
  "kapi-conditions__first": "el «Donde» de la primera condición, dentro de `join`",
  "kapi-conditions__range": "acomoda los campos Desde y Hasta dentro de `value`",
  "kapi-colpicker__range": "acomoda los campos Desde y Hasta dentro de `panel`",
  "kapi-pivot__body":
    "la grilla de dos columnas: existe porque un contenedor no puede responder a su propia `@container`",
  "kapi-pivot__fieldlist": "el contenedor que scrollea dentro de `fields`",
  "kapi-pivot__title": "rótulo de un grupo de campos o de una zona; va dentro de `fields` y de `zone`",
  "kapi-pivot__fieldgroup": "la `<ul>` sin viñetas de cada grupo de campos; las filas son `field`",
  "kapi-pivot__hint": "texto de ayuda: zona vacía, búsqueda sin campos o columnas recortadas",
  "kapi-pivot__main": "apila las zonas y la tabla; no tiene aspecto propio",
  "kapi-pivot__chips": "acomoda los chips dentro de `zone`",
  "kapi-pivot__pad": "el relleno de la lista virtual, sin nada visible",
  "kapi-pivot__actions": "empuja las acciones de la app al final de `toolbar`",
  "kapi-pivot__group": "celda de un grupo del encabezado, dentro de `table`",
  "kapi-pivot__rowhead": "alinea el botón de abrir con el nombre de la fila, dentro de `table`",
  "kapi-pivot__sort": "el botón de ordenar dentro del encabezado de `table`; hereda su aspecto",
  "kapi-pivot__toggle": "el botón que abre una fila, o su hueco cuando no tiene hijas",
  "kapi-heatmap__cellwrap":
    "wrapper de `KapiTooltip` de cada celda (la grilla la ubica por orden); desde el lote 14 ese elemento lleva el `data-slot` del tooltip y `KapiTooltip` sigue sin reenviar `data-*`, así que no puede llevar el del heatmap. La marca visible es `cell`",
  "kapi-actcol__dots":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el botón ⋯ hereda de `.kapi-actcol__in button`, que es la regla que dibuja los controles de la columna de acciones). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `rowMenuButton` de `table` y se retoca por ahí. Mismo caso que `kapi-menubtn__chevron`",
  "kapi-menubtn__chevron":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (la flecha hereda tamaño y color del botón). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `chevron` y se retoca por ahí",
  "kapi-menubtn__menu":
    "el menú desplegable de `KapiMenuButton`: lo dibuja `MenuList`, que sólo reenvía `className`/`style`/`id`/ARIA y no `data-*` (lo comparten `KapiContextMenu` y el menú de cuenta), así que no podría llevar `data-slot`. Además lo posicionan `usePlacement` y sus modificadores `--top`/`--bottom`/`--left`/`--right`. La marca visible del componente es `root`",
  "kapi-facets__menu":
    "el desplegable de la barra: lo dibuja un `KapiPopover`, que sólo reenvía `className`/`style`/`id` y ARIA, no `data-*`, así que no podría llevar `data-slot`. Verificado probándolo: la parte quedaba declarada y el test de DOM la reportaba como no dibujada. Se alcanza con `.kapi-facets__menu`, que sigue siendo contrato de hecho",
  "kapi-upload__progress":
    'la dibuja un `KapiProgress`, que ya declara sus partes y pone su propio `data-slot` DESPUÉS de `{...rest}`, así que gana el suyo: un elemento lleva un solo `data-slot`. Mismo caso que `kapi-tablefilter__col`. Se alcanza con `[data-slot="progress"]` dentro de la lista',
  "kapi-checklist__search":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el buscador hereda del `KapiInput` que lo dibuja, y ese `KapiInput` ya lleva su propio `data-slot`). Se sigue emitiendo por si alguna app la apunta desde afuera",
  "kapi-facets__pending":
    'clase vestigial: no la estiliza NINGÚN CSS del paquete (el chip de la faceta pendiente se distingue por el `tone="primary"` de su `KapiTag`). Se sigue emitiendo por si alguna app la apunta desde afuera',
  "kapi-composer__input":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el textarea hereda de `.kapi-textarea`, que es lo que lo dibuja). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `input` de `commentComposer` y se retoca por ahí",
  "kapi-file__part":
    "envoltorio de cada dato de la línea de metadatos (lleva su separador adelante): no lo estiliza NINGÚN CSS del paquete y no hay nada propio que retocar. La línea entera es la parte `meta`",
  "kapi-file__sep":
    "el `·` que separa dos datos de la línea de metadatos: `aria-hidden`, sin ninguna regla CSS propia. Se retoca desde `meta`",
  "kapi-timeline__dot":
    "no existe suelta: el CSS sólo define sus modificadores de tono (`kapi-timeline__dot--danger`, `--family`…). La clase que de verdad dibuja el punto es la primitiva `.kapi-tl-dot` de `kapi.css`, y ésa es la que declara la parte `dot`. Mismo caso que `kapi-tabletools__chip`",
  "kapi-truncate__tip":
    'el envoltorio del tooltip: lo dibuja `KapiTooltip`, que sólo recibe `className`/`style`/`id` y no reenvía `data-*`. Desde el lote 14 ese elemento lleva el `data-slot` del propio tooltip (`tooltip`), así que no puede llevar también el de `truncate`: un elemento lleva uno solo. Se alcanza con `.kapi-truncate__tip` —que sigue siendo contrato de hecho (`.kapi .kapi-tip.kapi-truncate__tip`)— y con `[data-slot="tooltip"]` dentro del componente',
  "kapi-ctxitem__ext":
    "ícono de enlace externo (↗), dentro del ítem: se retoca desde `item`/`itemMain`. Mismo criterio que `kapi-rail__ext`",
  "kapi-ctxitem__sr":
    "texto sólo para lectores de pantalla (la etiqueta del ítem en modo mini, donde la reemplaza el ícono, y el aviso de pestaña nueva); retocarlo rompería el recorte que lo mantiene invisible",
  "kapi-panelgroup__clip":
    "igual que `kapi-collapse__clip`, del que copia el CSS exacto (`min-height: 0; overflow: hidden`): existe sólo para que la fila del grid pueda llegar a 0fr, y retocarlo rompería la animación",
  "kapi-ctxmenu__label":
    "clase vestigial: no la estiliza NINGÚN CSS del paquete (el texto del ítem hereda de `.kapi-ctxmenu__item`). Se sigue emitiendo por si alguna app la apunta desde afuera, pero la parte es `label` de `contextMenu` y se retoca por ahí. Mismo caso que `kapi-menubtn__chevron`",
  "kapi-ctxmenu__subwrap":
    'envoltorio estructural (`role="none"`) que agrupa al ítem con su submenú: no lo estiliza ningún CSS del paquete y el submenú lo posiciona `usePlacement`. El ítem es la parte `item`',
  "kapi-avatar__icon":
    "envoltorio que le da al ícono su tamaño relativo al avatar. `KapiAvatar` no declara partes: se retoca con `className`, y el ícono lo pone el consumidor",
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
  kapisel__group: "`<li>` de un grupo del menú: sin estilo propio (el estilo está en su etiqueta y su lista)",
  "kapi-appfooter__copyright":
    "texto de derechos de `KapiAppFooter`: hereda tamaño y color del pie, no tiene regla propia; es parte para que la app lo retoque"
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
      /*
       * «Sin declarar» NO incluye las clases ya justificadas: una clase en `NOT_A_SLOT` o en
       * `DEFERRED_ELEMENTS` tiene su motivo escrito y no es nada pendiente. Sin este filtro, un
       * bloque entero YA cubierto se podía volver a meter en la lista mientras le quedara UN
       * elemento justificado, y eso apaga la regla 1 para TODO el bloque sin que nada falle.
       * Medido al cerrar el catálogo (lote 14): `kapi-tip` y `kapi-inputgroup` se cazaban, y
       * `kapi-dp` no, porque su fila (`kapi-dp__row`) está en `NOT_A_SLOT`.
       */
      const live = [...drawn.keys()].filter(
        (c) =>
          blockOf(c) === block && !catalogClasses.has(c) && !(c in NOT_A_SLOT) && !(c in DEFERRED_ELEMENTS)
      );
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
  person: {
    root: "kapi-person",
    avatar: null,
    text: "kapi-person__text",
    name: "kapi-person__name",
    detail: "kapi-person__detail"
  },
  flowNode: {
    root: "kapi-flownode",
    head: "kapi-flownode__head",
    icon: "kapi-flownode__icon",
    title: "kapi-flownode__title",
    aside: "kapi-flownode__aside",
    subtitle: "kapi-flownode__sub"
  },
  prevNext: {
    root: "kapi-prevnext",
    link: "kapi-prevnext__link",
    caption: "kapi-prevnext__caption",
    title: "kapi-prevnext__title"
  },
  callout: {
    root: "kapi-callout",
    icon: "kapi-callout__ico",
    body: "kapi-callout__body",
    title: "kapi-callout__title",
    content: "kapi-callout__content"
  },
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
  edgetab: {
    root: "kapi-edgetab",
    icon: "kapi-edgetab__ico",
    label: "kapi-edgetab__label"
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
  actionList: {
    root: "kapi-actionlist",
    group: "kapi-actionlist__group",
    label: "kapi-actionlist__label",
    list: "kapi-actionlist__list",
    item: "kapi-actionlist__item",
    row: "kapi-actionlist__row",
    text: "kapi-actionlist__text",
    title: "kapi-actionlist__title",
    description: "kapi-actionlist__desc",
    tag: "kapi-actionlist__tag",
    affordance: "kapi-actionlist__go",
    empty: "kapi-actionlist__empty"
  },
  accessCard: {
    root: "kapi-accesscard",
    icon: "kapi-accesscard__icon",
    text: "kapi-accesscard__txt",
    title: "kapi-accesscard__title",
    description: "kapi-accesscard__desc",
    affordance: "kapi-accesscard__go"
  },
  productCard: {
    root: "kapi-productcard",
    media: "kapi-productcard__media",
    logo: "kapi-productcard__logo",
    symbol: "kapi-productcard__symbol",
    badges: "kapi-productcard__badges",
    body: "kapi-productcard__body",
    name: "kapi-productcard__name",
    meta: "kapi-productcard__meta",
    status: "kapi-productcard__status",
    description: "kapi-productcard__desc",
    actions: "kapi-productcard__actions"
  },
  bottomNav: {
    root: "kapi-bottomnav",
    list: "kapi-bottomnav__list",
    item: "kapi-bottomnav__item",
    link: "kapi-bottomnav__link",
    icon: "kapi-bottomnav__icon",
    label: "kapi-bottomnav__label"
  },
  accentPicker: {
    root: "kapi-accentpick",
    group: "kapi-accentpick__group",
    swatch: "kapi-accentpick__swatch",
    custom: "kapi-accentpick__custom",
    input: "kapi-accentpick__input"
  },
  turnstile: {
    root: "kapi-turnstile",
    widget: "kapi-turnstile__widget",
    status: "kapi-turnstile__status",
    message: "kapi-turnstile__message",
    retry: "kapi-turnstile__retry"
  },
  filterBar: {
    root: "kapi-filterbar",
    main: "kapi-filterbar__main",
    search: "kapi-filterbar__search",
    pinned: "kapi-filterbar__pinned",
    primary: "kapi-filterbar__primary",
    item: "kapi-filterbar__item",
    group: "kapi-filterbar__group",
    toggle: "kapi-filterbar__toggle",
    label: "kapi-filterbar__label",
    labelShort: "kapi-filterbar__label-short",
    count: "kapi-filterbar__count",
    clear: "kapi-filterbar__clear",
    actions: "kapi-filterbar__actions",
    tools: "kapi-filterbar__tools",
    lead: "kapi-filterbar__lead",
    overflow: "kapi-filterbar__overflow",
    overflowMenu: "kapi-filterbar__overflow-menu",
    more: "kapi-filterbar__more",
    grid: "kapi-filterbar__grid",
    gridEnd: "kapi-filterbar__gridend"
  },
  accountMenu: {
    root: "kapi-acct",
    backdrop: "kapi-acct__backdrop",
    head: "kapi-acct__head",
    avatar: "kapi-acct__av",
    who: "kapi-acct__who",
    name: "kapi-acct__name",
    email: "kapi-acct__mail",
    body: "kapi-acct__body",
    item: "kapi-acct__item",
    label: "kapi-acct__label",
    badge: "kapi-acct__badge",
    separator: "kapi-acct__sep",
    row: "kapi-acct__row",
    rowLabel: "kapi-acct__rowlabel",
    segmented: "kapi-acct__seg",
    itemHeader: "kapi-ctxmenu__header"
  },
  contextSlot: {
    root: "kapi-ctxslot",
    resize: "kapi-ctxslot__resize",
    inner: "kapi-ctxslot__inner",
    reopen: "kapi-ctxslot__reopen",
    bar: "kapi-ctxslot__bar",
    backdrop: "kapi-ctxslot__backdrop",
    panel: "kapi-ctxpanel",
    head: "kapi-ctxpanel__head",
    actions: "kapi-ctxpanel__actions",
    tools: "kapi-ctxpanel__tools",
    body: "kapi-ctxpanel__body",
    footer: "kapi-ctxpanel__footer"
  },
  panelItem: {
    root: "kapi-ctxitem",
    lead: "kapi-ctxitem__lead",
    icon: "kapi-ctxitem__icon",
    label: "kapi-ctxitem__label"
  },
  panelList: {
    root: "kapi-ctxlist",
    indicator: "kapi-ctxlist__indicator"
  },
  contextPanel: {
    root: "kapi-ctxpanel",
    head: "kapi-ctxpanel__head",
    actions: "kapi-ctxpanel__actions",
    resize: "kapi-ctxpanel__resize",
    list: "kapi-ctxlist",
    indicator: "kapi-ctxlist__indicator",
    item: "kapi-ctxitem",
    itemMain: "kapi-ctxitem__main",
    recent: "kapi-ctxrec",
    recentAvatar: "kapi-ctxrec__av",
    recentText: "kapi-ctxrec__txt",
    recentName: "kapi-ctxrec__name",
    recentDetail: "kapi-ctxrec__sub"
  },
  miniNavItem: {
    root: "kapi-ctxitem",
    icon: "kapi-ctxitem__miniicon",
    initial: "kapi-ctxitem__initial"
  },
  panelGroup: {
    root: "kapi-panelgroup",
    head: "kapi-panelgroup__head",
    label: "kapi-panelgroup__label",
    count: "kapi-panelgroup__count",
    chevron: "kapi-panelgroup__chevron",
    body: "kapi-panelgroup__body",
    list: "kapi-ctxlist",
    indicator: "kapi-ctxlist__indicator",
    item: "kapi-ctxitem",
    itemMain: "kapi-ctxitem__main"
  },
  contextMenu: {
    backdrop: "kapi-ctxmenu__backdrop",
    item: "kapi-ctxmenu__item",
    header: "kapi-ctxmenu__header",
    separator: "kapi-ctxmenu__sep",
    check: "kapi-ctxmenu__check",
    iconGap: "kapi-ctxmenu__icongap",
    text: "kapi-ctxmenu__text",
    label: null,
    description: "kapi-ctxmenu__desc",
    shortcut: "kapi-ctxmenu__kbd",
    chevron: "kapi-ctxmenu__chev"
  },
  divider: {
    text: "kapi-divider-labeled__text"
  },
  masonry: {
    root: "kapi-masonry",
    item: "kapi-masonry__item"
  },
  notificationBell: {
    root: "kapi-bell",
    badge: "kapi-bell__badge",
    panel: "kapi-bell__panel",
    head: "kapi-bell__head",
    title: "kapi-bell__title",
    link: "kapi-bell__link",
    state: "kapi-bell__state",
    list: "kapi-bell__list",
    item: "kapi-bell__item",
    icon: "kapi-bell__icon",
    body: "kapi-bell__body",
    itemTitle: "kapi-bell__itemtitle",
    description: "kapi-bell__desc",
    date: "kapi-bell__date",
    dot: "kapi-bell__dot",
    foot: "kapi-bell__foot",
    tabs: "kapi-bell__tabs",
    row: "kapi-bell__row",
    content: "kapi-bell__content",
    meta: "kapi-bell__meta",
    source: "kapi-bell__source",
    extra: "kapi-bell__extra",
    reason: "kapi-bell__reason",
    reasonLink: "kapi-bell__reasonlink",
    actions: "kapi-bell__actions"
  },
  cardList: {
    root: "kapi-cardlist",
    item: "kapi-cardlist__item",
    more: "kapi-cardlist__more",
    count: "kapi-cardlist__count"
  },
  notificationList: {
    root: "kapi-notiflist",
    selectAll: "kapi-notiflist__all",
    group: "kapi-notiflist__group",
    day: "kapi-notiflist__day",
    list: "kapi-notiflist__list",
    check: "kapi-notiflist__check",
    skeleton: "kapi-notiflist__skeleton",
    more: "kapi-notiflist__more",
    row: "kapi-bell__row",
    content: "kapi-bell__content",
    item: "kapi-bell__item",
    icon: "kapi-bell__icon",
    body: "kapi-bell__body",
    itemTitle: "kapi-bell__itemtitle",
    description: "kapi-bell__desc",
    meta: "kapi-bell__meta",
    source: "kapi-bell__source",
    date: "kapi-bell__date",
    dot: "kapi-bell__dot",
    extra: "kapi-bell__extra",
    reason: "kapi-bell__reason",
    reasonLink: "kapi-bell__reasonlink",
    actions: "kapi-bell__actions"
  },
  scrollArea: {
    root: "kapi-scroll-area",
    viewport: "kapi-scroll-area__viewport",
    edge: "kapi-scroll-area__edge"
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
    toolbarLabel: "kapi-tabletools__label",
    toolbarChevron: "kapi-tabletools__chevron",
    columnsMenu: "kapi-tabletools__menu",
    columnsBackdrop: "kapi-dropdown__backdrop",
    scrollArea: null,
    table: "kapi-table2",
    datasetNotice: "kapi-table__dataset",
    expandButton: "kapi-expandcol__btn",
    cell: "kapi-cell",
    cellValue: "kapi-cell__v",
    cellCopy: "kapi-cell__copy",
    cellSecondary: "kapi-cell-stack__sub",
    rowActions: "kapi-actcol__in",
    rowMenuButton: null,
    pagination: "kapi-tablefoot",
    cardSort: "kapi-cardsort",
    cardSortLabel: "kapi-cardsort__label",
    cardSortSelect: "kapi-cardsort__select",
    cardSortDirection: "kapi-cardsort__dir"
  },
  dataTable: {
    root: "kapi-table-shell",
    scrollArea: null,
    table: "kapi-table2",
    cell: "kapi-cell",
    cellValue: "kapi-cell__v",
    cellCopy: "kapi-cell__copy",
    cellSecondary: "kapi-cell-stack__sub",
    rowActions: "kapi-actcol__in",
    cardSort: "kapi-cardsort",
    cardSortLabel: "kapi-cardsort__label",
    cardSortSelect: "kapi-cardsort__select",
    cardSortDirection: "kapi-cardsort__dir"
  },
  pagination: {
    root: "kapi-tablefoot",
    left: "kapi-tablefoot__l",
    pageSize: "kapi-tablefoot__size",
    right: "kapi-tablefoot__r",
    button: "kapi-tablefoot__btn",
    page: "kapi-tablefoot__page",
    pages: "kapi-tablefoot__pages",
    gap: "kapi-tablefoot__gap"
  },
  eventCalendar: {
    root: "kapi-evcal",
    head: "kapi-evcal__head",
    nav: "kapi-evcal__nav",
    title: "kapi-evcal__title",
    grid: "kapi-evcal__grid",
    row: "kapi-evcal__row",
    weekday: "kapi-evcal__wd",
    day: "kapi-evcal__day",
    dayNumber: "kapi-evcal__daynum",
    event: "kapi-evcal__ev",
    eventDot: "kapi-evcal__dot",
    eventTitle: "kapi-evcal__ev-title",
    eventRange: "kapi-evcal__ev-range",
    eventDetail: "kapi-evcal__ev-detail",
    more: "kapi-evcal__more",
    empty: "kapi-evcal__empty",
    list: "kapi-evcal__list",
    listItem: "kapi-evcal__li",
    listDate: "kapi-evcal__li-date",
    year: "kapi-evcal__year",
    mini: "kapi-evcal__mini",
    miniTitle: "kapi-evcal__mini-title",
    miniGrid: "kapi-evcal__mini-grid",
    miniDay: "kapi-evcal__mini-day",
    popover: "kapi-evcal__pop",
    popoverTitle: "kapi-evcal__pop-title"
  },
  select: {
    root: null,
    icon: "kapisel__icon",
    label: "kapisel__chiplabel",
    values: "kapisel__values",
    single: "kapisel__single",
    more: "kapisel__more",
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
  accountButton: {
    root: "kapi-acctbtn",
    avatar: "kapi-acctbtn__avatar",
    name: "kapi-acctbtn__name",
    chevron: "kapi-acctbtn__chevron"
  },
  appBar: {
    root: "kapi-appbar",
    inner: "kapi-appbar__inner",
    leading: "kapi-appbar__leading",
    brand: "kapi-appbar__brand",
    title: "kapi-appbar__title",
    shortTitle: "kapi-appbar__short",
    nav: "kapi-appbar__nav",
    search: "kapi-appbar__search",
    end: "kapi-appbar__end",
    actions: "kapi-appbar__actions",
    account: "kapi-appbar__account"
  },
  appLauncher: {
    root: "kapi-launcher",
    panel: "kapi-launcher__panel",
    heading: "kapi-launcher__heading",
    grid: "kapi-launcher__grid",
    tile: "kapi-launcher__tile",
    icon: "kapi-launcher__icon",
    initial: "kapi-launcher__initial",
    label: "kapi-launcher__label",
    dot: "kapi-launcher__dot"
  },
  frame: {
    root: "kapi-frame",
    header: "kapi-frame__header",
    body: "kapi-frame__body",
    content: "kapi-frame__content",
    column: "kapi-frame__column",
    footer: "kapi-frame__footer"
  },
  shell: {
    root: "kapi",
    content: "kapi-content"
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
    end: "kapi-rail__end",
    footer: "kapi-rail__footer"
  },
  authLayout: {
    root: "kapi-auth",
    band: "kapi-auth__band",
    top: "kapi-auth__top",
    brand: "kapi-auth__brand",
    actions: "kapi-auth__actions",
    copy: "kapi-auth__copy",
    eyebrow: "kapi-auth__eyebrow",
    headline: "kapi-auth__headline",
    lead: "kapi-auth__lead",
    aside: "kapi-auth__aside",
    main: "kapi-auth__main",
    form: "kapi-auth__form",
    intro: "kapi-auth__intro",
    title: "kapi-auth__title",
    subtitle: "kapi-auth__subtitle",
    footer: "kapi-auth__footer"
  },
  appFooter: {
    root: "kapi-appfooter",
    copyright: "kapi-appfooter__copyright",
    links: "kapi-appfooter__links",
    version: "kapi-appfooter__version"
  },
  brandLoader: {
    root: "kapi-brandloader",
    logo: "kapi-brandloader__logo"
  },
  pageheader: {
    root: "kapi-pageheader",
    back: "kapi-pageheader__back",
    leading: "kapi-pageheader__leading",
    main: "kapi-pageheader__main",
    breadcrumb: "kapi-pageheader__breadcrumb",
    titleRow: "kapi-pageheader__titlerow",
    title: "kapi-pageheader__title",
    subtitle: "kapi-pageheader__subtitle",
    meta: "kapi-pageheader__meta",
    actions: "kapi-pageheader__actions",
    overflow: "kapi-pageheader__overflow",
    overflowMenu: "kapi-pageheader__overflow-menu"
  },
  alert: {
    root: "kapi-alert",
    icon: "kapi-alert__ico",
    body: "kapi-alert__body",
    title: "kapi-alert__title",
    message: "kapi-alert__msg",
    action: "kapi-alert__action",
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
    center: "kapi-barchart__center",
    axislabel: "kapi-barchart__axislabel",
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
  pieChart: {
    root: "kapi-piechart",
    head: "kapi-piechart__head",
    title: "kapi-piechart__title",
    empty: "kapi-piechart__empty",
    tablewrap: "kapi-piechart__tablewrap",
    table: "kapi-piechart__table",
    serie: "kapi-piechart__serie",
    swatch: "kapi-piechart__swatch",
    legend: "kapi-piechart__legend",
    legenditem: "kapi-piechart__legenditem",
    plot: "kapi-piechart__plot",
    svg: "kapi-piechart__svg",
    slice: "kapi-piechart__slice",
    center: "kapi-piechart__center",
    total: "kapi-piechart__total",
    totallabel: "kapi-piechart__totallabel"
  },
  seriesSwatch: {
    root: "kapi-seriesswatch",
    mark: "kapi-seriesswatch__mark",
    label: "kapi-seriesswatch__label"
  },
  sparkline: {
    root: "kapi-sparkline",
    svg: "kapi-sparkline__svg",
    area: "kapi-sparkline__area",
    line: "kapi-sparkline__line",
    last: "kapi-sparkline__last"
  },
  pivot: {
    root: "kapi-pivot",
    fields: "kapi-pivot__fields",
    field: "kapi-pivot__field",
    zones: "kapi-pivot__zones",
    zone: "kapi-pivot__zone",
    chip: null,
    panel: null,
    toolbar: "kapi-pivot__toolbar",
    scroll: "kapi-pivot__scroll",
    table: "kapi-pivot__table",
    empty: "kapi-pivot__empty"
  },
  conditionBuilder: {
    root: "kapi-conditions",
    row: "kapi-conditions__row",
    join: "kapi-conditions__join",
    column: "kapi-conditions__column",
    operator: "kapi-conditions__operator",
    value: "kapi-conditions__value",
    summary: "kapi-conditions__summary"
  },
  columnPicker: {
    root: "kapi-colpicker",
    list: "kapi-colpicker__list",
    chip: null,
    panel: null,
    empty: "kapi-colpicker__empty"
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
    value: "kapi-heatmap__value",
    rowvaluehead: "kapi-heatmap__rowvaluehead",
    rowvalue: "kapi-heatmap__rowvalue",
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
  rangebar: {
    root: "kapi-rangebar",
    segment: "kapi-rangebar__segment"
  },
  rangelegend: {
    root: "kapi-rangelegend",
    item: "kapi-rangelegend__item",
    swatch: "kapi-rangelegend__swatch"
  },
  rangeaxis: {
    root: "kapi-rangeaxis",
    tick: "kapi-rangeaxis__tick"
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
    input: "kapi-confirm__input",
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
  tree: {
    root: "kapi-tree",
    group: "kapi-tree__group",
    item: "kapi-tree__item",
    row: "kapi-tree__row",
    toggle: "kapi-tree__toggle",
    chevron: "kapi-tree__chevron",
    label: "kapi-tree__label",
    icon: "kapi-tree__icon",
    count: "kapi-tree__count",
    spinner: "kapi-tree__spinner",
    retry: "kapi-tree__retry",
    rename: "kapi-tree__rename",
    actions: "kapi-tree__dots",
    search: "kapi-tree__search",
    empty: "kapi-tree__empty",
    branch: "kapi-tree__branch",
    back: "kapi-tree__back",
    title: "kapi-tree__title"
  },
  accordion: {
    root: "kapi-accordion",
    item: "kapi-accordion__item",
    heading: "kapi-accordion__heading",
    trigger: "kapi-accordion__trigger",
    chevron: "kapi-accordion__chevron",
    region: "kapi-accordion__region",
    content: "kapi-accordion__content"
  },
  collapsiblePanel: {
    root: "kapi-cpanel",
    strip: "kapi-cpanel__strip",
    fold: "kapi-cpanel__fold",
    head: "kapi-cpanel__head",
    header: "kapi-cpanel__header",
    body: "kapi-cpanel__body"
  },
  filterPill: {
    count: "kapi-filterpill__count",
    check: "kapi-filterpill__check"
  },
  steps: {
    item: "kapi-steps__item",
    button: "kapi-steps__btn",
    head: "kapi-steps__head",
    marker: "kapi-steps__marker",
    body: "kapi-steps__body",
    label: "kapi-steps__label",
    description: "kapi-steps__desc"
  },
  nav: {
    root: "kapi-nav",
    list: "kapi-nav__list",
    item: "kapi-nav__item",
    link: "kapi-nav__link",
    indicator: "kapi-nav__indicator",
    search: "kapi-nav__search",
    group: "kapi-nav__group",
    groupHead: "kapi-nav__grouphead",
    groupLabel: "kapi-nav__grouplabel",
    groupCount: "kapi-nav__groupcount",
    groupChevron: "kapi-nav__groupchevron",
    empty: "kapi-nav__empty"
  },
  tabs: {
    root: "kapi-tabs",
    indicator: "kapi-tabs__indicator",
    count: "kapi-tabs__count"
  },
  wizard: {
    root: "kapi-wz",
    nav: "kapi-wz__nav",
    pane: "kapi-wz__pane",
    title: "kapi-wz__title",
    main: "kapi-wz__main",
    steps: "kapi-wz__steps",
    step: "kapi-wz__step",
    number: "kapi-wz__num",
    stepTitle: "kapi-wz__st",
    stepSubtitle: "kapi-wz__ss",
    rail: "kapi-wz__rail",
    verticalStep: "kapi-wz__vstep",
    verticalLabel: "kapi-wz__vlabel",
    dot: "kapi-step__dot",
    header: "kapi-wz__head",
    compact: "kapi-wz__compact",
    count: "kapi-wz__count",
    progress: "kapi-wz__progress"
  },
  tableFilter: {
    field: "kapi-tablefilter__field",
    count: "kapi-tablefilter__count"
  },
  autocomplete: {
    root: "kapi-ac",
    spinner: "kapi-ac__spinner",
    menu: "kapi-ac__menu",
    list: "kapi-ac__list",
    option: "kapi-ac__opt",
    mark: "kapi-ac__mark",
    status: "kapi-ac__status"
  },
  button: {
    spinner: "kapi-btn__spinner",
    content: "kapi-btn__content"
  },
  checkCard: {
    icon: "kapi-checkcard__icon",
    title: "kapi-checkcard__t",
    description: "kapi-checkcard__s"
  },
  checklist: {
    root: "kapi-checklist",
    label: "kapi-checklist__label",
    bulk: "kapi-checklist__bulk",
    list: "kapi-checklist__list",
    option: "kapi-checklist__option",
    box: "kapi-checklist__box",
    text: "kapi-checklist__text",
    name: "kapi-checklist__name",
    description: "kapi-checklist__desc",
    empty: "kapi-checklist__empty",
    more: "kapi-checklist__more"
  },
  facetedSearch: {
    root: "kapi-facets",
    icon: "kapi-facets__icon",
    date: "kapi-facets__date",
    input: "kapi-facets__input",
    clear: "kapi-facets__clear",
    option: "kapi-facets__opt",
    count: "kapi-facets__count",
    facet: "kapi-facets__facet",
    hint: "kapi-facets__hint",
    status: "kapi-facets__empty"
  },
  fileUpload: {
    root: "kapi-upload-wrap",
    dropzone: "kapi-upload",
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
    status: "kapi-upload__status",
    retry: "kapi-upload__retry"
  },
  check: {
    text: "kapi-check__txt",
    help: "kapi-check__help"
  },
  field: {
    required: "kapi-field__req"
  },
  input: {
    control: "kapi-inputbox__control",
    startIcon: "kapi-inputbox__icon",
    prefix: "kapi-inputbox__affix",
    suffix: "kapi-inputbox__affix",
    reveal: "kapi-inputbox__reveal",
    clear: "kapi-inputbox__clear",
    kbd: "kapi-inputbox__kbd",
    endIcon: "kapi-inputbox__icon"
  },
  numberStepper: {
    button: "kapi-stepper__btn",
    input: "kapi-stepper__input"
  },
  pinInput: {
    root: "kapi-pin",
    box: "kapi-pin__box"
  },
  passwordRequirements: {
    root: "kapi-pwreq",
    list: "kapi-pwreq__list",
    item: "kapi-pwreq__item",
    icon: "kapi-pwreq__icon",
    text: "kapi-pwreq__text"
  },
  rating: {
    star: "kapi-rating__star",
    base: "kapi-rating__base",
    fill: "kapi-rating__fill",
    hint: "kapi-rating__hint"
  },
  scale: {
    root: "kapi-scale",
    list: "kapi-scale__list",
    point: "kapi-scale__point",
    input: "kapi-scale__input",
    mark: "kapi-scale__mark",
    text: "kapi-scale__text",
    ends: "kapi-scale__ends",
    start: "kapi-scale__start",
    end: "kapi-scale__end"
  },
  settingsMatrix: {
    root: "kapi-setmatrix",
    table: "kapi-setmatrix__table",
    head: "kapi-setmatrix__head",
    corner: "kapi-setmatrix__corner",
    columnHeader: "kapi-setmatrix__colhead",
    columnLabel: "kapi-setmatrix__collabel",
    columnDescription: "kapi-setmatrix__coldesc",
    group: "kapi-setmatrix__group",
    groupHeader: "kapi-setmatrix__grouphead",
    groupTitle: "kapi-setmatrix__grouptitle",
    groupDescription: "kapi-setmatrix__groupdesc",
    groupToggle: "kapi-setmatrix__grouptoggle",
    row: "kapi-setmatrix__row",
    rowHeader: "kapi-setmatrix__rowhead",
    rowLabel: "kapi-setmatrix__rowlabel",
    rowDescription: "kapi-setmatrix__rowdesc",
    lock: "kapi-setmatrix__lock",
    cell: "kapi-setmatrix__cell",
    cellLabel: "kapi-setmatrix__celllabel",
    control: "kapi-setmatrix__control",
    saving: "kapi-setmatrix__saving",
    unavailable: "kapi-setmatrix__none"
  },
  blockEditor: {
    root: "kapi-blockeditor",
    list: "kapi-blockeditor__list",
    item: "kapi-blockeditor__item",
    header: "kapi-blockeditor__header",
    title: "kapi-blockeditor__title",
    icon: "kapi-blockeditor__icon",
    label: "kapi-blockeditor__label",
    summary: "kapi-blockeditor__summary",
    chevron: "kapi-blockeditor__chevron",
    actions: "kapi-blockeditor__actions",
    moves: "kapi-blockeditor__moves",
    error: "kapi-blockeditor__error",
    body: "kapi-blockeditor__body",
    removed: "kapi-blockeditor__removed",
    footer: "kapi-blockeditor__footer",
    limit: null
  },
  variableText: {
    root: "kapi-vartext",
    box: "kapi-vartext__box",
    field: "kapi-vartext__field",
    marks: "kapi-vartext__marks",
    chip: "kapi-vartext__chip",
    control: "kapi-vartext__control",
    bar: "kapi-vartext__bar",
    used: "kapi-vartext__used",
    unknown: "kapi-vartext__unknown",
    menu: "kapi-vartext__menu",
    search: "kapi-vartext__search",
    list: "kapi-vartext__list",
    groupLabel: "kapi-vartext__grouplabel",
    option: "kapi-vartext__option",
    optionLabel: "kapi-vartext__optlabel",
    optionName: "kapi-vartext__optname",
    optionExample: "kapi-vartext__optexample",
    optionRequired: "kapi-vartext__optreq",
    empty: "kapi-vartext__empty"
  },
  mailPreview: {
    root: "kapi-mailpreview",
    header: "kapi-mailpreview__header",
    subject: "kapi-mailpreview__subject",
    sender: "kapi-mailpreview__sender",
    bar: "kapi-mailpreview__bar",
    images: "kapi-mailpreview__images",
    stage: "kapi-mailpreview__stage",
    frame: "kapi-mailpreview__frame",
    text: "kapi-mailpreview__text",
    skeleton: "kapi-mailpreview__skeleton",
    note: "kapi-mailpreview__note"
  },
  versionHistory: {
    root: "kapi-versions",
    title: "kapi-versions__title",
    meta: null,
    note: "kapi-versions__note",
    actions: "kapi-versions__actions",
    more: "kapi-versions__more",
    skeleton: "kapi-versions__skeleton",
    content: "kapi-versions__content",
    text: "kapi-versions__text",
    sides: "kapi-versions__sides"
  },
  pushNotice: {
    root: "kapi-pushnotice",
    description: "kapi-pushnotice__desc",
    help: "kapi-pushnotice__help",
    error: "kapi-pushnotice__error"
  },
  matrix: {
    root: "kapi-matrix",
    table: "kapi-matrix__table",
    head: "kapi-matrix__head",
    corner: "kapi-matrix__corner",
    columnHeader: "kapi-matrix__colhead",
    columnDescription: "kapi-matrix__coldesc",
    body: "kapi-matrix__body",
    row: "kapi-matrix__row",
    rowHeader: "kapi-matrix__rowhead",
    rowLabel: "kapi-matrix__rowlabel",
    mark: "kapi-matrix__mark",
    cell: "kapi-matrix__cell",
    optionLabel: "kapi-matrix__optlabel"
  },
  repeater: {
    root: "kapi-repeater",
    body: "kapi-repeater__body",
    header: "kapi-repeater__header",
    headerCell: "kapi-repeater__header-cell",
    rows: "kapi-repeater__rows",
    row: "kapi-repeater__row",
    fields: "kapi-repeater__fields",
    cell: "kapi-repeater__cell",
    remove: "kapi-repeater__remove",
    footer: "kapi-repeater__footer",
    total: "kapi-repeater__total",
    totalLabel: "kapi-repeater__total-label",
    totalValue: "kapi-repeater__total-value",
    actions: "kapi-repeater__actions",
    add: "kapi-repeater__add"
  },
  rankList: {
    root: "kapi-ranklist",
    lists: "kapi-ranklist__lists",
    list: "kapi-ranklist__list",
    item: "kapi-ranklist__item",
    handle: "kapi-ranklist__handle",
    position: "kapi-ranklist__position",
    text: "kapi-ranklist__text",
    label: "kapi-ranklist__label",
    description: "kapi-ranklist__description",
    actions: "kapi-ranklist__actions",
    divider: "kapi-ranklist__divider",
    confirm: "kapi-ranklist__confirm"
  },
  constantSum: {
    root: "kapi-constantsum",
    rows: "kapi-constantsum__rows",
    row: "kapi-constantsum__row",
    label: "kapi-constantsum__label",
    control: "kapi-constantsum__control",
    footer: "kapi-constantsum__footer",
    icon: "kapi-constantsum__icon"
  },
  saveStatus: {
    root: "kapi-save-status",
    icon: "kapi-save-status__icon",
    text: "kapi-save-status__text",
    time: "kapi-save-status__time",
    retry: "kapi-save-status__retry"
  },
  choiceList: {
    root: "kapi-choicelist",
    options: "kapi-choicelist__options",
    option: "kapi-choicelist__option",
    media: "kapi-choicelist__media",
    other: "kapi-choicelist__other",
    hint: "kapi-choicelist__hint"
  },
  errorSummary: {
    root: "kapi-error-summary",
    title: "kapi-error-summary__title",
    count: "kapi-error-summary__count",
    list: "kapi-error-summary__list",
    item: "kapi-error-summary__item",
    link: "kapi-error-summary__link",
    label: "kapi-error-summary__label",
    message: "kapi-error-summary__msg"
  },
  searchChip: {
    icon: "kapi-searchchip__icon",
    input: "kapi-searchchip__input",
    clear: "kapi-searchchip__clear"
  },
  segmented: {
    root: "kapi-seg",
    indicator: "kapi-seg__indicator",
    button: "kapi-seg__btn",
    icon: "kapi-seg__ico",
    count: "kapi-seg__n"
  },
  rangeSlider: {
    head: "kapi-slider__head",
    label: "kapi-slider__label",
    value: "kapi-slider__value",
    track: "kapi-slider__range",
    input: "kapi-slider__input",
    marks: "kapi-slider__marks",
    mark: "kapi-slider__mark",
    ends: "kapi-slider__ends",
    end: "kapi-slider__end"
  },
  slider: {
    head: "kapi-slider__head",
    value: "kapi-slider__value",
    input: "kapi-slider__input",
    marks: "kapi-slider__marks",
    mark: "kapi-slider__mark",
    ends: "kapi-slider__ends",
    end: "kapi-slider__end"
  },
  switch: {
    track: "kapi-switch__track",
    text: "kapi-switch__txt",
    help: "kapi-switch__help"
  },
  tagInput: {
    box: "kapi-taginput__box",
    tags: "kapi-taginput__tags",
    item: "kapi-taginput__item",
    input: "kapi-taginput__input",
    error: "kapi-taginput__error"
  },
  annotation: {
    root: null,
    pop: "kapi-annotation__pop",
    title: "kapi-annotation__title",
    body: "kapi-annotation__body"
  },
  badge: {
    root: null,
    dot: "kapi-badge__dot",
    icon: "kapi-badge__icon"
  },
  comment: {
    root: "kapi-comment",
    row: "kapi-comment__row",
    avatar: "kapi-comment__avatar",
    main: "kapi-comment__main",
    head: "kapi-comment__head",
    author: "kapi-comment__author",
    date: "kapi-comment__date",
    meta: "kapi-comment__meta",
    body: "kapi-comment__body",
    actions: "kapi-comment__actions",
    replies: "kapi-comment__replies"
  },
  commentComposer: {
    root: "kapi-composer",
    input: null,
    foot: "kapi-composer__foot",
    hint: "kapi-composer__hint"
  },
  descriptionList: {
    root: null,
    item: "kapi-dl__item",
    label: "kapi-dl__label",
    value: "kapi-dl__value"
  },
  fileItem: {
    root: "kapi-file",
    icon: "kapi-file__icon",
    body: "kapi-file__body",
    name: "kapi-file__name",
    meta: "kapi-file__meta",
    status: "kapi-file__status",
    actions: "kapi-file__actions"
  },
  fileViewer: {
    root: "kapi-file-viewer",
    bar: "kapi-file-viewer__bar",
    name: "kapi-file-viewer__name",
    actions: "kapi-file-viewer__actions",
    body: "kapi-file-viewer__body",
    frame: "kapi-file-viewer__frame",
    image: "kapi-file-viewer__img",
    fallback: "kapi-file-viewer__fallback",
    fallbackIcon: "kapi-file-viewer__fallback-icon",
    fallbackName: "kapi-file-viewer__fallback-name",
    fallbackText: "kapi-file-viewer__fallback-text"
  },
  stat: {
    root: null,
    label: null,
    body: "kapi-statcard__body",
    value: "kapi-statcard__v",
    note: "kapi-statcard__n"
  },
  tag: {
    root: null,
    icon: "kapi-tag__icon",
    text: "kapi-tag__text",
    remove: "kapi-tag__remove"
  },
  timeline: {
    root: "kapi-timeline",
    item: "kapi-timeline__item",
    rail: "kapi-timeline__rail",
    dot: "kapi-tl-dot",
    body: "kapi-timeline__body",
    text: null,
    date: null
  },
  truncate: {
    root: "kapi-truncate",
    text: "kapi-truncate__text"
  },
  tooltip: {
    root: "kapi-tip",
    bubble: "kapi-tip__bubble"
  },
  inputGroup: {
    addon: "kapi-inputgroup__addon"
  },
  calendar: {
    root: "kapi-dp__cal",
    header: "kapi-dp__head",
    nav: "kapi-dp__nav",
    title: "kapi-dp__title",
    grid: "kapi-dp__grid",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day"
  },
  datePicker: {
    root: "kapi-dp",
    field: "kapi-dp__field",
    label: "kapi-dp__label",
    input: "kapi-dp__input",
    toggle: "kapi-dp__toggle",
    reason: "kapi-dp__reason",
    popover: "kapi-dp__pop",
    calendar: "kapi-dp__cal",
    header: "kapi-dp__head",
    nav: "kapi-dp__nav",
    title: "kapi-dp__title",
    grid: "kapi-dp__grid",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day",
    footer: "kapi-dp__foot",
    link: "kapi-dp__link",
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
    reason: "kapi-dp__reason",
    popover: "kapi-dp__pop",
    calendar: "kapi-dp__cal",
    header: "kapi-dp__head",
    nav: "kapi-dp__nav",
    title: "kapi-dp__title",
    grid: "kapi-dp__grid",
    weekday: "kapi-dp__wd",
    day: "kapi-dp__day",
    footer: "kapi-dp__foot",
    link: "kapi-dp__link",
    hint: "kapi-dp__hint",
    openEnded: "kapi-dp__open"
  }
};

describe("override por partes: contrato fijado", () => {
  it("KAPI_SLOTS coincide con la lista fijada", () => {
    expect(KAPI_SLOTS as unknown).toEqual(EXPECTED_SLOTS);
  });
});
