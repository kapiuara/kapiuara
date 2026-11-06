import { render, screen } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { KapiPortalRootProvider } from "../../hooks/portalRoot";
import { KapiRoot } from "../layout/KapiRoot";
import { KapiShell } from "../layout/KapiShell";
import { KapiModal } from "./KapiModal";
import { KapiOffcanvas } from "./KapiOffcanvas";

const isOpen = (dialog: HTMLElement) => (dialog as HTMLDialogElement).open || dialog.hasAttribute("open");

describe("Overlay abierto desde el primer render: su raíz se resuelve después de montar (DOM)", () => {
  it("KapiModal abierto de entrada dentro de KapiShell queda abierto en la raíz, y sigue así al re-renderizar", async () => {
    const App = () => {
      const [count, setCount] = useState(0);
      return (
        <KapiShell data-testid="shell">
          <button onClick={() => setCount((n) => n + 1)}>Sumar {count}</button>
          <KapiModal open title="Bienvenida" onClose={() => {}}>
            <button onClick={() => setCount((n) => n + 1)}>Adentro {count}</button>
          </KapiModal>
        </KapiShell>
      );
    };
    render(<App />);
    const dialog = screen.getByRole("dialog", { name: "Bienvenida" });
    expect(isOpen(dialog)).toBe(true);
    expect(screen.getByTestId("shell")).toContainElement(dialog);
    await userEvent.click(screen.getByRole("button", { name: "Adentro 0" }));
    const after = screen.getByRole("dialog", { name: "Bienvenida" });
    expect(isOpen(after)).toBe(true);
    expect(screen.getByRole("button", { name: "Adentro 1" })).toBeInTheDocument();
  });

  it("KapiOffcanvas abierto de entrada dentro de KapiRoot queda abierto en esa raíz", () => {
    render(
      <KapiRoot data-testid="root">
        <KapiOffcanvas open title="Filtros" onClose={() => {}}>
          Contenido
        </KapiOffcanvas>
      </KapiRoot>
    );
    const dialog = screen.getByRole("dialog", { name: "Filtros" });
    expect(isOpen(dialog)).toBe(true);
    expect(screen.getByTestId("root")).toContainElement(dialog);
  });

  it("un modal cuya raíz de portales cambia después (provider de la app) se vuelve a abrir en la nueva", async () => {
    const App = () => {
      const [host, setHost] = useState<HTMLDivElement | null>(null);
      const [ready, setReady] = useState(false);
      return (
        <>
          <div ref={setHost} data-testid="host" className="kapi" />
          <button onClick={() => setReady(true)}>Listo</button>
          <KapiPortalRootProvider root={ready ? host : null}>
            <KapiModal open title="Aviso" onClose={() => {}}>
              Texto
            </KapiModal>
          </KapiPortalRootProvider>
        </>
      );
    };
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Listo", hidden: true }));
    const dialog = screen.getByRole("dialog", { name: "Aviso" });
    expect(isOpen(dialog)).toBe(true);
    expect(screen.getByTestId("host")).toContainElement(dialog);
  });
});
