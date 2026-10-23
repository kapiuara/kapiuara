import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraPanelGroup, type KapiuaraPanelGroupItem } from "./KapiuaraPanelGroup";

const makeItems = (): KapiuaraPanelGroupItem[] => [
  { id: "activos", label: "Activos", count: 80 },
  { id: "baja", label: "Baja", count: 12 },
  { id: "archivo", label: "Archivo", disabled: true },
  { id: "sigu", label: "SIGU", href: "https://sigu.example", external: true, newTab: true }
];

const head = () => screen.getByRole("button", { name: /Alumnos/ });

describe("KapiuaraPanelGroup (DOM)", () => {
  it("cerrado por defecto: aria-expanded=false y la región queda inert", () => {
    renderKapiuara(<KapiuaraPanelGroup label="Alumnos" count={92} items={makeItems()} />);
    expect(head()).toHaveAttribute("aria-expanded", "false");
    const region = screen.getByRole("region", { name: /Alumnos/ });
    expect(head()).toHaveAttribute("aria-controls", region.id);
    expect(region).toHaveAttribute("inert");
  });

  it("click o teclado en la cabecera abre y cierra", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraPanelGroup label="Alumnos" items={makeItems()} onOpenChange={onOpenChange} />
    );
    await user.click(head());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(head()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: /Alumnos/ })).not.toHaveAttribute("inert");
    await user.keyboard(" ");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(head()).toHaveAttribute("aria-expanded", "false");
  });

  it("subítems: activeId marca aria-current, onSelect con id, deshabilitado y enlace real", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraPanelGroup
        label="Alumnos"
        defaultOpen
        items={makeItems()}
        activeId="activos"
        onSelect={onSelect}
      />
    );
    expect(screen.getByRole("button", { name: /Activos/ })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: /Baja/ }));
    expect(onSelect).toHaveBeenCalledWith("baja");
    expect(screen.getByRole("button", { name: /Archivo/ })).toBeDisabled();
    const link = screen.getByRole("link", { name: /SIGU/ });
    expect(link).toHaveAttribute("href", "https://sigu.example");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("controlado: open manda; aria-label nombra la región", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraPanelGroup
        label="Alumnos"
        aria-label="Filtros de alumnos"
        open
        items={makeItems()}
        onOpenChange={onOpenChange}
      />
    );
    await user.click(head());
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(head()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Filtros de alumnos" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { container, user } = renderKapiuara(
      <KapiuaraPanelGroup label="Alumnos" count={92} items={makeItems()} />
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(head());
    expect(await axe(container)).toHaveNoViolations();
  });
});
