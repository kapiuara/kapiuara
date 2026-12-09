import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findOrderTies, parseRules, subjectOf, tieKey } from "../../scripts/cssOrder.mjs";

/*
 * Gate de orden de carga del CSS por componente (S20 de chrome-familia).
 *
 * Con la condición `kapi-css` cada componente trae su hoja y la app importa `@kapiuara/ui/base.css`
 * aparte. En qué orden quedan lo decide el bundler de la app, no la librería: Vite enlaza el CSS de
 * los chunks compartidos ANTES que el de la entrada, que es donde va `base.css`, así que la base
 * puede cargar ÚLTIMA. Pasó en el build de producción del Portal: `.kapi .kapi-panelcard { padding }`
 * de la base le ganó a `.kapi .kapi-panelcard--flush { padding: 0 }` de `KapiCard.css`, y la tarjeta
 * "flush" salía con padding. En dev no se ve (el servidor inyecta en orden de imports) y con
 * `styles.css` tampoco (todo en un archivo, la base primero).
 *
 * Regla: una regla co-locada no puede empatar en especificidad con una de la base que pega en el
 * mismo elemento y fija la misma propiedad con otro valor. El arreglo es que la identidad del
 * componente viva en la MISMA hoja que sus modificadores (el orden dentro del archivo decide, igual
 * en las dos formas de consumo) o, si la clase tiene que quedar en la base porque la dibujan
 * componentes que no importan la hoja, que el modificador también viva en la base.
 *
 * La lógica (parser, especificidad, sujeto) es pura y está probada con fragmentos en
 * `scripts/cssOrder.test.mjs`.
 */

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rel = (p: string) => relative(SRC, p).split(sep).join("/");
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

const BASE = ["styles/kapi.css", "styles/shell.css", "styles/touch.css"];
const base = BASE.map((file) => ({ file, css: readFileSync(join(SRC, file), "utf8") }));
const colocated = walk(join(SRC, "components"))
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ file: rel(f), css: readFileSync(f, "utf8") }));

/*
 * Segunda regla: dos MODIFICADORES del mismo bloque en hojas distintas. `findOrderTies` sólo compara
 * cuando las clases del sujeto de la base están todas en el sujeto co-locado, así que
 * `.kapi .kapi-modal.kapi-modal--origin` (base) contra `.kapi .kapi-modal.kapi-modal--grow`
 * (`KapiModal.css`) quedaba afuera: cada uno tiene un modificador que el otro no nombra. Pero los
 * modificadores BEM se combinan (`grow` es una prop, `--origin` lo pone la app en `className`), así
 * que pegan en el mismo elemento, empatan y gana la hoja que el bundler ponga después.
 *
 * El orden se modela igual que arriba: la base puede cargar antes o después de cualquier co-locado,
 * así que un empate entre las dos es un defecto. Pegan en el mismo elemento cuando cada lado tiene
 * un modificador del bloque que el otro no nombra y el resto de sus clases está en el otro (contando
 * el bloque del modificador). Modificadores de un mismo eje que se excluyen (`--sm`/`--lg`) van a
 * `NOT_THE_SAME_ELEMENT` con su motivo, como los ancestros excluyentes.
 */
type Sheet = { file: string; css: string };
type Tie = { file: string; selector: string; baseFile: string; baseSelector: string; props: string[] };
type Subject = ReturnType<typeof subjectOf>;

const blockOf = (cls: string) => cls.split("--")[0] ?? cls;
const ownModifiers = (a: Subject, b: Subject) =>
  [...a.classes].filter((cls) => cls.includes("--") && !b.classes.has(cls));
const covered = (a: Subject, b: Subject) =>
  [...a.classes].every(
    (cls) => b.withRoots.has(cls) || (cls.includes("--") && b.withRoots.has(blockOf(cls)))
  );
const sameSpec = (a: number[], b: number[]) => a.every((n, k) => n === b[k]);

const findModifierTies = (base: Sheet[], colocated: Sheet[]): Tie[] => {
  const withSubject = (sheets: Sheet[]) =>
    sheets.flatMap(({ file, css }) =>
      parseRules(css).map((rule) => ({ ...rule, file, subject: subjectOf(rule.selector) }))
    );
  const baseRules = withSubject(base);
  const ties: Tie[] = [];
  const seen = new Set<string>();
  for (const rule of withSubject(colocated)) {
    for (const b of baseRules) {
      if (b.subject.pseudoElement !== rule.subject.pseudoElement) continue;
      const mine = ownModifiers(rule.subject, b.subject);
      const theirs = ownModifiers(b.subject, rule.subject);
      if (!mine.some((m) => theirs.some((t) => blockOf(m) === blockOf(t)))) continue;
      if (!covered(rule.subject, b.subject) || !covered(b.subject, rule.subject)) continue;
      if (!sameSpec(rule.specificity, b.specificity)) continue;
      if (b.context && rule.context && b.context !== rule.context) continue;
      const props = [...rule.props]
        .filter(([name, decl]) => {
          const other = b.props.get(name);
          return other && other.important === decl.important && other.value !== decl.value;
        })
        .map(([name]) => name)
        .sort();
      if (!props.length) continue;
      const key = `${rule.file} | ${rule.selector} | ${b.selector}`;
      if (seen.has(key)) continue;
      seen.add(key);
      ties.push({
        file: rule.file,
        selector: rule.selector,
        baseFile: b.file,
        baseSelector: b.selector,
        props
      });
    }
  }
  return ties;
};

/**
 * Pares que el escaneo ve pero que nunca pegan en el mismo elemento: el escaneo no mira los
 * ancestros, y estos los tienen excluyentes. Cada uno con su motivo.
 */
const NOT_THE_SAME_ELEMENT: Record<string, string> = {
  "components/inputs/KapiInputGroup.css .kapi .kapi-inputgroup > .kapi-btn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "`.kapi-cbcol--presets` es la celda de cabecera de la columna de selección de KapiTable: adentro va el menú de condiciones, nunca un KapiInputGroup.",
  "components/inputs/KapiInputGroup.css .kapi .kapi-inputgroup > .kapi-btn--iconbtn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "Ídem: la cabecera de selección de KapiTable no aloja un KapiInputGroup.",
  "components/layout/KapiRail.css .kapi .kapi-rail__more > .kapi-btn ~ .kapi .kapi-cbcol--presets .kapi-btn":
    "El «Más» del rail vive en la barra de navegación, nunca dentro de la cabecera de una tabla.",
  "components/inputs/KapiButton.css .kapi .kapi-btn.kapi-btn--link ~ .kapi .kapi-cbcol--presets .kapi-btn":
    'La cabecera de selección de KapiTable dibuja sus botones de condición, nunca un `variant="link"`.',
  "components/chat/chat.css .kapi .kapi-chatcomposer__side .kapi-btn--icon ~ .kapi .kapi-btn--xs.kapi-btn--iconbtn":
    "`--icon` lo dibuja `KapiIconButton` y `--iconbtn` el `iconOnly` de `KapiButton`: ningún componente pone los dos en el mismo botón.",
  "components/chat/chat.css .kapi .kapi-chatcomposer__side .kapi-btn--icon ~ .kapi .kapi-btn--xl.kapi-btn--iconbtn":
    "Ídem: `--icon` (`KapiIconButton`) y `--iconbtn` (`KapiButton iconOnly`) no van juntos."
};

/**
 * Pares reales todavía abiertos en hojas que este cambio no podía tocar (otro escritor tenía el
 * archivo). NO son excepciones: el test de abajo exige que sigan existiendo, así que al arreglarlos
 * el gate pide sacarlos de acá.
 */
const PENDING: Record<string, string> = {
  "components/inputs/KapiButton.css .kapi .kapi-btn.kapi-btn--full ~ .kapi .kapi-btn--xs.kapi-btn--iconbtn":
    '`<KapiButton iconOnly fullWidth size="xs">`: con `styles.css` gana el 100% de `--full` y por componente puede ganar el ancho xs de la base. En md ya gana `--full` (0,3,0 contra 0,2,0). Lo cazó la regla de modificadores; `KapiButton.css` no era de este cambio.',
  "components/inputs/KapiButton.css .kapi .kapi-btn.kapi-btn--full ~ .kapi .kapi-btn--xl.kapi-btn--iconbtn":
    'Ídem con `size="xl"`.'
};

const found = [...findOrderTies(base, colocated), ...findModifierTies(base, colocated)];

describe("dos modificadores del mismo bloque en hojas distintas", () => {
  const modal = (css: string) => [{ file: "styles/kapi.css", css: `.kapi { ${css} }` }];
  const grow = [{ file: "x/M.css", css: ".kapi .kapi-modal.kapi-modal--grow { animation: grow 1s; }" }];

  it("empatan si se combinan en el mismo elemento y fijan la misma propiedad", () => {
    const ties = findModifierTies(modal(".kapi-modal.kapi-modal--origin { animation: pop 1s; }"), grow);
    expect(ties.map((t) => [t.selector, t.baseSelector, t.props])).toEqual([
      [".kapi .kapi-modal.kapi-modal--grow", ".kapi .kapi-modal.kapi-modal--origin", ["animation"]]
    ]);
  });

  it("no empatan con otra especificidad, otra propiedad, el mismo valor u otro bloque", () => {
    const none = [
      ".kapi-modal--origin { animation: pop 1s; }",
      ".kapi-modal.kapi-modal--origin { opacity: 0; }",
      ".kapi-modal.kapi-modal--origin { animation: grow 1s; }",
      ".kapi-card.kapi-card--origin { animation: pop 1s; }",
      "@media print { .kapi-modal.kapi-modal--origin { animation: pop 1s; } }"
    ];
    const printGrow = [
      { file: "x/M.css", css: "@media screen { .kapi .kapi-modal.kapi-modal--grow { animation: grow 1s; } }" }
    ];
    expect(none.slice(0, 4).flatMap((css) => findModifierTies(modal(css), grow))).toEqual([]);
    expect(findModifierTies(modal(none[4] ?? ""), printGrow)).toEqual([]);
  });

  it("lo que ya mira findOrderTies (base contenida en el co-locado) no se cuenta dos veces", () => {
    const sheets = [{ file: "x/M.css", css: ".x .kapi-modal.kapi-modal--grow { animation: grow 1s; }" }];
    const base = modal(".kapi-modal.kapi-modal--grow { animation: pop 1s; }");
    expect(findOrderTies(base, sheets)).toHaveLength(1);
    expect(findModifierTies(base, sheets)).toEqual([]);
  });
});

describe("orden de carga del CSS por componente", () => {
  it("el escaneo lee las hojas (si esto da 0, se rompió el parser y el gate pasa en falso)", () => {
    expect(colocated.length).toBeGreaterThan(50);
    expect(base.every(({ css }) => css.length > 1000)).toBe(true);
  });

  it("ninguna regla co-locada empata con la base en el mismo elemento y la misma propiedad", () => {
    const offenders = found
      .filter((tie) => !(tieKey(tie) in NOT_THE_SAME_ELEMENT) && !(tieKey(tie) in PENDING))
      .map((tie) => `${tieKey(tie)} [${tie.props.join(", ")}] (${tie.baseFile})`);
    expect(offenders).toEqual([]);
  });

  it("las excepciones y los pendientes siguen existiendo (si no, sacalos de la lista)", () => {
    const keys = new Set(found.map(tieKey));
    const stale = [...Object.keys(NOT_THE_SAME_ELEMENT), ...Object.keys(PENDING)].filter((k) => !keys.has(k));
    expect(stale).toEqual([]);
  });
});
