import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { KapiPortalRootProvider } from "../../hooks/portalRoot";
import { DARK_SCHEME_QUERY, useKapiTheme } from "../../hooks/useKapiTheme";
import { setMediaMatches } from "../../test/matchMedia";
import { axe } from "../../test/axe";
import { KapiFab } from "../feedback/KapiFab";
import { KapiToastContainer } from "../feedback/KapiToastContainer";
import { KapiButton } from "../inputs/KapiButton";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiModal } from "../overlays/KapiModal";
import { KapiRoot } from "./KapiRoot";
import { KapiShell } from "./KapiShell";

afterEach(() => localStorage.clear());

const ThemeLabel = () => <span data-testid="theme">{useKapiTheme().theme}</span>;

/*
 * EL TEMA LO PUEDE IMPONER LA APP.
 *
 * Una app host con su propio modo oscuro no tenía forma de decírselo a la raíz: ésta decidía sola
 * con `localStorage` y `prefers-color-scheme`. Medido en un front real, con el host en oscuro y la
 * raíz en claro el texto quedaba en 2,87:1 sobre el fondo del host —por debajo del 4,5:1 de WCAG
 * AA— contra 15,58:1 de la tinta propia del host. Con el tema sincronizado, 7,00:1.
 */
describe("tema impuesto por la app", () => {
  it("`theme` gana sobre lo guardado, y lo escribe en `data-theme`", () => {
    localStorage.setItem("kapi:theme", "light");
    const { container } = render(
      <KapiRoot theme="dark">
        <ThemeLabel />
      </KapiRoot>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(container.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
  });

  it("sin `theme` la raíz sigue decidiendo con lo guardado: no cambia nada", () => {
    localStorage.setItem("kapi:theme", "dark");
    const { container } = render(
      <KapiRoot>
        <ThemeLabel />
      </KapiRoot>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(container.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
  });

  it("sigue al host cuando cambia, que es para lo que existe", () => {
    const { container, rerender } = render(
      <KapiRoot theme="light">
        <ThemeLabel />
      </KapiRoot>
    );
    expect(container.querySelector(".kapi")).toHaveAttribute("data-theme", "light");
    rerender(
      <KapiRoot theme="dark">
        <ThemeLabel />
      </KapiRoot>
    );
    expect(container.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
  });

  it("vale igual en `KapiShell`, que es la raíz de una app entera", () => {
    localStorage.setItem("kapi:theme", "light");
    const { container } = render(<KapiShell theme="dark">contenido</KapiShell>);
    expect(container.querySelector(".kapi")).toHaveAttribute("data-theme", "dark");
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

const openModal = async () => {
  await userEvent.setup().click(screen.getByRole("button", { name: "Abrir" }));
  return screen.getByRole("dialog", { name: "Editar" });
};

describe("KapiRoot: raíz mínima para embeber (DOM)", () => {
  it("es una raíz .kapi.kapi--embed con tema, fuente y marca, sin el marco de la app", () => {
    localStorage.setItem("portal:theme", "dark");
    render(
      <KapiRoot storageNamespace="portal" brandTheme={{ primary: "#0f766e" }}>
        <ThemeLabel />
      </KapiRoot>
    );
    const root = document.querySelector<HTMLElement>(".kapi")!;
    expect(root).toHaveClass("kapi", "kapi--embed");
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(root.style.getPropertyValue("--kapi-font")).not.toBe("");
    expect(root.style.getPropertyValue("--kapi-primary")).toBe("#0f766e");
    // Sólo la raíz y los hijos: ni `<main>`, ni rail, ni panel.
    expect(root.children).toHaveLength(1);
    expect(root.querySelector("main, nav, aside, .kapi-content")).toBeNull();
  });

  it("brandTheme.tokens escribe el derivado en la raíz: la app no necesita !important", () => {
    render(
      <KapiRoot theme="light" brandTheme={{ line: "#c0d6d0", tokens: { "--kapi-divider": "#e5e5e5" } }}>
        x
      </KapiRoot>
    );
    const root = document.querySelector<HTMLElement>(".kapi")!;
    expect(root.style.getPropertyValue("--kapi-divider")).toBe("#e5e5e5");
    expect(root.style.getPropertyPriority("--kapi-divider")).toBe("");
    expect(root.style.getPropertyValue("--kapi-border")).not.toBe("");
  });

  it("className, style, id, ref y atributos nativos van a la raíz; dir propio o del KapiLocaleProvider", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <KapiLocaleProvider dir="rtl">
        <KapiRoot ref={ref} className="extra" style={{ marginTop: 3 }} id="isla" data-testid="a">
          A
        </KapiRoot>
        <KapiRoot dir="ltr" data-testid="b">
          B
        </KapiRoot>
      </KapiLocaleProvider>
    );
    const a = screen.getByTestId("a");
    expect(ref.current).toBe(a);
    expect(a).toHaveClass("kapi", "kapi--embed", "extra");
    expect(a).toHaveAttribute("id", "isla");
    expect(a).toHaveStyle({ marginTop: "3px" });
    expect(a).toHaveAttribute("dir", "rtl");
    expect(screen.getByTestId("b")).toHaveAttribute("dir", "ltr");
  });

  it(".kapi--embed neutraliza el layout de app de .kapi (bloque normal, sin recorte ni fondo)", () => {
    // jsdom no aplica CSS: se lee la hoja (el render real se midió en Chrome).
    const sheet = join(dirname(fileURLToPath(import.meta.url)), "KapiRoot.css");
    const css = readFileSync(sheet, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const rule = /\.kapi\.kapi--embed\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    const decls = Object.fromEntries(
      rule
        .split(";")
        .map((d) => d.split(":").map((part) => part.trim()))
        .filter((d) => d.length === 2)
    );
    expect(decls).toEqual({
      display: "block",
      overflow: "visible",
      width: "auto",
      height: "auto",
      background: "transparent"
    });
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = render(
      <KapiRoot>
        <KapiButton>Guardar</KapiButton>
      </KapiRoot>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("varias raíces: los overlays sin ancla van a la suya (DOM)", () => {
  it("un modal y los toasts de la segunda KapiRoot se montan en esa raíz, no en la primera", async () => {
    render(
      <>
        <KapiRoot data-testid="a">A</KapiRoot>
        <KapiRoot data-testid="b">
          <ModalOnClick />
          <KapiToastContainer />
        </KapiRoot>
      </>
    );
    const a = screen.getByTestId("a");
    const b = screen.getByTestId("b");
    const toasts = document.querySelector(".kapi-toasts-host");
    expect(toasts?.parentElement).toBe(b);
    const dialog = await openModal();
    expect(dialog.parentElement).toBe(b);
    expect(a.contains(dialog)).toBe(false);
  });

  it("un KapiFab de la segunda KapiRoot se monta en esa raíz", () => {
    render(
      <>
        <KapiRoot data-testid="a">A</KapiRoot>
        <KapiRoot data-testid="b">
          <KapiFab label="Nuevo" />
        </KapiRoot>
      </>
    );
    expect(screen.getByTestId("b").contains(screen.getByRole("button", { name: "Nuevo" }))).toBe(true);
  });

  it("una KapiRoot anidada en una cáscara manda sus overlays a la suya (la más cercana)", async () => {
    render(
      <KapiShell rightClick={false}>
        <KapiRoot data-testid="isla">
          <ModalOnClick />
        </KapiRoot>
      </KapiShell>
    );
    expect((await openModal()).parentElement).toBe(screen.getByTestId("isla"));
  });

  it("un KapiPortalRootProvider de la app sigue ganando sobre la raíz", async () => {
    const custom = document.body.appendChild(document.createElement("div"));
    custom.className = "kapi";
    render(
      <KapiPortalRootProvider root={custom}>
        <KapiRoot>
          <ModalOnClick />
        </KapiRoot>
      </KapiPortalRootProvider>
    );
    expect((await openModal()).parentElement).toBe(custom);
    custom.remove();
  });

  it("por defecto embebe: la raíz lleva kapi--embed y mide lo que su contenido", () => {
    render(
      <KapiRoot data-testid="raiz">
        <span>hola</span>
      </KapiRoot>
    );
    const raiz = screen.getByTestId("raiz");
    expect(raiz).toHaveClass("kapi");
    expect(raiz).toHaveClass("kapi--embed");
  });

  it("con `fullscreen` lleva kapi--app y no kapi--embed: ocupa la ventana y apila en columna", () => {
    render(
      <KapiRoot fullscreen data-testid="raiz">
        <span>hola</span>
      </KapiRoot>
    );
    const raiz = screen.getByTestId("raiz");
    // `kapi--app` no es decorativa: es la única marca que distingue esta raíz de la de
    // `KapiShell`, que emite la misma clase `kapi` y necesita la fila para el riel.
    expect(raiz).toHaveClass("kapi", "kapi--app");
    expect(raiz).not.toHaveClass("kapi--embed");
  });

  it("sin `fullscreen` no lleva kapi--app", () => {
    render(
      <KapiRoot data-testid="raiz">
        <span>hola</span>
      </KapiRoot>
    );
    expect(screen.getByTestId("raiz")).not.toHaveClass("kapi--app");
  });

  it("`fullscreen` conserva la className de la app", () => {
    render(
      <KapiRoot fullscreen className="mi-app" data-testid="raiz">
        <span>hola</span>
      </KapiRoot>
    );
    expect(screen.getByTestId("raiz")).toHaveClass("mi-app");
  });
});

describe("KapiRoot / KapiShell · defaultThemePreference (2.29.0)", () => {
  afterEach(() => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: false });
    localStorage.clear();
  });

  it("con el SO en oscuro y nada guardado, arranca en claro y no guarda nada", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const { container } = render(
      <>
        <KapiRoot defaultThemePreference="light" data-testid="root" />
        <KapiShell defaultThemePreference="light" data-testid="shell" />
      </>
    );
    expect(container.querySelector('[data-testid="root"]')).toHaveAttribute("data-theme", "light");
    expect(container.querySelector('[data-testid="shell"]')).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("kapi:theme")).toBeNull();
  });

  it("lo que eligió la persona gana", () => {
    localStorage.setItem("kapi:theme", "dark");
    const { container } = render(<KapiRoot defaultThemePreference="light" data-testid="root" />);
    expect(container.querySelector('[data-testid="root"]')).toHaveAttribute("data-theme", "dark");
  });
});
