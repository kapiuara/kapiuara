import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiGrid } from "./KapiGrid";

const grid = (el: React.ReactElement) => renderKapi(el).container.querySelector<HTMLElement>(".kapi-gridx")!;

describe("KapiGrid fillLastRow", () => {
  it("passes `min` as a variable instead of columns shared by every row", () => {
    const el = grid(<KapiGrid min="md" fillLastRow />);
    expect(el).toHaveClass("kapi-gridx--fill-last");
    expect(el.style.getPropertyValue("--kapi-grid-min")).toBe("280px");
    expect(el.style.gridTemplateColumns).toBe("");
  });

  it("does nothing with `cols`", () => {
    const el = grid(<KapiGrid cols={3} fillLastRow />);
    expect(el).not.toHaveClass("kapi-gridx--fill-last");
    expect(el.style.gridTemplateColumns).toContain("repeat(3");
  });
});
