import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyAccordion, type CapyAccordionItem } from "./CapyAccordion";

const ITEMS: CapyAccordionItem[] = [
  { id: "datos", title: "Datos personales", content: <p>DNI</p> },
  { id: "notas", title: "Notas", content: <p>Promedio</p> },
  { id: "baja", title: "Baja", content: <p>Motivo</p>, disabled: true }
];

const trigger = (name: string) => screen.getByRole("button", { name });

describe("CapyAccordion (DOM)", () => {
  it("cada disparador es un botón en un heading que controla su región nombrada", () => {
    renderSuave(<CapyAccordion items={ITEMS} defaultOpenIds={["datos"]} />);
    const btn = trigger("Datos personales");
    expect(btn.closest("h3")).not.toBeNull();
    expect(btn).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: "Datos personales" });
    expect(btn).toHaveAttribute("aria-controls", region.id);
    expect(region).not.toHaveAttribute("inert");
    expect(screen.getByRole("region", { name: "Notas" })).toHaveAttribute("inert");
  });

  it("single (default): abrir uno cierra el otro; Enter/Space desde el teclado", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(
      <CapyAccordion items={ITEMS} defaultOpenIds={["datos"]} onChange={onChange} />
    );
    trigger("Notas").focus();
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(["notas"]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Datos personales")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "false");
  });

  it("single={false}: varios abiertos a la vez", async () => {
    const { user } = renderSuave(<CapyAccordion items={ITEMS} single={false} />);
    await user.click(trigger("Datos personales"));
    await user.click(trigger("Notas"));
    expect(trigger("Datos personales")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "true");
  });

  it("controlado: el padre decide (sin cambiar openIds no se abre)", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(<CapyAccordion items={ITEMS} openIds={[]} onChange={onChange} />);
    await user.click(trigger("Notas"));
    expect(onChange).toHaveBeenCalledWith(["notas"]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "false");
  });

  it("un ítem deshabilitado no se abre y queda fuera del orden de tabulación", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(<CapyAccordion items={ITEMS} onChange={onChange} />);
    expect(trigger("Baja")).toBeDisabled();
    await user.click(trigger("Baja"));
    expect(onChange).not.toHaveBeenCalled();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(trigger("Baja")).not.toHaveFocus();
  });

  it("flechas Arriba/Abajo (con vuelta) y Home/End mueven el foco entre cabeceras habilitadas", async () => {
    const onChange = vi.fn();
    const { user } = renderSuave(<CapyAccordion items={ITEMS} onChange={onChange} />);
    trigger("Datos personales").focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Notas")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Datos personales")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(trigger("Notas")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(trigger("Datos personales")).toHaveFocus();
    await user.keyboard("{End}");
    expect(trigger("Notas")).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(<CapyAccordion items={ITEMS} defaultOpenIds={["datos"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
