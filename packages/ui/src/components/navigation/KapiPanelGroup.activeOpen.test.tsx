import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelGroup } from "./KapiPanelGroup";

const ITEMS = [
  { id: "bandeja", label: "Bandeja" },
  { id: "vencidos", label: "Vencidos" }
] as const;

const head = () => screen.getByRole("button", { name: /Abiertos/ });

describe("KapiPanelGroup: se abre cuando entra el activo", () => {
  it("arranca abierto si el activo ya es uno de sus subítems", () => {
    renderKapi(<KapiPanelGroup label="Abiertos" items={ITEMS} activeId="vencidos" />);
    expect(head()).toHaveAttribute("aria-expanded", "true");
  });

  it("arranca cerrado si el activo es de otro lado; se abre cuando el activo entra", () => {
    const onOpenChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiPanelGroup<string> label="Abiertos" items={ITEMS} activeId="otro" onOpenChange={onOpenChange} />
    );
    expect(head()).toHaveAttribute("aria-expanded", "false");
    rerender(
      <KapiPanelGroup<string> label="Abiertos" items={ITEMS} activeId="bandeja" onOpenChange={onOpenChange} />
    );
    expect(head()).toHaveAttribute("aria-expanded", "true");
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("sólo en la transición: si el usuario lo cierra, moverse DENTRO del grupo no lo reabre", async () => {
    const { user, rerender } = renderKapi(
      <KapiPanelGroup label="Abiertos" items={ITEMS} activeId="bandeja" />
    );
    await user.click(head());
    expect(head()).toHaveAttribute("aria-expanded", "false");
    rerender(<KapiPanelGroup label="Abiertos" items={ITEMS} activeId="vencidos" />);
    expect(head()).toHaveAttribute("aria-expanded", "false");
  });

  it("defaultOpen explícito gana al arrancar", () => {
    renderKapi(<KapiPanelGroup label="Abiertos" items={ITEMS} activeId="vencidos" defaultOpen={false} />);
    expect(head()).toHaveAttribute("aria-expanded", "false");
  });

  it("controlado: el open es de la app, el activo no lo toca", () => {
    const onOpenChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiPanelGroup<string>
        label="Abiertos"
        items={ITEMS}
        activeId="otro"
        open={false}
        onOpenChange={onOpenChange}
      />
    );
    rerender(
      <KapiPanelGroup<string>
        label="Abiertos"
        items={ITEMS}
        activeId="bandeja"
        open={false}
        onOpenChange={onOpenChange}
      />
    );
    expect(head()).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
