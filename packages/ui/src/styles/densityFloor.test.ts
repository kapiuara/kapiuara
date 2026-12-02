import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// El piso táctil bajo densidad. jsdom no aplica CSS, así que esto no mide píxeles: modela la
// cascada de las TRES hojas que deciden `--kapi-ctl-h*` (tokens.css, y el bloque coarse de
// touch.css) con su especificidad y orden reales, leídas del disco, y comprueba que en ninguna
// densidad un control queda por debajo de `--kapi-tap` con puntero grueso. La medición real, en
// Chromium con `pointer: coarse`, está en el CHANGELOG.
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

/** Reglas del bloque `@media (pointer: coarse)` de touch.css que tocan la escala. */
const touchRules = (): Rule[] => {
  const media = touchCss.slice(touchCss.indexOf("@media (pointer: coarse)"));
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
