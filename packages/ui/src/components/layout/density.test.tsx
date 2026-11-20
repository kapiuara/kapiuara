import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { KapiButton } from "../inputs/KapiButton";
import { KapiRoot } from "./KapiRoot";
import { KapiShell } from "./KapiShell";

afterEach(() => localStorage.clear());

// jsdom no aplica CSS: estos tests prueban el contrato (qué atributo sale y qué NO sale inline).
// Que el alto cambie de verdad lo prueba la medición en Chromium (ver el CHANGELOG), no vitest.

describe.each([
  ["KapiRoot", KapiRoot],
  ["KapiShell", KapiShell]
])("%s `density`", (_name, Root) => {
  it("sin la prop no escribe data-density: la salida de siempre", () => {
    render(<Root data-testid="r">x</Root>);
    expect(screen.getByTestId("r")).not.toHaveAttribute("data-density");
  });

  it("`default` tampoco: es la densidad de base, no una cuarta", () => {
    render(
      <Root density="default" data-testid="r">
        x
      </Root>
    );
    expect(screen.getByTestId("r")).not.toHaveAttribute("data-density");
  });

  it.each(["compact", "comfortable"] as const)(
    "`%s` va como atributo en la raíz, que es lo que lee el CSS",
    (d) => {
      render(
        <Root density={d} data-testid="r">
          x
        </Root>
      );
      expect(screen.getByTestId("r")).toHaveAttribute("data-density", d);
    }
  );

  it("NO emite ningún alto inline ni ningún token de tamaño de control: un inline le ganaría al CSS del consumidor", () => {
    render(
      <Root density="compact" data-testid="r">
        <KapiButton>Guardar</KapiButton>
      </Root>
    );
    const root = screen.getByTestId("r");
    expect(root.style.height).toBe("");
    expect(root.style.minHeight).toBe("");
    for (const token of ["--kapi-ctl-h", "--kapi-ctl-h-sm", "--kapi-ctl-h-lg", "--kapi-tap"]) {
      expect(root.style.getPropertyValue(token), token).toBe("");
    }
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button.getAttribute("style")).toBeNull();
  });

  it("no se puede pisar desde el passthrough: gana la prop, no un data-density suelto", () => {
    render(
      <Root density="compact" {...{ "data-density": "comfortable" }} data-testid="r">
        x
      </Root>
    );
    expect(screen.getByTestId("r")).toHaveAttribute("data-density", "compact");
  });

  it("sin violaciones de accesibilidad en ninguna densidad", async () => {
    for (const d of ["compact", "default", "comfortable"] as const) {
      const { container, unmount } = render(
        <Root density={d}>
          <KapiButton>Guardar</KapiButton>
        </Root>
      );
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
