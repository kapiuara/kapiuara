import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/* A long panel item label is cut to one line; `wrap` lets it take two lines instead (jsdom does not apply CSS). */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

it("`wrap` turns the one-line ellipsis into a two-line clamp", () => {
  const rules = parseRules(readFileSync(join(SRC, "components/layout/KapiPanelParts.css"), "utf8"));
  const wrap = rules.find((r) => r.selector.endsWith(".kapi-ctxitem__label--wrap"));
  expect(wrap?.props.get("white-space")?.value).toBe("normal");
  expect(wrap?.props.get("-webkit-line-clamp")?.value).toBe("2");
});
