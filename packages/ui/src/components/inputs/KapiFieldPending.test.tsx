import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField, helpClasses } from "./KapiField";
import { KapiInput } from "./KapiInput";
import { fieldControlProps } from "./fieldLogic";

describe("KapiField: estado pendiente mientras una validación asíncrona resuelve", () => {
  it("marca el control como ocupado sin decir que está mal", async () => {
    const { container } = renderKapi(
      <KapiField label="Documento" status="pending" help="Comprobando…">
        <KapiInput />
      </KapiField>
    );
    const control = screen.getByLabelText("Documento");
    expect(control).toHaveAttribute("aria-busy", "true");
    // Pendiente NO es inválido: marcarlo en rojo antes de saberlo le miente a quien lo usa.
    expect(control).not.toHaveAttribute("aria-invalid");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("anuncia el cambio sin interrumpir, a diferencia del error", () => {
    const { rerender } = renderKapi(
      <KapiField label="Documento" status="pending" help="Comprobando…">
        <KapiInput />
      </KapiField>
    );
    expect(screen.getByText("Comprobando…")).toHaveAttribute("aria-live", "polite");
    expect(screen.queryByRole("alert")).toBeNull();

    // Al fallar sí interrumpe: ahí ya hay algo que corregir.
    rerender(
      <KapiField label="Documento" status="err" help="Ya está inscripto.">
        <KapiInput />
      </KapiField>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Ya está inscripto.");
    expect(screen.getByLabelText("Documento")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Documento")).not.toHaveAttribute("aria-busy");
  });

  it("el estado deja su clase en la ayuda, como los otros dos", () => {
    expect(helpClasses("pending")).toBe("kapi-help kapi-help--pending");
  });

  it("un control puede declararse ocupado por su cuenta, fuera de un campo", () => {
    expect(fieldControlProps(null, { busy: true })["aria-busy"]).toBe(true);
    expect(fieldControlProps(null, {})["aria-busy"]).toBeUndefined();
  });
});
