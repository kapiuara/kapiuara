import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/* A badge is `nowrap`; `wrap` lets a long one break inside its max width (jsdom does not apply CSS). */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

it("`wrap` lets the badge text break into lines", () => {
  const rules = parseRules(readFileSync(join(SRC, "components/display/KapiBadge.css"), "utf8"));
  const wrap = rules.find((r) => r.selector.endsWith(".kapi-badge--wrap"));
  expect(wrap?.props.get("white-space")?.value).toBe("normal");
});
