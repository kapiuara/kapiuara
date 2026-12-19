import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * A horizontal `KapiSteps` centers the marker and its text in the column, and the line joins the
 * centers: each head draws half of it on each side, so nothing sticks out of its own column when the
 * steps wrap. jsdom does not apply CSS: the source is checked, and the demo route covers the pixels.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = parseRules(readFileSync(join(SRC, "components/navigation/KapiSteps.css"), "utf8"));
const value = (end: string, prop: string) =>
  rules
    .filter((r) => r.selector.endsWith(end) && r.props.has(prop))
    .at(-1)
    ?.props.get(prop)?.value;

describe("KapiSteps horizontal", () => {
  it("centers the text under the marker, with and without a button", () => {
    expect(value(".kapi-steps--horizontal .kapi-steps__body", "align-items")).toBe("center");
    expect(value(".kapi-steps--horizontal .kapi-steps__body", "text-align")).toBe("center");
  });

  it("both halves of the line take the same room, so the marker stays in the middle", () => {
    const halves = rules.filter(
      (r) => r.selector.includes("--horizontal") && r.props.get("flex")?.value === "1 1 0"
    );
    const selectors = halves.map((r) => r.selector).join(",");
    expect(selectors).toContain(".kapi-steps__head::before");
    expect(selectors).toContain(".kapi-steps__head::after");
  });

  it("the half that arrives is painted by the previous step", () => {
    expect(
      value(
        ".kapi-steps--horizontal .kapi-steps__item.is-complete + .kapi-steps__item .kapi-steps__head::before",
        "background"
      )
    ).toBe("var(--kapi-primary)");
  });
});
