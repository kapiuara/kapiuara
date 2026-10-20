import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyCheckbox } from "./CapyCheckbox";
import { CapyField } from "./CapyField";
import { CapyRadio } from "./CapyRadio";
import { CapySwitch } from "./CapySwitch";

// Contrato de campo: todo control acepta `name`, `onBlur`, `ref` al enfocable e `invalid`/`required`
// (prop o `CapyField`). Acá se prueba que lo cumplan los controles fuera de los 6 inputs originales.

/** Valores que vería un submit nativo del primer `<form>` montado. */
const formEntries = (name: string) => new FormData(document.querySelector("form")!).getAll(name);

describe("contrato de campo: CapyCheckbox y CapySwitch (DOM)", () => {
  const cases = [
    { title: "CapyCheckbox", role: "checkbox" as const, Control: CapyCheckbox },
    { title: "CapySwitch", role: "switch" as const, Control: CapySwitch }
  ];

  for (const { title, role, Control } of cases) {
    it(`${title}: el CapyField lo nombra, lo describe y lo marca inválido y obligatorio`, async () => {
      const { container } = renderSuave(
        <form>
          <CapyField label="Acepto los términos" help="Tienes que aceptarlos" status="err" required>
            <Control name="terms" />
          </CapyField>
        </form>
      );
      const control = screen.getByRole(role, { name: /Acepto los términos/ });
      const help = screen.getByText("Tienes que aceptarlos");
      expect(control).toHaveAttribute("aria-invalid", "true");
      expect(control).toHaveAttribute("aria-required", "true");
      expect(control).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
      expect(await axe(container)).toHaveNoViolations();
    });

    it(`${title}: name entra al FormData sólo marcado; onBlur llega`, async () => {
      const onBlur = vi.fn();
      const { user } = renderSuave(
        <form>
          <CapyField label="Avisos">
            <Control name="news" onBlur={onBlur} />
          </CapyField>
          <button type="button">Otro</button>
        </form>
      );
      expect(formEntries("news")).toEqual([]);
      await user.click(screen.getByRole(role, { name: /Avisos/ }));
      expect(formEntries("news")).toEqual(["on"]);
      await user.tab();
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it(`${title}: las props ganan sobre el CapyField`, () => {
      renderSuave(
        <CapyField label="Avisos" status="err" required>
          <Control id="propio" invalid={false} required={false} aria-describedby="extra" />
        </CapyField>
      );
      const control = screen.getByRole(role);
      expect(control).toHaveAttribute("id", "propio");
      expect(control).not.toHaveAttribute("aria-invalid");
      expect(control).not.toHaveAttribute("aria-required");
      expect(control).toHaveAttribute("aria-describedby", "extra");
    });

    it(`${title}: invalid sin CapyField marca aria-invalid`, () => {
      renderSuave(<Control aria-label="Suelto" invalid />);
      expect(screen.getByRole(role, { name: "Suelto" })).toHaveAttribute("aria-invalid", "true");
    });
  }
});

describe("contrato de campo: CapyRadio (DOM)", () => {
  it("dentro de un CapyField cada radio toma ayuda, invalid y required sin repetir el id del campo", async () => {
    const { container } = renderSuave(
      <form>
        <CapyField label="Turno" help="Elige un turno" status="err" required>
          <CapyRadio name="turno" value="m" label="Mañana" />
          <CapyRadio name="turno" value="t" label="Tarde" />
        </CapyField>
      </form>
    );
    const help = screen.getByText("Elige un turno");
    const radios = screen.getAllByRole("radio");
    for (const radio of radios) {
      expect(radio).toHaveAttribute("aria-invalid", "true");
      expect(radio).toHaveAttribute("aria-required", "true");
      expect(radio).toHaveAttribute("aria-describedby", expect.stringContaining(help.id));
      expect(radio).not.toHaveAttribute("id");
    }
    expect(screen.getByRole("radio", { name: "Mañana" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("name lleva el valor marcado al FormData; onBlur llega; invalid={false} gana", async () => {
    const onBlur = vi.fn();
    const { user } = renderSuave(
      <form>
        <CapyField label="Turno" status="err">
          <CapyRadio name="turno" value="m" label="Mañana" onBlur={onBlur} invalid={false} />
          <CapyRadio name="turno" value="t" label="Tarde" />
        </CapyField>
        <button type="button">Otro</button>
      </form>
    );
    expect(formEntries("turno")).toEqual([]);
    const morning = screen.getByRole("radio", { name: "Mañana" });
    expect(morning).not.toHaveAttribute("aria-invalid");
    await user.click(morning);
    expect(formEntries("turno")).toEqual(["m"]);
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
