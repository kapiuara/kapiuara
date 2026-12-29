import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Every scroller of the library is the containing block of what it scrolls. An `overflow: auto` box
 * without `position` does not clip its absolutely positioned descendants: the `.kapi-sr-only` of an
 * external link in the last rows of a table escaped from it and gave the whole page a scroll with
 * nothing below. jsdom applies no CSS, so the source is what gets checked; the real layout is in
 * `visual/scrollContainers.spec.ts`.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Scrollers positioned by another class that the component always draws on the same element. */
const POSITIONED_BY: Record<string, string> = {
  ".kapi-menubtn__menu": ".kapi-ctxmenu",
  ".kapi-ctxmenu--sub": ".kapi-ctxmenu"
};

const rules = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((file) => file.endsWith(".css"))
  .flatMap((file) => parseRules(readFileSync(join(SRC, file), "utf8")));

const subjectOf = (selector: string) => selector.split(/[\s>+~]+/).at(-1) ?? "";
const classesOf = (selector: string) => subjectOf(selector).match(/\.[\w-]+/g) ?? [];
const isPositioned = (rule: (typeof rules)[number]) =>
  /^(relative|absolute|fixed|sticky)$/.test(rule.props.get("position")?.value ?? "");
const scrolls = (rule: (typeof rules)[number]) =>
  ["overflow", "overflow-x", "overflow-y"].some((prop) =>
    /\b(auto|scroll)\b/.test(rule.props.get(prop)?.value ?? "")
  );

/** Classes positioned on their own: no state, attribute or media condition. */
const positionedClasses = new Set(
  rules
    .filter((rule) => isPositioned(rule) && !rule.context && /^(\.kapi )?\.[\w-]+$/.test(rule.selector))
    .map((rule) => subjectOf(rule.selector))
);

it("every scroll container is the containing block of its absolute descendants", () => {
  const scrollers = rules.filter(scrolls);
  expect(scrollers.length).toBeGreaterThan(40);
  const loose = scrollers
    .filter((rule) => !isPositioned(rule))
    .filter((rule) => !classesOf(rule.selector).some((c) => positionedClasses.has(POSITIONED_BY[c] ?? c)))
    .map((rule) => rule.selector);
  expect([...new Set(loose)]).toEqual([]);
});
