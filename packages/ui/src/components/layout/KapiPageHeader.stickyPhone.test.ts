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
const find = (end: string) => narrow.find((r) => r.selector.replace(/\s+/g, " ").endsWith(end));

it("stuck on a phone: the actions share the title row", () => {
  const actions = find(".kapi-pageheader--collapsed.kapi-pageheader--cq > .kapi-pageheader__actions");
  expect(actions?.props.get("flex-basis")?.value).toBe("auto");
  const main = find(".kapi-pageheader--collapsed.kapi-pageheader--cq > .kapi-pageheader__main");
  expect(main?.props.get("flex-basis")?.value).toBe("0");
  expect(main?.props.get("min-width")?.value).toBe("0");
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
