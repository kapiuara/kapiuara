import { describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { PartsStylingDemo } from "./PartsStylingDemo";

describe("PartsStylingDemo", () => {
  it("dibuja el mismo componente tres veces, cada una con su piel por partes", async () => {
    const { container } = renderKapi(<PartsStylingDemo />);
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(3);
    // La piel 2 llega por `classNames`; la 1 no pasa ninguna prop y se apoya sólo en `data-slot`.
    expect(container.querySelectorAll(".skin-cn__header")).toHaveLength(1);
    expect(container.querySelectorAll(".skin-css [data-slot='card-header']")).toHaveLength(1);
    expect(container.querySelectorAll(".skin-cn__tag")).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });
});
