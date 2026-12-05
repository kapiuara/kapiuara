import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * The collapsed panel in `mini` mode carries `is-collapsed` AND `is-mini`. The base sets the
 * collapsed width (44px) and navigation.css sets the strip width; with per-component CSS the base
 * can load after navigation.css, so the strip rules must win by specificity, not by order. The
 * order gate (`cssOrder.test.ts`) cannot see this pair: the two subjects name different classes.
 * Found in the Portal: a 44px strip with 44px items shifted 8px, so every icon was cut.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rulesOf = (file: string) => parseRules(readFileSync(join(SRC, file), "utf8"));
const outer = (a: [number, number, number], b: [number, number, number]) =>
  a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];

const PAIRS: Array<[string, string, string]> = [
  // [subject in navigation.css, subject in the base, property]
  [".kapi-ctxslot.is-collapsed.is-mini", ".kapi-ctxslot.is-collapsed", "width"],
  [".kapi-ctxslot.is-collapsed.is-mini .kapi-ctxslot__inner", ".kapi-ctxslot__inner", "width"],
  [".kapi-ctxslot.is-collapsed.is-mini .kapi-ctxslot__reopen", ".kapi-ctxslot__reopen", "inset-inline-start"]
];

describe("tira mini del panel plegado", () => {
  const nav = rulesOf("components/navigation/navigation.css");
  const base = rulesOf("styles/kapi.css");
  const find = (rules: ReturnType<typeof parseRules>, tail: string, prop: string) =>
    rules.find((r) => r.selector.endsWith(tail) && r.props.has(prop));

  it.each(PAIRS)("%s le gana a %s en `%s` sin depender del orden", (mini, collapsed, prop) => {
    const strip = find(nav, mini, prop);
    expect(strip, `regla de la tira ${mini} { ${prop} }`).toBeDefined();
    const baseRule = find(base, collapsed, prop);
    expect(baseRule, `regla de la base ${collapsed} { ${prop} }`).toBeDefined();
    expect(outer(strip!.specificity, baseRule!.specificity)).toBe(true);
  });
});
