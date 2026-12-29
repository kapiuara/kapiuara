import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Reglas del CSS de la librería (ver "CSS" en CLAUDE.md). Además de `styles.css` (todo junto), el
 * build publica una hoja por cada CSS co-locado, y con la condición `kapi-css` cada módulo trae solo
 * la suya (`scripts/cssModules.mjs`). Para que las dos formas pinten igual:
 *
 * 1. Un CSS co-locado se basta solo: sin `@import` ni `url()` (se procesa como hoja suelta).
 * 2. Todo CSS co-locado lo importa algún módulo de src (si no, no viaja en ninguna de las dos formas).
 * 3. Quien dibuja una clase llega por sus imports a la hoja que la define. Con `styles.css` da igual
 *    porque está todo; por componente, una hoja que nadie en la cadena importa no llega a la app.
 *    Se mira la primera clase de cada selector (el ancla: `.kapi-inputgroup .kapi-btn` es del grupo).
 * 4. La base (`styles/*.css`) tiene techo: va siempre, así que un estilo nuevo de un componente va en
 *    su CSS co-locado, no ahí. Bajar el techo cuando la base se achica; subirlo es una decisión.
 */

/**
 * Módulos que nombran clases de una hoja sin dibujarlas en los componentes que los arrastran. El
 * análisis es por módulo, no por función: cada excepción dice por qué el nombre no pinta nada.
 */
const NOT_DRAWN: Record<string, readonly string[]> = {
  // El bloque del gráfico es un tipo literal; cada gráfico pasa el suyo por prop (`block`).
  "components/data/chartFrame.tsx": [
    "components/data/KapiBarChart.css",
    "components/data/KapiLineChart.css",
    "components/data/KapiScatterChart.css"
  ],
  // KapiMasonry importa solo `gapValue`/`gridColumns`; las clases son de KapiStack/Cluster/Grid.
  "components/layout/layoutPrimitives.ts": ["components/layout/layout-primitives.css"],
  // `kapi-tablewrap` lo arma KapiTable; filtros y búsqueda facetada usan el resto de la lógica.
  "components/data/tableLogic.ts": ["components/data/KapiTable.css"],
  // `kapi-colresize` es el tirador de resize de columna: el arrastre para scrollear no arranca sobre él.
  "hooks/dragScrollLogic.ts": ["components/data/KapiTable.css"],
  // `kapi-rail` es el selector con el que KapiAccountMenu busca si su disparador vive en un rail.
  "components/layout/accountMenuLogic.ts": ["components/layout/KapiRail.css"],
  // `kapi-ctxitem__label` es el selector con que la fila de reabrir lee la etiqueta del ítem activo
  // para nombrar la sección; el ítem lo dibuja `KapiPanelItem`, que trae su hoja. Lo mismo
  // `kapi-ctxitem__main`, del mismo selector: es de los ítems de `KapiContextPanel`/`KapiPanelGroup`,
  // que traen `ctxList.css`.
  "components/layout/KapiContextSlot.tsx": [
    "components/layout/KapiPanelParts.css",
    "components/navigation/ctxList.css"
  ],
  // `kapi-filterbar` y `kapi-filterbar__tools` son el selector con que KapiTable busca la barra de
  // filtros que tiene justo antes para acoplar sus herramientas; la barra la dibuja `KapiFilterBar`,
  // que trae su hoja.
  "components/data/KapiTable.tsx": ["components/inputs/KapiFilterBar.css"],
  // `modalClasses` arma `kapi-modal` y su tamaño, y sólo la llaman KapiModal y KapiSplitModal, que
  // importan la hoja. El resto llega al módulo por sus helpers de medida y de cierre (`toCssWidth`,
  // `maxTransitionMs`, `resolveDismiss`, `clamp`), que no dibujan nada.
  "components/overlays/dialogUtils.ts": ["components/overlays/KapiModal.css"]
};

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_DIR = join(SRC, "styles");
/**
 * Techo de la base en bytes (kapi.css + shell.css + touch.css). Medido 2026-11-05: 102.139.
 * Subido a 104.000 por RTL (T17): las propiedades lógicas (`inset-inline-start` en vez de `left`)
 * son más largas y el signo de dirección (`--kapi-inline-sign`) y `.kapi-flip-rtl` son de la base.
 * Medido después: 103.829.
 * Subido a 104.200 por `.kapi-subtitle` (api-estable-2 S5): primitiva tipográfica pública junto a
 * `.kapi-title`, que vivía solo en el CSS del demo y las apps perdían. Sin componente que la
 * importe, su lugar es la base. Medido después: 104.113.
 * Subido a 104.700 por la densidad (T7): el piso táctil de `data-density` (`.kapi[data-density]` en
 * touch.css) es una regla de la RAÍZ que mueve tokens y no de un componente, así que no tiene CSS
 * co-locado donde ir, y los altos que pasaron de px a `calc(var(--kapi-ctl-h*) - Npx)` son más
 * largos que el literal. Medido después: 104.658.
 * Subido a 104.900 por el ojo de `reveal` en `KapiInput`: la caja del input (`.kapi-inputbox__*`)
 * vive entera en la base porque la comparten varios controles, y partir UN botón de esa familia a
 * un CSS co-locado la dejaría en dos archivos con el orden de la cascada dependiendo de los
 * imports. Son 190 bytes y es sólo de selectores: el ojo COMPARTE las reglas del botón de limpiar
 * en vez de repetirlas. Medido después: 104.890.
 *
 * Subido a 105.400 por `data-open` y `--multiline` de `KapiTooltip`, por el MISMO motivo y no por
 * comodidad: la familia `.kapi-tip*` vive entera acá —`KapiRail` y `KapiAnnotation` le pisan la
 * burbuja— y está anidada dentro de `.kapi`, así que `.kapi-tip__bubble--multiline` EMPATA en
 * especificidad (0,2,0) con `.kapi-tip__bubble`. Llevado a un CSS co-locado, cuál gana lo decidiría
 * el orden de los imports, que es exactamente lo que este repo no permite: `nowrap` ganaría y la
 * prop no haría nada, en silencio. Medido después: 105.307.
 *
 * Subido a 105.900, y el alza es **comentario puro**: las reglas de dirección quedaron byte por byte
 * iguales a como estaban (medido: `kapi.css` sin comentarios da +0 contra el baseline). Lo que se
 * paga son 459 bytes que dicen por qué esas dos reglas NO llevan prefijo `.kapi`.
 *
 * Se paga porque el intento de scopearlas ya se hizo y salió mal: `:where([dir]) .kapi` más
 * `.kapi[dir]` parece la versión prolija, y con dos ancestros de `dir` distinto gana el bloque que
 * va segundo en vez del ancestro más cercano, así que una isla RTL dentro de un host LTR quedaba con
 * el signo invertido. Lo cazó la revisión como CRITICAL y después se midió en Chromium. Sin el
 * comentario, la próxima persona que vea dos reglas sin prefijo en la base las "arregla" igual.
 * Medido después: 105.859.
 *
 * Subido a 106.200 al agregar la regla de titulares (`--kapi-font-heading`). Es base de verdad, no
 * de un componente: vale para los titulares que escribe la app, igual que el
 * `button { font-family: inherit }` que tiene al lado. El comentario de esa regla se paga porque
 * explica sus tres trampas —el atributo que la condiciona, `:where()` en vez de `:is()`, y que no
 * va anidada—, cada una una regresión ya medida y exactamente lo que alguien "arreglaría" sin
 * saberlo. Medido después: 106.150.
 *
 * Subido a 107.400 al hacer que `.kapi-ctxpanel` scrollee su contenido con el encabezado pegajoso.
 * Va en la base porque acá vive el panel, y `cssOwnership` no admite dos dueños de la identidad de
 * una clase. Las reglas nuevas son seis propiedades; el resto del alza es comentario, y se paga
 * por lo mismo de siempre: el defecto era INVISIBLE en el pipeline y caro en producción. Un
 * contenido más alto que el panel quedaba inalcanzable —medido sobre un árbol de navegación real:
 * 10.328px en un panel de 748px, el 93% recortado, sin rueda ni teclado que llegara— porque el
 * slot que lo envuelve recorta a propósito y nadie en la cadena scrolleaba. Ninguna baseline lo
 * iba a ver: las capturas de ruta fotografían `main.kapi-content`, que es hermano del panel. Y el
 * comentario del encabezado se paga solo: deja escrito que `top: 0` se mide desde el borde interno
 * del padding del scroller, que es lo que hizo fallar dos intentos de "compensar" el layout.
 * Medido después: 107.345.
 *
 * Subido a 107.500 el 2026-11-29, y el motivo importa porque el techo existe para empujar los
 * estilos nuevos a su hoja co-locada. Esto no es un estilo nuevo: es que el padding de celda de
 * `.kapi-table2` pasó de un `13px` clavado a `var(--kapi-row-y)`, para que la densidad de raíz
 * llegue a las filas (densityRows.test.ts). Esa regla vive en la base por necesidad —la tabla la
 * comparten varios componentes— así que no hay hoja a la que mudarla. Son 13 bytes del token y
 * una línea de comentario; sin el comentario entraba, pero una regla que lee un token sin decir
 * por qué es exactamente lo que después nadie entiende. Medido después: 107.447.
 *
 * Subido a 107.700 el 2026-12-01: `.kapi-btn` apaga el subrayado (`text-decoration: none`) para el
 * botón dibujado como enlace (`render={<Link/>}`). Es la regla del botón, que vive en la base, y
 * mudarla a una hoja co-locada la separaría del resto de `.kapi-btn`. Medido después: 107.664.
 *
 * Bajado a 107.300 el 2026-12-01: las partes del botón cargando (`.kapi-btn__content`,
 * `.kapi-btn__spinner`) se mudaron a `KapiButton.css` junto con su animación; en la base quedó sólo
 * el ancla `position: relative` de `.kapi-btn.is-loading`/`.is-unloading`. El indicador de `KapiNav`
 * se sumó a la regla compartida del indicador deslizante. Medido después: 107.282.
 * `KapiBrandLoader` sumó su loop a las dos listas de excepción del gate de movimiento (un loop de
 * carga no se congela con movimiento reducido): eso sólo puede vivir en la base. Medido: 107.559.
 *
 * Bajado a 106.700 el 2026-12-02: el botón de reabrir el panel plegado en celular pasó a ser un
 * flotante abajo y su regla se mudó a `navigation.css` (la hoja co-locada de `KapiContextSlot`);
 * `shell.css` perdió también el `.kapi-content__reopen` del bus de anfitrionas, que se borró.
 * Medido después: 106.667.
 *
 * Bajado a 93.400 el 2026-12-02 por el orden de carga del CSS por componente (`cssOrder.test.ts`):
 * la base puede cargar DESPUÉS de las hojas co-locadas, así que la identidad de un componente se
 * mudó a la hoja de sus modificadores. Salieron la tarjeta (`.kapi-panelcard`), el separador
 * (`.kapi-divider`), el rail entero con su barra inferior de celular, la etiqueta del checkbox
 * (`.kapi-check`), el calendario compartido (`.kapi-dp*`, con su ancho táctil), la zona de carga
 * (`.kapi-upload*`) y el segmentado (`.kapi-seg*`, salvo la regla compartida del indicador).
 * Entraron las variantes de `KapiButton` sin clase vieja: `.kapi-btn` se queda en la base porque la
 * dibujan componentes que no importan `KapiButton.css`. Medido después: 93.303.
 *
 * Subido a 95.200 el 2026-12-02 (0.42.0) por la escala de tamaños xs · xl: los dos pasos nuevos de
 * `.kapi-btn`, `.kapi-input`, `.kapi-inputbox` y `.kapi-spinner` (más `lg`/`xl` del spinner) van en
 * la base porque su identidad vive ahí, y en una hoja co-locada empatarían en especificidad con la
 * regla base, que puede cargar después (`cssOrder.test.ts`) y les ganaría. Medido después: 95.174.
 *
 * Subido a 94.800 el 2026-12-04 (0.48.0) por los huecos de la auditoría de pautas de UX: el aspecto
 * de `.kapi-btn` deshabilitado y el de `.kapi-input`/`.kapi-inputbox` de sólo lectura (sus clases
 * las dibujan componentes que no importan `KapiButton.css` ni `inputsExtra.css`: `KapiTour`,
 * `KapiEventCalendar`, todo lo que usa `inputLogic`; en una hoja co-locada no las recibirían), el
 * `overflow-wrap` de la raíz `.kapi`, el hover de fila de `KapiTable` dentro de
 * `@media (hover: hover)` y `.kapi-tab` en el piso táctil de `touch.css`. Medido después: 94.746.
 *
 * Subido a 94.900 el 2026-12-06 (1.1.0) por `.kapi-filters:has(> .kapi-field)`: la fila de filtros
 * con campos etiquetados alinea por abajo. Va en la base porque `.kapi-filters` es una clase sin
 * componente (la escribe la app), así que no hay hoja co-locada que la traiga. Medido después: 94.886.
 *
 * Bajado a 94.400 el 2026-12-12 (2.15.0): en celular el panel plegado se reabre con una fila en el
 * flujo, así que `shell.css` dejó de sumar `--kapi-reopen-space` al final de `.kapi-content`.
 * Medido después: 94.343.
 *
 * Subido a 94.550 el 2026-12-17 (2.33.0) por el alto del chip de filtro. `.kapi-filterchip` era la
 * única familia de controles sin `height` ni `min-height`: su alto salía del contenido, así que un
 * chip con un `<input>` adentro no coincidía con uno que lleva un `<span>`, y uno vacío medía menos
 * que uno con valor. Ahora deriva de `--kapi-ctl-h`, como el resto. Va en la base porque
 * `.kapi-filterchip` es la caja compartida de tres componentes y no tiene hoja propia. El saldo son
 * 134 bytes del alto menos 57 de prosa falsa que se borró en `touch.css`, que afirmaba que las dos
 * clases de filtro tenían piso táctil cuando ninguna lo tenía. Medido después: 94.477.
 *
 * Subido a 94.870 el 2026-12-18 por el arrastre para scrollear: `.kapi-grabbing` y `.kapi-dragscroll`
 * (la manito) pasan de estar atadas a `.kapi-tablewrap` a ser primitivas de la base, porque
 * `useDragScroll` sirve a cualquier área que scrollea y no hay hoja co-locada que las traiga. Son
 * +314 bytes (una de las dos reglas ya existía, 250 de ellos son el comentario que explica las
 * dos clases). Medido después: 94.791.
 *
 * Bajado a 51.500 el 2026-12-22 por el reparto del CSS (css-reparto, S2): salieron de `kapi.css`, byte
 * por byte, las reglas cuyo dueño es UN componente o una familia que ya tenía hoja compartida, cada
 * bloque al tope de su hoja co-locada (antes de lo que ya había, que es el orden que tenía con la
 * base cargando primero). Se fueron la tarjeta de `KapiCheckCard`, las migas, las pestañas, la
 * tarjeta de `KapiStat`, el menú de columnas (`.kapi-menu`, a `overlays/dropdown.css`), el punto y
 * la línea del timeline, el FAB, los ítems del panel contextual (a `navigation/ctxList.css`), el
 * modal con su overlay y el de carga, el confirm, `.kapi-field` y `.kapi-help`, el cuadro del
 * checkbox y el switch (a `inputs/checkControl.css`, que ahora importa también `KapiCheckCard`), el
 * toast, la alerta, el shape sheet, el menú de cuenta, el tooltip, el tour, la tabla
 * (`.kapi-table2`, celdas, columnas fijas), el visor de foto, el wizard y el menú contextual.
 * Se QUEDAN a propósito: `.kapi-btn`, `.kapi-input` y `.kapi-inputbox` (las dibujan módulos que no
 * importan su hoja), `.kapi-ctxslot` y `.kapi-ctxpanel` (empatan con `shell.css`, que es base), el
 * marco `.kapi-modal__head/__title/__sub/__x/__body/__foot` (lo comparte el offcanvas, que no importa
 * `KapiModal.css`), `.kapi-filterchip`, `.kapi-sk`, el spinner, los keyframes, la regla compartida
 * del indicador y las primitivas sin componente. Medido después: 51.431.
 *
 * Subido a 52.200 el 2026-12-27: `touch.css` lleva a 16px la letra de todo lo que se escribe (iOS acerca
 * la página al tocar un campo con menos). Es de todos los campos a la vez, así que no tiene hoja propia.
 * Medido después: 52.143.
 *
 * Subido a 52.400 el 2026-12-28: `touch.css` lleva a 12px los tres tokens de letra más chicos en el celular.
 * Vale para todos los componentes a la vez. Medido después: 52.397.
 *
 * Subido a 52.500 el 2026-12-29: los scrollers de la base (`.kapi-content`, `.kapi-ctxpanel`, `.kapi-modal__body`
 * y `.kapi-ctxslot__inner`) llevan `position: relative` para recortar sus absolutos. Medido después: 52.497.
 */
const BASE_MAX_BYTES = 52_500;

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );
const rel = (p: string) => relative(SRC, p).split(sep).join("/");

const all = walk(SRC);
const modules = all.filter(
  (f) => /\.(ts|tsx)$/.test(f) && !/\.(test|types\.test)\.(ts|tsx)$/.test(f) && !f.endsWith(".d.ts")
);
const colocated = all.filter((f) => f.endsWith(".css") && !f.startsWith(BASE_DIR + sep));
/** Código sin comentarios: una clase nombrada en un JSDoc no se dibuja. */
const stripTsComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
const code = new Map(modules.map((f) => [f, stripTsComments(readFileSync(f, "utf8"))]));

const resolveImport = (from: string, spec: string): string | null => {
  const base = join(dirname(from), spec);
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")])
    if (existsSync(c) && (c.endsWith(".css") || code.has(c))) return c;
  return null;
};
const IMPORT = /(?:import|export)\s+(?:[^"';]*?\s+from\s+)?["'](\.{1,2}\/[^"']+)["']/g;
/** Imports de runtime (los `import type` no arrastran nada al bundle). */
const importsOf = (file: string): string[] =>
  [...code.get(file)!.matchAll(IMPORT)]
    .filter((m) => !/^(import|export)\s+type\s/.test(m[0]))
    .map((m) => resolveImport(file, m[1]!))
    .filter((p): p is string => p !== null);

/** Módulos de runtime que arrastra un módulo (él incluido), transitivo. */
const closureCache = new Map<string, Set<string>>();
const closureOf = (file: string): Set<string> => {
  const cached = closureCache.get(file);
  if (cached) return cached;
  const seen = new Set<string>([file]);
  closureCache.set(file, seen);
  for (const dep of importsOf(file)) {
    seen.add(dep);
    if (!dep.endsWith(".css")) for (const d of closureOf(dep)) seen.add(d);
  }
  return seen;
};

/** Componentes públicos: lo que el barrel reexporta (siguiendo los barrels de cada categoría). */
const publicComponents = (): string[] => {
  const found = new Set<string>();
  const visit = (file: string) => {
    for (const m of code.get(file)!.matchAll(/export\s+(?!type\s)[^;]*?from\s+["'](\.{1,2}\/[^"']+)["']/g)) {
      const target = resolveImport(file, m[1]!);
      if (!target || target.endsWith(".css")) continue;
      if (/[\\/]index\.tsx?$/.test(target)) visit(target);
      else found.add(target);
    }
  };
  visit(join(SRC, "index.ts"));
  return [...found].filter((f) => f.endsWith(".tsx"));
};

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Recorre un selector a nivel de afuera: lo que está entre paréntesis (`:is(...)`) no corta. */
const splitOutside = (text: string, isCut: (ch: string) => boolean): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (depth === 0 && isCut(ch)) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  return [...parts, current];
};

/**
 * Anclas de una hoja: por cada selector, las clases `kapi*` de su primer compuesto con clase (sin
 * la raíz `.kapi` ni lo que va entre paréntesis). `.kapi-inputgroup > :is(.kapi-btn)` es del grupo;
 * `.kapi-badge.kapi-navbadge` pide las dos.
 */
const anchorsOf = (css: string): string[][] => {
  const anchors = new Map<string, string[]>();
  for (const [, selectors] of stripComments(css).matchAll(/([^{}@;]+)\{/g)) {
    for (const selector of splitOutside(selectors!, (ch) => ch === ",")) {
      const compound = splitOutside(selector.trim(), (ch) => /[\s>+~]/.test(ch))
        .map((c) => c.replace(/\([^)]*\)/g, ""))
        .find((c) => /\.kapi[a-z0-9_-]+/.test(c));
      if (!compound) continue;
      const classes = [...compound.matchAll(/\.(kapi[a-z0-9_-]*)/g)]
        .map((m) => m[1]!)
        .filter((c) => c !== "kapi");
      if (classes.length) anchors.set(classes.join("."), classes);
    }
  }
  return [...anchors.values()];
};
/** Las palabras de cada módulo, partidas una sola vez: se consultan por cada componente que lo arrastra. */
const words = new Map([...code].map(([file, source]) => [file, new Set(source.match(/[a-z0-9_-]+/g))]));

describe("reglas del CSS co-locado", () => {
  it("se basta solo: sin @import ni url()", () => {
    const offenders = colocated.filter((f) => /@import|url\(/.test(stripComments(readFileSync(f, "utf8"))));
    expect(offenders.map(rel)).toEqual([]);
  });

  it("lo importa algún módulo de src", () => {
    const imported = new Set(modules.flatMap(importsOf));
    expect(colocated.filter((f) => !imported.has(f)).map(rel)).toEqual([]);
  });

  // Timeout propio: recorre el grafo de imports de CADA componente público y resuelve el ancla de
  // cada selector, así que crece con la librería. Con el default de 5s vivía al borde —medido
  // 5148 y 5561ms en la suite completa, donde compite por CPU, mientras aislado pasaba— y tipeaba
  // para cualquier lado según la carga. Los otros tests que barren la superficie entera
  // (`propsDocCoverage`, `optionalUndefined`, `readmeCoverage`) ya llevan 60s por lo mismo.
  it(
    "cada componente público llega a las hojas de las clases que dibuja (él y lo que arrastra)",
    { timeout: 60_000 },
    () => {
      const sheets = colocated.map((f) => ({ sheet: f, anchors: anchorsOf(readFileSync(f, "utf8")) }));
      const missing = new Map<string, string[]>();
      for (const entry of publicComponents()) {
        const closure = closureOf(entry);
        for (const { sheet, anchors } of sheets) {
          if (closure.has(sheet)) continue;
          for (const mod of closure) {
            const names = words.get(mod);
            if (!names || NOT_DRAWN[rel(mod)]?.includes(rel(sheet))) continue;
            const drawn = anchors.filter((a) => a.every((c) => names.has(c)));
            if (!drawn.length) continue;
            const key = `${rel(mod)} dibuja ${drawn.map((a) => a.join(".")).join(", ")} y no llega a ${rel(sheet)}`;
            missing.set(key, [...(missing.get(key) ?? []), rel(entry)]);
          }
        }
      }
      expect([...missing].map(([key, entries]) => `${key} (desde ${entries.join(", ")})`)).toEqual([]);
    }
  );
});

describe("base del CSS", () => {
  it("no pasa su techo (un estilo nuevo de componente va en su CSS co-locado)", () => {
    const bytes = ["kapi.css", "shell.css", "touch.css"]
      .map((f) => readFileSync(join(BASE_DIR, f)).length)
      .reduce((a, b) => a + b, 0);
    expect(bytes).toBeLessThanOrEqual(BASE_MAX_BYTES);
  });
});
