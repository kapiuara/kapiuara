import { render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { KapiRoot } from "../components/layout/KapiRoot";

afterEach(() => vi.restoreAllMocks());

it("warns once, naming the ignored tokens, and keeps the others", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const brand = { light: { tokens: { "--kapi-tap": "10px", "--kapi-border": "#d9dee3" } }, dark: {} };
  const ui = <KapiRoot theme="light" brandTheme={brand} />;
  const { container, rerender } = render(ui);
  rerender(<KapiRoot theme="light" brandTheme={{ ...brand }} />);
  const calls = warn.mock.calls.filter(([text]) => String(text).includes("--kapi-tap"));
  expect(calls).toHaveLength(1);
  expect(String(calls[0]?.[0])).not.toContain("--kapi-border");
  const root = container.querySelector<HTMLElement>(".kapi")!;
  expect(root.style.getPropertyValue("--kapi-border")).toBe("#d9dee3");
  expect(root.style.getPropertyValue("--kapi-tap")).toBe("");
});

it("says nothing for a brand of colours", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(<KapiRoot theme="light" brandTheme={{ tokens: { "--kapi-border": "#d9dee3" } }} />);
  expect(warn).not.toHaveBeenCalled();
});
