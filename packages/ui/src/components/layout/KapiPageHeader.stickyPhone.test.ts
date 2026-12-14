import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";

/*
 * 2.29.0: the module title with «back» stuck at the top on a phone was two rows (title, then the
 * actions): about 100px of a 844px screen gone. Collapsed (stuck) and narrow, the actions go up to
 * the title row, in their icons, and the title cuts with «…». Expanded, the actions keep their row.
 * jsdom does not apply CSS: the source is checked.
 */
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiPageHeader.css"), "utf8");
const narrow = parseRules(css).filter((r) =>
  r.context.includes("@container kapi-pageheader (max-width: 559px)")
);
const flat = (sel: string) => sel.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
const find = (end: string) => narrow.find((r) => flat(r.selector).endsWith(end));

it("stuck on a phone: the actions share the title row", () => {
  const guard =
    ".kapi-pageheader--collapsed.kapi-pageheader--cq:not(:has(> .kapi-pageheader__actions > :not(.kapi-btn, .kapi-menubtn)))";
  const actions = find(`${guard} > .kapi-pageheader__actions`);
  expect(actions?.props.get("flex-basis")?.value).toBe("auto");
  const main = find(`${guard} > .kapi-pageheader__main`);
  expect(main?.props.get("flex-basis")?.value).toBe("0");
  expect(main?.props.get("min-width")?.value).toBe("0");
});

it("only when every action is a button: another control (a checkbox with text) cannot shrink to an icon", () => {
  expect(find(".kapi-pageheader--collapsed.kapi-pageheader--cq > .kapi-pageheader__actions")).toBeUndefined();
});

it("stuck on a phone: the title cuts with an ellipsis and the actions show their icon", () => {
  const title = find(".kapi-pageheader--collapsed .kapi-pageheader__title");
  expect(title?.props.get("text-overflow")?.value).toBe("ellipsis");
  expect(title?.props.get("white-space")?.value).toBe("nowrap");
  const icon = narrow.find(
    (r) => r.selector.includes(".kapi-pageheader--collapsed") && r.selector.includes(":has(svg)")
  );
  expect(icon?.props.get("font-size")?.value).toBe("0");
});

it("stuck on a phone the title rules the bar: the status chip comes back when it expands", () => {
  const chip = narrow.find((r) =>
    flat(r.selector).endsWith(".kapi-pageheader__titlerow > :not(.kapi-pageheader__title)")
  );
  expect(chip?.props.get("display")?.value).toBe("none");
  // Only with button actions sharing the row: without actions there is room for what follows the title.
  expect(flat(chip!.selector)).toContain(":has(> .kapi-pageheader__actions > :is(.kapi-btn, .kapi-menubtn))");
});
