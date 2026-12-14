import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";

/*
 * 2.29.0: on a phone the sign-in form looked small: 13px text in 40px controls, inside a card with
 * 24px of padding inside 16px of page margin (a 310px form on a 390px screen). On a phone the card
 * gives the form more room, the controls take the large height and the fields write at 16px, the
 * size below which iOS zooms the page on focus. jsdom does not apply CSS: the source is checked.
 */
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAuthLayout.css"), "utf8");
const phone = parseRules(css).filter((r) => r.context.includes("@media (max-width: 575px)"));
const find = (end: string) => phone.find((r) => r.selector.replace(/\s+/g, " ").endsWith(end));

it("on a phone the form controls take the large height", () => {
  // `parseRules` skips custom properties: the phone block is read as text.
  const block = css.slice(css.lastIndexOf("@media (max-width: 575px)"));
  expect(block).toMatch(/\.kapi \.kapi-auth__form \{\s*--kapi-ctl-h: var\(--kapi-ctl-h-lg\);/);
});

it("on a phone the fields write at 16px (no zoom on focus in iOS)", () => {
  const field = phone.find(
    (r) => r.selector.includes(".kapi-auth__form") && r.selector.includes(".kapi-input")
  );
  expect(field?.props.get("font-size")?.value).toBe("16px");
});

it("on a phone the card is tighter, so the form is wider", () => {
  const card = find(".kapi-auth__form--card");
  expect(card?.props.get("padding")?.value).toBe(
    "var(--kapi-authlayout-card-padding, var(--kapi-space-12) var(--kapi-space-8))"
  );
});
