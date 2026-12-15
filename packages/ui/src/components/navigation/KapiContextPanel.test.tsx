import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextPanel, type KapiContextPanelSection } from "./KapiContextPanel";

const makeSections = (): KapiContextPanelSection[] => [
  {
    id: "nav",
    label: "Secciones",
    items: [
      { id: "legajo", label: "Legajo" },
      { id: "notas", label: "Notas" },
      { id: "baja", label: "Baja", disabled: true }
    ]
  },
  {
    id: "links",
    label: "Otros sistemas",
    items: [
      { id: "campus", label: "Campus", href: "https://campus.example", external: true, newTab: true },
      { id: "ana", label: "Ana Pérez", detail: "Hace 2 min", initials: "AP" }
    ]
  }
];

describe("KapiContextPanel (DOM)", () => {
  it("un ítem con segunda línea conserva su ícono; con iniciales ganan las iniciales", () => {
    renderKapi(
      <KapiContextPanel
        title="Recientes"
        sections={[
          {
            id: "r",
            items: [
              { id: "a", label: "Ana", detail: "Doc. 1", icon: <svg data-testid="icono-a" /> },
              { id: "b", label: "Beto", detail: "Doc. 2", initials: "B", icon: <svg data-testid="icono-b" /> }
            ]
          }
        ]}
      />
    );
    const avatar = screen.getByTestId("icono-a").parentElement;
    expect(avatar).toHaveClass("kapi-ctxrec__av");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: /Ana/ })).toContainElement(avatar);
    expect(screen.queryByTestId("icono-b")).toBeNull();
  });

  it("es un aside nombrado con el ítem activo marcado con aria-current=page", () => {
    renderKapi(<KapiContextPanel title="Alumno" sections={makeSections()} activeId="legajo" />);
    expect(screen.getByRole("complementary", { name: "Panel contextual" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Legajo" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Notas" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Baja" })).toBeDisabled();
  });

  it("activeId es uno para todo el panel: marca solo ese ítem aunque haya varias secciones", () => {
    const { rerender } = renderKapi(
      <KapiContextPanel title="Alumno" sections={makeSections()} activeId="ana" />
    );
    expect(screen.getByRole("button", { name: /Ana Pérez/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Legajo" })).not.toHaveAttribute("aria-current");
    rerender(<KapiContextPanel title="Alumno" sections={makeSections()} activeId="otro" />);
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
  });

  it("onSelect recibe el id; los enlaces son <a> reales con aviso de pestaña nueva", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiContextPanel title="Alumno" sections={makeSections()} onSelect={onSelect} />
    );
    await user.click(screen.getByRole("button", { name: "Notas" }));
    expect(onSelect).toHaveBeenCalledWith("notas");
    await user.click(screen.getByRole("button", { name: /Ana Pérez/ }));
    expect(onSelect).toHaveBeenLastCalledWith("ana");
    const link = screen.getByRole("link", { name: /Campus/ });
    expect(link).toHaveAttribute("href", "https://campus.example");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("el buscador reporta el texto", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextPanel
        title="Alumno"
        sections={makeSections()}
        search={{ placeholder: "Buscar", onChange }}
      />
    );
    await user.type(screen.getByRole("searchbox", { name: "Buscar" }), "n");
    expect(onChange).toHaveBeenCalledWith("n");
  });

  it("plegar/desplegar mantiene el foco en el botón del panel", async () => {
    const onCollapsedChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextPanel
        title="Alumno"
        sections={makeSections()}
        collapsedMode="hidden"
        onCollapsedChange={onCollapsedChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("button", { name: "Legajo" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desplegar panel" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("button", { name: "Plegar panel" })).toHaveFocus();
  });

  it("si el padre controlado rechaza el toggle, un cambio programático posterior no mueve el foco", async () => {
    const ui = (collapsed: boolean) => (
      <>
        <KapiContextPanel
          title="Alumno"
          sections={makeSections()}
          collapsed={collapsed}
          onCollapsedChange={() => {}}
        />
        <input aria-label="Otro campo" />
      </>
    );
    const { user, rerender } = renderKapi(ui(false));
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    const other = screen.getByRole("textbox", { name: "Otro campo" });
    await user.click(other);
    rerender(ui(true));
    expect(screen.getByRole("button", { name: "Desplegar panel" })).not.toHaveFocus();
    expect(other).toHaveFocus();
  });

  it("sin onCollapsedChange/collapsed no ofrece plegar", () => {
    renderKapi(<KapiContextPanel title="Alumno" sections={makeSections()} />);
    expect(screen.queryByRole("button", { name: "Plegar panel" })).not.toBeInTheDocument();
  });

  it("resizable: separador enfocable con valores ARIA que cambia con las flechas", async () => {
    const { user } = renderKapi(
      <KapiContextPanel title="Alumno" sections={makeSections()} resizable minWidth={200} maxWidth={420} />
    );
    const handle = screen.getByRole("separator", { name: "Redimensionar panel" });
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-valuemin", "200");
    expect(handle).toHaveAttribute("aria-valuemax", "420");
    handle.focus();
    // jsdom no mide (offsetWidth = 0): la primera flecha acota al mínimo; desde ahí, cada paso suma/resta.
    await user.keyboard("{ArrowRight}");
    const base = Number(handle.getAttribute("aria-valuenow"));
    await user.keyboard("{ArrowRight}");
    expect(Number(handle.getAttribute("aria-valuenow"))).toBeGreaterThan(base);
    await user.keyboard("{ArrowLeft}");
    expect(Number(handle.getAttribute("aria-valuenow"))).toBe(base);
    fireEvent.keyDown(handle, { key: "Home" });
    expect(Number(handle.getAttribute("aria-valuenow"))).toBe(base);
  });

  it("no tiene violaciones de axe (desplegado con buscador y plegado)", async () => {
    const { container, rerender } = renderKapi(
      <KapiContextPanel
        title="Alumno"
        sections={makeSections()}
        search={{ placeholder: "Buscar" }}
        resizable
        onCollapsedChange={() => {}}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
    rerender(
      <KapiContextPanel title="Alumno" sections={makeSections()} collapsed onCollapsedChange={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
