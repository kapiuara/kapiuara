import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY } from "../hooks/useMediaQuery";

// El piso táctil bajo densidad. jsdom no aplica CSS, así que esto no mide píxeles: modela la
// cascada de las hojas que deciden `--kapi-ctl-h*` (tokens.css, y el bloque del piso de
// touch.css) con su especificidad y orden reales, leídas del disco, y comprueba que en ninguna
// densidad un control queda por debajo de `--kapi-tap` con puntero grueso O en un celular angosto
// (con puntero fino: escritorio angostado, algunos webviews). La medición real, en Chromium con
// `pointer: coarse`, está en el CHANGELOG.
const here = dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(join(here, "../../../tokens/tokens.css"), "utf8");
const touchCss = readFileSync(join(here, "touch.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const SCALE = [
  "--kapi-ctl-h-xs",
  "--kapi-ctl-h-sm",
  "--kapi-ctl-h",
  "--kapi-ctl-h-lg",
  "--kapi-ctl-h-xl"
] as const;
type Density = "default" | "compact" | "comfortable";
const DENSITIES: Density[] = ["default", "compact", "comfortable"];

type Rule = { spec: number; order: number; when: (d: Density) => boolean; decls: Record<string, string> };

const declsOf = (body: string) =>
  Object.fromEntries(
    [...body.matchAll(/(--kapi-[a-z0-9-]+):\s*([^;]+);/g)].map(([, n, v]) => [n!, v!.trim()])
  );

/** Reglas de tokens.css que fijan la escala: la base `.kapi` y los bloques de densidad (`:where`). */
const tokenRules = (): Rule[] => {
  const rules: Rule[] = [];
  const base = /^\.kapi \{([\s\S]*?)^\}/m.exec(tokensCss)![1]!;
  rules.push({ spec: 1, order: 0, when: () => true, decls: declsOf(base) });
  for (const m of tokensCss.matchAll(/^\.kapi:where\(\[data-density="([a-z]+)"\]\) \{([^}]*)\}/gm)) {
    rules.push({ spec: 1, order: 1, when: (d) => d === m[1], decls: declsOf(m[2]!) });
  }
  return rules;
};

/** El bloque `@media` del piso: el que sube la escala de controles a `--kapi-tap`. */
const floorMedia = /^@media ([^{]+) \{/m.exec(touchCss)!;
/** Las condiciones de la lista del `@media` (separadas por coma: basta una). */
const floorConditions = floorMedia[1]!.split(",").map((c) => c.trim());

type Env = { pointer: "coarse" | "fine"; width: number };
/** Evalúa la lista del `@media` del piso en un entorno. Sólo entiende las dos formas que usa. */
const floorApplies = (env: Env) =>
  floorConditions.some((c) => {
    if (c === "(pointer: coarse)") return env.pointer === "coarse";
    const max = /^\(max-width: (\d+)px\)$/.exec(c);
    if (max) return env.width <= Number(max[1]);
    throw new Error(`condición del piso que el modelo no entiende: ${c}`);
  });

/** Reglas del bloque del piso de touch.css que tocan la escala. */
const touchRules = (): Rule[] => {
  const media = touchCss.slice(floorMedia.index);
  const rules: Rule[] = [];
  let order = 2;
  for (const m of media.matchAll(/^ {2}(\.kapi(?:\[data-density(?:="([a-z]+)")?\])?) \{([^}]*)\}/gm)) {
    const decls = declsOf(m[3]!);
    if (!SCALE.some((t) => t in decls)) continue;
    const selector = m[1]!;
    const named = m[2];
    const spec = selector.includes("[") ? 2 : 1;
    const when = (d: Density) => (selector === ".kapi" ? true : named ? d === named : d !== "default");
    rules.push({ spec, order: order++, when, decls });
  }
  return rules;
};

const resolve = (rules: Rule[], density: Density, token: string): number => {
  const winners = rules
    .filter((r) => r.when(density) && token in r.decls)
    .sort((a, b) => a.spec - b.spec || a.order - b.order);
  const raw = winners.at(-1)!.decls[token]!;
  if (raw === "var(--kapi-tap)") return 44;
  return Number(/^(\d+)px$/.exec(raw)![1]);
};

const TAP = Number(/--kapi-tap:\s*(\d+)px/.exec(tokensCss)![1]);

describe("el piso táctil de la densidad", () => {
  it("el modelo coincide con tokens.css (si esto falla, el test de abajo mide otra cosa)", () => {
    expect(TAP).toBe(44);
    expect(resolve(tokenRules(), "default", "--kapi-ctl-h")).toBe(40);
    expect(resolve(tokenRules(), "compact", "--kapi-ctl-h")).toBe(32);
    expect(resolve(tokenRules(), "comfortable", "--kapi-ctl-h-lg")).toBe(52);
  });

  it.each(DENSITIES)("con puntero grueso, en `%s` ningún tamaño de control baja de --kapi-tap", (density) => {
    const rules = [...tokenRules(), ...touchRules()];
    for (const token of SCALE)
      expect(resolve(rules, density, token), `${density} ${token}`).toBeGreaterThanOrEqual(TAP);
  });

  it("sin el piso, `compact` SÍ bajaría de --kapi-tap (el test de arriba no pasa en falso)", () => {
    // `xl` compacto (48px) ya pasa el piso solo: no necesita regla táctil.
    for (const token of SCALE.filter((t) => t !== "--kapi-ctl-h-xl"))
      expect(resolve(tokenRules(), "compact", token)).toBeLessThan(TAP);
    expect(resolve(tokenRules(), "compact", "--kapi-ctl-h-xl")).toBeGreaterThanOrEqual(TAP);
  });

  it("con puntero fino el piso no se aplica: compact sigue siendo compacto", () => {
    expect(resolve(tokenRules(), "compact", "--kapi-ctl-h")).toBeLessThan(
      resolve(tokenRules(), "default", "--kapi-ctl-h")
    );
  });
});

describe("cuándo se aplica el piso táctil", () => {
  const rulesFor = (env: Env) => [...tokenRules(), ...(floorApplies(env) ? touchRules() : [])];

  it("el corte angosto es el breakpoint móvil de la librería (SHELL_MOBILE_QUERY)", () => {
    expect(floorConditions).toContain(SHELL_MOBILE_QUERY);
    expect(floorConditions).toContain("(pointer: coarse)");
  });

  it.each([
    ["celular táctil", { pointer: "coarse", width: 390 }],
    ["tablet táctil ancha", { pointer: "coarse", width: 1024 }],
    ["celular angosto con puntero fino (webview, escritorio angostado)", { pointer: "fine", width: 390 }],
    ["justo en el corte", { pointer: "fine", width: 768 }]
  ] as const)("%s: ningún tamaño de control baja de --kapi-tap en ninguna densidad", (_caso, env) => {
    for (const density of DENSITIES)
      for (const token of SCALE)
        expect(resolve(rulesFor(env), density, token), `${density} ${token}`).toBeGreaterThanOrEqual(TAP);
  });

  it("escritorio ancho con puntero fino: la densidad manda (compact sigue compacto, sm sigue chico)", () => {
    const env: Env = { pointer: "fine", width: 1280 };
    expect(floorApplies(env)).toBe(false);
    expect(resolve(rulesFor(env), "compact", "--kapi-ctl-h")).toBe(32);
    expect(resolve(rulesFor(env), "default", "--kapi-ctl-h-sm")).toBeLessThan(TAP);
    expect(floorApplies({ pointer: "fine", width: 769 })).toBe(false);
  });

  it("el ojo de revelar contraseña tiene área táctil invisible (no crece: es parte del alto del input)", () => {
    const area = /:where\(([^)]*)\)::before/.exec(touchCss.slice(floorMedia.index))![1]!;
    expect(area.split(",").map((s) => s.trim())).toContain(".kapi-inputbox__reveal");
    const relative = /\.kapi\s*:is\(([^)]*)\)\s*\{\s*position: relative/.exec(touchCss)![1]!;
    expect(relative.split(",").map((s) => s.trim())).toContain(".kapi-inputbox__reveal");
  });
});
