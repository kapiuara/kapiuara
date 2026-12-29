import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiNumberInput } from "./KapiNumberInput";

/* `align` and `width`: a number in a survey reads from the start, in a box of its own size. */
const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Age" });
const box = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi-inputbox")!;

describe("KapiNumberInput · align", () => {
  it("keeps the number at the end by default: no alignment class (the look of always)", () => {
    const { container } = renderKapi(
      <>
        <KapiNumberInput label="Age" />
        <KapiNumberInput aria-label="Price" suffix="USD" />
      </>
    );
    expect(input().className).not.toContain("kapi-numberinput--start");
    expect(box(container).className).not.toContain("kapi-numberinput--start");
    expect(input().getAttribute("style")).toBeNull();
  });

  it('align="start" marks what carries the class: the input, or the box when it has adornments', () => {
    const { container } = renderKapi(
      <>
        <KapiNumberInput label="Age" align="start" />
        <KapiNumberInput aria-label="Price" suffix="USD" align="start" />
      </>
    );
    expect(input().classList.contains("kapi-numberinput--start")).toBe(true);
    expect(box(container).classList.contains("kapi-numberinput--start")).toBe(true);
  });

  it("the sheet aligns the start modifier to the start, on the input and inside the box", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const sheet = readFileSync(join(here, "KapiNumberInput.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const rule =
      /input\.kapi-numberinput--start,\s*\.kapi-numberinput--start > \.kapi-inputbox__control\s*\{([^}]*)\}/.exec(
        sheet
      );
    expect(rule?.[1]).toMatch(/text-align:\s*start/);
  });
});

describe("KapiNumberInput · width", () => {
  it("a named width narrows the control, not its field: label and help keep the row", () => {
    const { container } = renderKapi(<KapiNumberInput label="Age" help="In years" width="xs" />);
    expect(input().style.width).toBe("min(120px, var(--kapi-field-avail, 100%))");
    expect(container.querySelector<HTMLElement>(".kapi-field")!.getAttribute("style")).toBeNull();
  });

  it("with adornments the width goes to the box, which is what takes the room", () => {
    const { container } = renderKapi(<KapiNumberInput label="Age" suffix="years" width="sm" />);
    expect(box(container).style.width).toBe("min(160px, var(--kapi-field-avail, 100%))");
    expect(input().style.width).toBe("");
  });

  it("the style of the consumer wins on the same property", () => {
    renderKapi(<KapiNumberInput label="Age" width="xs" style={{ width: "50%" }} />);
    expect(input().style.width).toBe("50%");
  });
});
