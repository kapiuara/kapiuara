import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { KapiPortalRootProvider } from "../../hooks/portalRoot";
import { useKapiTheme } from "../../hooks/useKapiTheme";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiModal } from "../overlays/KapiModal";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiShell } from "./KapiShell";

afterEach(() => localStorage.clear());

const ThemeLabel = () => <span data-testid="theme">{useKapiTheme().theme}</span>;

describe("KapiShell storageNamespace (DOM)", () => {
  it("lee el tema de su namespace (aislado de otras apps del mismo origen)", () => {
    localStorage.setItem("kapi:theme", "light");
    localStorage.setItem("tramites:theme", "dark");
    render(
      <KapiShell storageNamespace="tramites" rightClick={false}>
        <ThemeLabel />
      </KapiShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
  });

  it("sin namespace usa kapi:* (y migra v2_theme)", () => {
    localStorage.setItem("v2_theme", "dark");
    render(
      <KapiShell rightClick={false}>
        <ThemeLabel />
      </KapiShell>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    expect(localStorage.getItem("v2_theme")).toBeNull();
  });
});

describe("KapiShell brandTheme (DOM)", () => {
  const root = () => document.querySelector<HTMLElement>(".kapi[data-theme]")!;

  it("sin tema ni acento no emite tokens de color", () => {
    renderKapi(<KapiShell rightClick={false} />);
    expect(root().style.getPropertyValue("--kapi-primary")).toBe("");
    expect(root().style.getPropertyValue("--kapi-font")).not.toBe("");
  });

  it("el tema de marca se aplica como base", () => {
    renderKapi(<KapiShell rightClick={false} brandTheme={{ primary: "#0f766e" }} />);
    expect(root().style.getPropertyValue("--kapi-primary")).toBe("#0f766e");
    expect(root().style.getPropertyValue("--kapi-primary-fg")).not.toBe("");
  });

  it("lo que personalizó la persona gana sobre la marca, color por color", () => {
    localStorage.setItem("kapi:customTheme", JSON.stringify({ primary: "#ff0000" }));
    renderKapi(<KapiShell rightClick={false} brandTheme={{ primary: "#0f766e", danger: "#aa0000" }} />);
    expect(root().style.getPropertyValue("--kapi-primary")).toBe("#ff0000");
    expect(root().style.getPropertyValue("--kapi-danger")).toBe("#aa0000");
  });

  it("un JSON roto en localStorage vale como sin tema y no tira", () => {
    localStorage.setItem("kapi:customTheme", "{roto");
    renderKapi(<KapiShell rightClick={false} />);
    expect(root().style.getPropertyValue("--kapi-primary")).toBe("");
  });

  it("alternar claro/oscuro cambia lo derivado del mismo tema", async () => {
    localStorage.setItem("kapi:theme", "light");
    localStorage.setItem("kapi:customTheme", JSON.stringify({ ink: "#222222" }));
    const Toggle = () => <button onClick={useKapiTheme().toggle}>alternar</button>;
    const { user } = renderKapi(
      <KapiShell rightClick={false}>
        <Toggle />
      </KapiShell>
    );
    const light = root().style.getPropertyValue("--kapi-ink-2");
    expect(light).not.toBe("");
    await user.click(screen.getByRole("button", { name: "alternar" }));
    expect(root()).toHaveAttribute("data-theme", "dark");
    expect(root().style.getPropertyValue("--kapi-ink-2")).not.toBe(light);
  });

  it("la fuente de la marca manda hasta que la persona elige una", () => {
    renderKapi(<KapiShell rightClick={false} brandTheme={{ font: "Georgia, serif" }} />);
    expect(root().style.getPropertyValue("--kapi-font")).toBe("Georgia, serif");
  });

  it("la fuente elegida por la persona gana sobre la de la marca", () => {
    localStorage.setItem("kapi:font", "roboto");
    renderKapi(<KapiShell rightClick={false} brandTheme={{ font: "Georgia, serif" }} />);
    expect(root().style.getPropertyValue("--kapi-font")).toContain("Roboto");
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiShell rightClick={false} brandTheme={{ primary: "#0f766e" }}>
        <p>Contenido</p>
      </KapiShell>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiShell panelRight (DOM)", () => {
  const dosPaneles = (
    <KapiShell
      rightClick={false}
      panel={
        <KapiContextSlot title="Navegación" aria-label="Secciones">
          Izquierdo
        </KapiContextSlot>
      }
      panelRight={
        <KapiContextSlot title="Ficha" side="right" aria-label="Detalle">
          Derecho
        </KapiContextSlot>
      }
    >
      <p>Contenido</p>
    </KapiShell>
  );

  it("monta los dos paneles a la vez, cada uno con su nombre accesible", () => {
    renderKapi(dosPaneles);
    expect(screen.getAllByRole("complementary")).toHaveLength(2);
    expect(screen.getByRole("complementary", { name: "Secciones" })).toHaveTextContent("Izquierdo");
    expect(screen.getByRole("complementary", { name: "Detalle" })).toHaveTextContent("Derecho");
  });

  it("el panel derecho va después del <main> y el izquierdo antes", () => {
    renderKapi(dosPaneles);
    const main = screen.getByRole("main");
    const left = screen.getByRole("complementary", { name: "Secciones" });
    const right = screen.getByRole("complementary", { name: "Detalle" });
    expect(left.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(main.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sin panelRight no monta nada extra", () => {
    const { container } = renderKapi(
      <KapiShell
        rightClick={false}
        panel={
          <KapiContextSlot title="Navegación" aria-label="Secciones">
            Izquierdo
          </KapiContextSlot>
        }
      >
        <p>Contenido</p>
      </KapiShell>
    );
    expect(screen.getAllByRole("complementary")).toHaveLength(1);
    const root = container.querySelector(".kapi")!;
    expect(root.lastElementChild).toBe(screen.getByRole("main"));
  });

  it("con los dos paneles no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(dosPaneles);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/** Un modal que se abre con un clic, como en una app: el caso de un overlay sin ancla. */
const ModalOnClick = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <KapiModal open={open} title="Editar" onClose={() => setOpen(false)}>
        <p>Contenido</p>
      </KapiModal>
    </>
  );
};

describe("KapiShell: raíz y overlays sin ancla (DOM)", () => {
  const openModal = async () => {
    await userEvent.setup().click(screen.getByRole("button", { name: "Abrir" }));
    return screen.getByRole("dialog", { name: "Editar" });
  };

  it("la raíz conserva clase, tema, movimiento, dir del provider, style y ref", () => {
    localStorage.setItem("kapi:theme", "dark");
    localStorage.setItem("kapi:motion", "reduced");
    const ref = createRef<HTMLDivElement>();
    render(
      <KapiLocaleProvider dir="rtl">
        <KapiShell rightClick={false} ref={ref} className="extra" style={{ marginTop: 3 }}>
          Hola
        </KapiShell>
      </KapiLocaleProvider>
    );
    const root = document.querySelector<HTMLElement>(".kapi")!;
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("kapi", "extra");
    expect(root).not.toHaveClass("kapi--embed");
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(root).toHaveAttribute("data-motion", "reduced");
    expect(root).toHaveAttribute("dir", "rtl");
    expect(root).toHaveStyle({ marginTop: "3px" });
    expect(root.style.getPropertyValue("--kapi-font")).not.toBe("");
  });

  it("una sola cáscara: el modal se monta en ella, como siempre", async () => {
    render(
      <KapiShell rightClick={false}>
        <ModalOnClick />
      </KapiShell>
    );
    expect((await openModal()).parentElement).toBe(document.querySelector(".kapi"));
  });

  it("con otra raíz .kapi antes en el documento, el modal se monta en la cáscara y no en la primera", async () => {
    // `renderKapi` deja un `.kapi` contenedor: es el primero del documento.
    const { container } = renderKapi(
      <KapiShell rightClick={false} data-testid="shell">
        <ModalOnClick />
      </KapiShell>
    );
    const dialog = await openModal();
    expect(dialog.parentElement).toBe(screen.getByTestId("shell"));
    expect(dialog.parentElement).not.toBe(container);
  });

  it("un KapiPortalRootProvider de la app sigue ganando sobre la cáscara", async () => {
    const custom = document.body.appendChild(document.createElement("div"));
    custom.className = "kapi";
    render(
      <KapiPortalRootProvider root={custom}>
        <KapiShell rightClick={false}>
          <ModalOnClick />
        </KapiShell>
      </KapiPortalRootProvider>
    );
    expect((await openModal()).parentElement).toBe(custom);
    custom.remove();
  });

  it('surface="inset" marks the root, and the default stays flat', () => {
    const { container, rerender } = render(<KapiShell rail={<nav>r</nav>}>c</KapiShell>);
    const root = container.querySelector(".kapi") as HTMLElement;
    expect(root).not.toHaveClass("kapi-shell--inset");
    rerender(
      <KapiShell rail={<nav>r</nav>} surface="inset">
        c
      </KapiShell>
    );
    expect(root).toHaveClass("kapi-shell--inset");
  });
});
