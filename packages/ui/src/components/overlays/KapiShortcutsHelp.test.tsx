import { afterEach, describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiShortcutsHelp } from "./KapiShortcutsHelp";
import { useHotkey } from "../../hooks/useHotkey";
import { resetHotkeyRegistry } from "../../hooks/hotkeyRegistry";

afterEach(() => resetHotkeyRegistry());

describe("KapiShortcutsHelp", () => {
  it("lista los atajos que declararon `description`, agrupados", () => {
    renderHook(() => {
      useHotkey("mod+k", () => {}, { description: "Buscar", group: "Navegación" });
      useHotkey("mod+s", () => {}, { description: "Guardar", group: "Edición" });
    });

    const { getByRole, getByText } = renderKapi(<KapiShortcutsHelp open onClose={() => {}} mac={false} />);
    expect(getByRole("heading", { name: "Navegación" })).toBeInTheDocument();
    expect(getByText("Buscar")).toBeInTheDocument();
    expect(getByText("Guardar")).toBeInTheDocument();
  });

  it("un atajo SIN `description` no se lista aunque funcione", () => {
    renderHook(() => useHotkey("mod+j", () => {}));
    const { getByText } = renderKapi(<KapiShortcutsHelp open onClose={() => {}} />);
    // Una tecla suelta sin explicación no ayuda a nadie: queda fuera a propósito.
    expect(getByText("No hay atajos disponibles en esta pantalla.")).toBeInTheDocument();
  });

  it("un atajo apagado deja de listarse", () => {
    const { rerender } = renderHook(
      ({ on }) => useHotkey("mod+k", () => {}, { description: "Buscar", enabled: on }),
      { initialProps: { on: true } }
    );
    const vista = renderKapi(<KapiShortcutsHelp open onClose={() => {}} />);
    expect(vista.queryByText("Buscar")).not.toBeNull();

    rerender({ on: false });
    // Listarlo apagado prometería una tecla que no hace nada.
    expect(vista.queryByText("Buscar")).toBeNull();
  });

  it("`mod` se dibuja según la plataforma", () => {
    renderHook(() => useHotkey("mod+k", () => {}, { description: "Buscar" }));

    const vista = renderKapi(<KapiShortcutsHelp open onClose={() => {}} mac />);
    expect(vista.getByText("⌘")).toBeInTheDocument();

    vista.rerender(<KapiShortcutsHelp open onClose={() => {}} mac={false} />);
    expect(vista.getByText("Ctrl")).toBeInTheDocument();
    expect(vista.queryByText("⌘")).toBeNull();
  });

  it("cada tecla va en su propio `<kbd>`", () => {
    renderHook(() => useHotkey("ctrl+shift+p", () => {}, { description: "Paleta" }));
    const { container } = renderKapi(<KapiShortcutsHelp open onClose={() => {}} mac={false} />);
    const teclas = [...container.querySelectorAll("kbd")].map((k) => k.textContent);
    expect(teclas).toEqual(["Ctrl", "Shift", "P"]);
  });

  it("cerrado no dibuja la lista", () => {
    renderHook(() => useHotkey("mod+k", () => {}, { description: "Buscar" }));
    const { queryByText } = renderKapi(<KapiShortcutsHelp open={false} onClose={() => {}} />);
    expect(queryByText("Buscar")).toBeNull();
  });

  it("sin violaciones de accesibilidad", async () => {
    renderHook(() => {
      useHotkey("mod+k", () => {}, { description: "Buscar", group: "Navegación" });
      useHotkey("?", () => {}, { description: "Esta ayuda" });
    });
    const { baseElement } = renderKapi(<KapiShortcutsHelp open onClose={() => {}} mac={false} />);
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
