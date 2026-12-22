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
