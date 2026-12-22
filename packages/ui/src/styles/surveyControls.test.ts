import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/* jsdom does not apply CSS, so the source is checked. */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path: string) => parseRules(readFileSync(join(SRC, path), "utf8"));

it("error summary links use the danger color, not the on-solid foreground", () => {
  const link = read("components/feedback/KapiErrorSummary.css").find(
    (r) => r.selector === ".kapi-error-summary__link"
  );
  // `--kapi-danger-fg` is white in light: unreadable on the soft danger background.
  expect(link?.props.get("color")?.value).toBe("var(--kapi-danger)");
});

it("the compact scale row has no floor, so eleven boxes never overflow a narrow card", () => {
  const rules = read("components/inputs/KapiScale.css");
  const list = rules.find((r) => r.selector === ".kapi .kapi-scale--compact .kapi-scale__list");
  expect(list?.props.get("grid-auto-columns")?.value).toBe("minmax(0, var(--kapi-ctl-h))");
  const root = rules.find((r) => r.selector === ".kapi .kapi-scale--compact");
  expect(root?.props.get("max-inline-size")?.value).toBe("100%");
  // Size containment would make the content not count for the width and collapse the root.
  expect(root?.props.get("container-type")?.value).toBe("normal");
});

it("survey controls never paint text with an on-solid foreground over a soft or card background", () => {
  // `--kapi-<state>-fg` is the text ON a solid fill (white in light). Three survey sheets used it on a
  // soft background and the text was unreadable; jsdom cannot see contrast, so the source is checked.
  const sheets = [
    "components/feedback/KapiErrorSummary.css",
    "components/feedback/KapiSaveStatus.css",
    "components/inputs/KapiConstantSum.css",
    "components/inputs/KapiMatrix.css",
    "components/inputs/KapiRankList.css"
  ];
  const offenders = sheets.flatMap((sheet) =>
    read(sheet)
      .filter((r) =>
        /var\(--kapi-(primary|danger|success|warning|info)-fg\)/.test(r.props.get("color")?.value ?? "")
      )
      .map((r) => `${sheet}: ${r.selector}`)
  );
  expect(offenders).toEqual([]);
});

it('a matrix with narrowLayout="inline" lays the options of a row on one line only when narrow', () => {
  const rules = read("components/inputs/KapiMatrix.css");
  const row = rules.find((r) => r.selector.endsWith(".kapi-matrix--narrow-inline .kapi-matrix__row"));
  // Inside the container query: at full width the matrix stays a table.
  expect(row?.context).toContain("max-width: 599px");
  expect(row?.props.get("display")?.value).toBe("flex");
  expect(row?.props.get("flex-wrap")?.value).toBe("wrap");
  const cell = rules.find((r) => r.selector.endsWith(".kapi-matrix--narrow-inline .kapi-matrix__cell"));
  // Each option keeps a touch target wide; past that the row wraps instead of overflowing.
  expect(cell?.props.get("min-width")?.value).toBe("var(--kapi-tap)");
});

it('a compact scale with stack="wrap" wraps into rows of touch-sized boxes only when narrow', () => {
  const rules = read("components/inputs/KapiScale.css");
  // Like `--stack`: a container with a definite width, or the query could not read it.
  const root = rules.find((r) => r.selector === ".kapi .kapi-scale--compact.kapi-scale--wrap");
  expect(root?.props.get("container-type")?.value).toBe("inline-size");
  expect(root?.props.get("inline-size")?.value).toBe("100%");
  const list = rules.find((r) => r.selector.endsWith(".kapi-scale--wrap > .kapi-scale__list"));
  // Inside the container query: a scale that fits stays one row.
  expect(list?.context).toContain("max-width: 479px");
  expect(list?.props.get("grid-auto-flow")?.value).toBe("row");
  // The root cannot query itself: the list takes the container width and the root's column follows.
  expect(list?.props.get("inline-size")?.value).toBe("100cqi");
  expect(list?.props.get("grid-template-columns")?.value).toBe(
    "repeat(auto-fill, minmax(var(--kapi-tap), 1fr))"
  );
  const mark = rules.find((r) => r.selector.endsWith(".kapi-scale--wrap .kapi-scale__mark"));
  expect(mark?.context).toContain("max-width: 479px");
  expect(mark?.props.get("min-height")?.value).toBe("var(--kapi-tap)");
});

it('a compact scale with stack="narrow" stacks bars as wide as the scale, not as its longest end label', () => {
  const rules = read("components/inputs/KapiScale.css");
  const list = rules.find((r) => r.selector.endsWith(".kapi-scale--stack > .kapi-scale__list"));
  expect(list?.context).toContain("max-width: 479px");
  expect(list?.props.get("grid-auto-flow")?.value).toBe("row");
  // The root's column is sized by content: the list takes the container width and the column follows.
  expect(list?.props.get("inline-size")?.value).toBe("100cqi");
  // An element cannot query itself: a rule on the root inside its own container query never applies.
  const selfQueries = rules.filter(
    (r) => r.context.includes("@container kapi-scale") && /^\.kapi \.kapi-scale[a-z.-]*$/.test(r.selector)
  );
  expect(selfQueries.map((r) => r.selector)).toEqual([]);
});
