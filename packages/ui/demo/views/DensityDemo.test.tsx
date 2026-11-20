import { describe, expect, it } from "vitest";
import { axe } from "../../src/test/axe";
import { renderKapi } from "../../src/test/renderKapi";
import { DensityDemo } from "./DensityDemo";

describe("DensityDemo", () => {
  it("dibuja la misma pantalla tres veces, cada una con su density en la raíz", async () => {
    const { container } = renderKapi(<DensityDemo />);
    expect(container.querySelectorAll(".density-demo__root")).toHaveLength(3);
    expect(container.querySelectorAll('.kapi[data-density="compact"]')).toHaveLength(1);
    expect(container.querySelectorAll('.kapi[data-density="comfortable"]')).toHaveLength(1);
    // La de base no escribe el atributo.
    expect(container.querySelectorAll(".density-demo__root:not([data-density])")).toHaveLength(1);
    // Ninguna lleva un alto inline: lo mueve el CSS, no un style.
    for (const el of container.querySelectorAll<HTMLElement>(".density-demo__root, .density-demo__root *")) {
      expect(el.style.height, el.className).toBe("");
    }
    expect(await axe(container)).toHaveNoViolations();
  });
});
