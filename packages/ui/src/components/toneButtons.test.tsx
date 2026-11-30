import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { resolveButtonLook } from "./tone";
import { buttonClasses, KapiButton } from "./inputs/KapiButton";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiContextMenu } from "./overlays/KapiContextMenu";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { menuItemClass } from "./overlays/menuList";
import { KapiTable } from "./data/KapiTable";

/* Botones, ítems de menú y acciones de tabla: el color va en `tone` y la forma en `variant`. */

describe("resolveButtonLook", () => {
  it("sin nada: neutral sólido; la forma sola toma neutral salvo `tonal` (primary)", () => {
    expect(resolveButtonLook(undefined, undefined)).toEqual({ tone: "neutral", appearance: "solid" });
    expect(resolveButtonLook(undefined, "outline")).toEqual({ tone: "neutral", appearance: "outline" });
    expect(resolveButtonLook(undefined, "ghost")).toEqual({ tone: "neutral", appearance: "ghost" });
    expect(resolveButtonLook(undefined, "tonal")).toEqual({ tone: "primary", appearance: "tonal" });
    expect(resolveButtonLook("danger", undefined)).toEqual({ tone: "danger", appearance: "solid" });
  });
});

describe("buttonClasses: tone + variant", () => {
  it("las combinaciones nuevas tienen su clase (todo tono en toda forma)", () => {
    expect(buttonClasses({ tone: "info", variant: "outline" })).toBe(
      "kapi-btn kapi-btn--outline-info kapi-btn--md"
    );
    expect(buttonClasses({ tone: "info", variant: "tonal" })).toBe(
      "kapi-btn kapi-btn--tonal-info kapi-btn--md"
    );
    expect(buttonClasses({ tone: "neutral", variant: "tonal" })).toBe(
      "kapi-btn kapi-btn--tonal-neutral kapi-btn--md"
    );
    expect(buttonClasses({ tone: "danger", variant: "ghost" })).toBe(
      "kapi-btn kapi-btn--ghost-danger kapi-btn--md"
    );
    // Neutral no tiene relleno: `solid` y `outline` son el botón por defecto (borde + card).
    expect(buttonClasses({ tone: "neutral", variant: "outline" })).toBe("kapi-btn kapi-btn--md");
  });
});

describe("KapiButton (DOM): tone + variant", () => {
  it('tone="danger" variant="outline" dibuja la clase combinada', () => {
    renderKapi(
      <KapiButton tone="danger" variant="outline">
        nuevo
      </KapiButton>
    );
    expect(screen.getByRole("button", { name: "nuevo" }).className).toBe(
      "kapi-btn kapi-btn--outline-danger kapi-btn--md"
    );
  });

  it("tone solo y la forma sola dibujan su clase", () => {
    renderKapi(
      <>
        <KapiButton tone="primary">p</KapiButton>
        <KapiButton tone="success" variant="tonal">
          ts
        </KapiButton>
        <KapiButton variant="ghost">g</KapiButton>
      </>
    );
    expect(screen.getByRole("button", { name: "p" })).toHaveClass("kapi-btn--primary");
    expect(screen.getByRole("button", { name: "ts" })).toHaveClass("kapi-btn--tonal-success");
    expect(screen.getByRole("button", { name: "g" })).toHaveClass("kapi-btn--ghost");
  });
});

describe("KapiMenuButton: el disparador acepta tone + variant", () => {
  it('tone="primary" variant="tonal" dibuja el disparador tonal', () => {
    renderKapi(<KapiMenuButton label="Nuevo" tone="primary" variant="tonal" items={[{ label: "A" }]} />);
    expect(screen.getByRole("button", { name: "Nuevo" })).toHaveClass("kapi-btn--tonal-primary");
  });

  it("sin tone ni variant sigue siendo el botón por defecto; ghost sigue igual", () => {
    renderKapi(
      <>
        <KapiMenuButton label="Def" items={[{ label: "A" }]} />
        <KapiMenuButton label="Gh" variant="ghost" items={[{ label: "A" }]} />
      </>
    );
    expect(screen.getByRole("button", { name: "Def" }).className).toBe("kapi-btn kapi-btn--md");
    expect(screen.getByRole("button", { name: "Gh" }).className).toBe(
      "kapi-btn kapi-btn--ghost kapi-btn--md"
    );
  });
});

describe("KapiConfirm: el botón de confirmar no cambia", () => {
  it("danger dibuja el botón danger; question el primary", () => {
    renderKapi(
      <>
        <KapiConfirm open tone="danger" title="Borrar" onConfirm={() => {}} onClose={() => {}} />
      </>
    );
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveClass("kapi-btn--danger");
  });

  it("question (default) dibuja el primary", () => {
    renderKapi(<KapiConfirm open title="¿Seguro?" onConfirm={() => {}} onClose={() => {}} />);
    expect(screen.getByRole("button", { name: "Sí" })).toHaveClass("kapi-btn--primary");
  });
});

describe("ítems de menú: tone en vez de danger", () => {
  it('menuItemClass: tone="danger" marca el ítem', () => {
    expect(menuItemClass({ tone: "danger" })).toBe("kapi-ctxmenu__item is-danger");
    expect(menuItemClass({})).toBe("kapi-ctxmenu__item");
  });

  it('KapiContextMenu: tone="danger" dibuja el ítem de peligro', () => {
    renderKapi(
      <KapiContextMenu
        open
        x={10}
        y={10}
        onClose={() => {}}
        items={[{ label: "Nuevo", tone: "danger" }, { label: "Neutro" }]}
      />
    );
    const nuevo = screen.getByRole("menuitem", { name: "Nuevo" });
    expect(nuevo).toHaveClass("is-danger");
    expect(screen.getByRole("menuitem", { name: "Neutro" })).not.toHaveClass("is-danger");
  });

  it('KapiTable toolbarActions: ítem con tone="danger" se ve de peligro', async () => {
    const { user } = renderKapi(
      <KapiTable
        columns={[{ key: "name", label: "Nombre" }]}
        rows={[{ id: 1, name: "Ana" }]}
        toolbarActions={[
          {
            id: "more",
            label: "Más",
            items: [
              { id: "a", label: "Nuevo", tone: "danger", onAction: vi.fn() },
              { id: "c", label: "Neutro", onAction: vi.fn() }
            ]
          }
        ]}
      />
    );
    await user.click(screen.getByRole("button", { name: "Más" }));
    const menu = screen.getByRole("menu", { name: "Más" });
    const nuevo = within(menu).getByRole("menuitem", { name: "Nuevo" });
    expect(nuevo).toHaveClass("is-danger");
    expect(within(menu).getByRole("menuitem", { name: "Neutro" })).not.toHaveClass("is-danger");
  });
});
