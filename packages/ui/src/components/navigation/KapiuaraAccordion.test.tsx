import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraAccordion, type KapiuaraAccordionItem } from "./KapiuaraAccordion";

const ITEMS: KapiuaraAccordionItem[] = [
  { id: "datos", title: "Datos personales", content: <p>DNI</p> },
  { id: "notas", title: "Notas", content: <p>Promedio</p> },
  { id: "baja", title: "Baja", content: <p>Motivo</p>, disabled: true }
];

const trigger = (name: string) => screen.getByRole("button", { name });

describe("KapiuaraAccordion (DOM)", () => {
  it("cada disparador es un botón en un heading que controla su región nombrada", () => {
    renderKapiuara(<KapiuaraAccordion items={ITEMS} defaultOpenIds={["datos"]} />);
    const btn = trigger("Datos personales");
    expect(btn.closest("h3")).not.toBeNull();
    expect(btn).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: "Datos personales" });
    expect(btn).toHaveAttribute("aria-controls", region.id);
    expect(region).not.toHaveAttribute("inert");
    expect(screen.getByRole("region", { name: "Notas" })).toHaveAttribute("inert");
  });

  it("single (default): abrir uno cierra el otro; Enter/Space desde el teclado", async () => {
    const onOpenIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraAccordion items={ITEMS} defaultOpenIds={["datos"]} onOpenIdsChange={onOpenIdsChange} />
    );
    trigger("Notas").focus();
    await user.keyboard("{Enter}");
    expect(onOpenIdsChange).toHaveBeenLastCalledWith(["notas"]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Datos personales")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard(" ");
    expect(onOpenIdsChange).toHaveBeenLastCalledWith([]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "false");
  });

  it("single={false}: varios abiertos a la vez", async () => {
    const { user } = renderKapiuara(<KapiuaraAccordion items={ITEMS} single={false} />);
    await user.click(trigger("Datos personales"));
    await user.click(trigger("Notas"));
    expect(trigger("Datos personales")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "true");
  });

  it("controlado: el padre decide (sin cambiar openIds no se abre)", async () => {
    const onOpenIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraAccordion items={ITEMS} openIds={[]} onOpenIdsChange={onOpenIdsChange} />
    );
    await user.click(trigger("Notas"));
    expect(onOpenIdsChange).toHaveBeenCalledWith(["notas"]);
    expect(trigger("Notas")).toHaveAttribute("aria-expanded", "false");
  });

  it("un ítem deshabilitado no se abre y queda fuera del orden de tabulación", async () => {
    const onOpenIdsChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraAccordion items={ITEMS} onOpenIdsChange={onOpenIdsChange} />);
    expect(trigger("Baja")).toBeDisabled();
    await user.click(trigger("Baja"));
    expect(onOpenIdsChange).not.toHaveBeenCalled();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(trigger("Baja")).not.toHaveFocus();
  });

  it("flechas Arriba/Abajo (con vuelta) y Home/End mueven el foco entre cabeceras habilitadas", async () => {
    const onOpenIdsChange = vi.fn();
    const { user } = renderKapiuara(<KapiuaraAccordion items={ITEMS} onOpenIdsChange={onOpenIdsChange} />);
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
    expect(onOpenIdsChange).not.toHaveBeenCalled();
  });

  it("con Alt/Ctrl/Meta/Shift las flechas y Home/End no mueven el foco", async () => {
    const { user } = renderKapiuara(<KapiuaraAccordion items={ITEMS} />);
    trigger("Datos personales").focus();
    for (const combo of [
      "{Alt>}{ArrowDown}{/Alt}",
      "{Control>}{End}{/Control}",
      "{Meta>}{ArrowDown}{/Meta}",
      "{Shift>}{ArrowDown}{/Shift}"
    ]) {
      await user.keyboard(combo);
      expect(trigger("Datos personales")).toHaveFocus();
    }
  });

  it("anidado: las teclas del acordeón interno no salen de él y el externo saltea las cabeceras internas", async () => {
    const inner: KapiuaraAccordionItem[] = [
      { id: "i1", title: "Interno 1", content: <p>a</p> },
      { id: "i2", title: "Interno 2", content: <p>b</p> }
    ];
    const outer: KapiuaraAccordionItem[] = [
      { id: "o1", title: "Externo 1", content: <KapiuaraAccordion items={inner} /> },
      { id: "o2", title: "Externo 2", content: <p>c</p> }
    ];
    const { user } = renderKapiuara(<KapiuaraAccordion items={outer} defaultOpenIds={["o1"]} />);
    trigger("Interno 2").focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Interno 1")).toHaveFocus();
    await user.keyboard("{End}");
    expect(trigger("Interno 2")).toHaveFocus();
    trigger("Externo 1").focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Externo 2")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(trigger("Externo 1")).toHaveFocus();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<KapiuaraAccordion items={ITEMS} defaultOpenIds={["datos"]} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
