import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import {
  resolveButtonLook,
  resolveMenuItemTone,
  type KapiButtonAppearance,
  type KapiLegacyButtonVariant,
  type KapiTone
} from "./tone";
import { buttonClasses, KapiButton } from "./inputs/KapiButton";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiContextMenu } from "./overlays/KapiContextMenu";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { menuItemClass } from "./overlays/menuList";
import { KapiTable } from "./data/KapiTable";

/* Botones, ítems de menú y acciones de tabla: el color va en `tone` y la forma en `variant`. Los
   valores combinados viejos (`variant="outline-danger"`) y `danger: true` siguen andando como alias
   deprecados y dibujan las mismas clases. */

/** Cada valor viejo de `variant` → su par canónico `tone` + `variant`. */
const LEGACY: Record<KapiLegacyButtonVariant, { tone: KapiTone; variant: KapiButtonAppearance }> = {
  default: { tone: "neutral", variant: "solid" },
  primary: { tone: "primary", variant: "solid" },
  danger: { tone: "danger", variant: "solid" },
  success: { tone: "success", variant: "solid" },
  warning: { tone: "warning", variant: "solid" },
  info: { tone: "info", variant: "solid" },
  tonal: { tone: "primary", variant: "tonal" },
  ghost: { tone: "neutral", variant: "ghost" },
  "outline-primary": { tone: "primary", variant: "outline" },
  "outline-success": { tone: "success", variant: "outline" },
  "outline-warning": { tone: "warning", variant: "outline" },
  "outline-danger": { tone: "danger", variant: "outline" },
  "tonal-primary": { tone: "primary", variant: "tonal" },
  "tonal-success": { tone: "success", variant: "tonal" },
  "tonal-warning": { tone: "warning", variant: "tonal" },
  "tonal-danger": { tone: "danger", variant: "tonal" }
};

/** Clase modificadora que dibujaba cada valor viejo antes del cambio (`null`: solo `kapi-btn`). */
const LEGACY_CLASS: Record<KapiLegacyButtonVariant, string | null> = {
  default: null,
  primary: "kapi-btn--primary",
  danger: "kapi-btn--danger",
  success: "kapi-btn--success",
  warning: "kapi-btn--warning",
  info: "kapi-btn--info",
  // Era `kapi-btn--tonal`, con las mismas declaraciones que `tonal-primary` (la regla vieja sigue en el CSS).
  tonal: "kapi-btn--tonal-primary",
  ghost: "kapi-btn--ghost",
  "outline-primary": "kapi-btn--outline-primary",
  "outline-success": "kapi-btn--outline-success",
  "outline-warning": "kapi-btn--outline-warning",
  "outline-danger": "kapi-btn--outline-danger",
  "tonal-primary": "kapi-btn--tonal-primary",
  "tonal-success": "kapi-btn--tonal-success",
  "tonal-warning": "kapi-btn--tonal-warning",
  "tonal-danger": "kapi-btn--tonal-danger"
};

const expected = (modifier: string | null) => (modifier ? `kapi-btn ${modifier}` : "kapi-btn");

describe("resolveButtonLook", () => {
  it.each(Object.entries(LEGACY))("el viejo variant=%s se lee como su par canónico", (old, look) => {
    expect(resolveButtonLook(undefined, old as KapiLegacyButtonVariant)).toEqual({
      tone: look.tone,
      appearance: look.variant
    });
  });

  it("sin nada: neutral sólido; la forma sola toma neutral salvo `tonal` (primary, como antes)", () => {
    expect(resolveButtonLook(undefined, undefined)).toEqual({ tone: "neutral", appearance: "solid" });
    expect(resolveButtonLook(undefined, "outline")).toEqual({ tone: "neutral", appearance: "outline" });
    expect(resolveButtonLook(undefined, "ghost")).toEqual({ tone: "neutral", appearance: "ghost" });
    expect(resolveButtonLook(undefined, "tonal")).toEqual({ tone: "primary", appearance: "tonal" });
    expect(resolveButtonLook("danger", undefined)).toEqual({ tone: "danger", appearance: "solid" });
  });

  it("si llegan las dos, el `tone` canónico gana sobre el color del valor viejo", () => {
    expect(resolveButtonLook("success", "outline-danger")).toEqual({
      tone: "success",
      appearance: "outline"
    });
    expect(resolveButtonLook("neutral", "tonal")).toEqual({ tone: "neutral", appearance: "tonal" });
  });
});

describe("buttonClasses: tone + variant", () => {
  it.each(Object.entries(LEGACY))(
    "el viejo variant=%s da las mismas clases que su par canónico",
    (old, look) => {
      const legacy = buttonClasses({ variant: old as KapiLegacyButtonVariant });
      expect(legacy).toBe(expected(LEGACY_CLASS[old as KapiLegacyButtonVariant]));
      expect(buttonClasses({ tone: look.tone, variant: look.variant })).toBe(legacy);
    }
  );

  it("las combinaciones nuevas tienen su clase (todo tono en toda forma)", () => {
    expect(buttonClasses({ tone: "info", variant: "outline" })).toBe("kapi-btn kapi-btn--outline-info");
    expect(buttonClasses({ tone: "info", variant: "tonal" })).toBe("kapi-btn kapi-btn--tonal-info");
    expect(buttonClasses({ tone: "neutral", variant: "tonal" })).toBe("kapi-btn kapi-btn--tonal-neutral");
    expect(buttonClasses({ tone: "danger", variant: "ghost" })).toBe("kapi-btn kapi-btn--ghost-danger");
    // Neutral no tiene relleno: `solid` y `outline` son el botón por defecto (borde + card).
    expect(buttonClasses({ tone: "neutral", variant: "outline" })).toBe("kapi-btn");
  });
});

describe("KapiButton (DOM): tone + variant", () => {
  it('tone="danger" variant="outline" dibuja lo mismo que el viejo variant="outline-danger"', () => {
    renderKapi(
      <>
        <KapiButton tone="danger" variant="outline">
          nuevo
        </KapiButton>
        <KapiButton variant="outline-danger">viejo</KapiButton>
      </>
    );
    const nuevo = screen.getByRole("button", { name: "nuevo" });
    expect(nuevo.className).toBe("kapi-btn kapi-btn--outline-danger");
    expect(screen.getByRole("button", { name: "viejo" }).className).toBe(nuevo.className);
  });

  it("los valores viejos siguen dibujando su clase", () => {
    renderKapi(
      <>
        <KapiButton variant="primary">p</KapiButton>
        <KapiButton variant="tonal-success">ts</KapiButton>
        <KapiButton variant="ghost">g</KapiButton>
      </>
    );
    expect(screen.getByRole("button", { name: "p" })).toHaveClass("kapi-btn--primary");
    expect(screen.getByRole("button", { name: "ts" })).toHaveClass("kapi-btn--tonal-success");
    expect(screen.getByRole("button", { name: "g" })).toHaveClass("kapi-btn--ghost");
  });
});

describe("KapiMenuButton: el disparador acepta tone + variant", () => {
  it('tone="primary" variant="tonal" y el viejo variant="tonal-primary" dibujan el mismo disparador', () => {
    renderKapi(
      <>
        <KapiMenuButton label="Nuevo" tone="primary" variant="tonal" items={[{ label: "A" }]} />
        <KapiMenuButton label="Viejo" variant="tonal-primary" items={[{ label: "A" }]} />
      </>
    );
    const nuevo = screen.getByRole("button", { name: "Nuevo" });
    expect(nuevo).toHaveClass("kapi-btn--tonal-primary");
    expect(screen.getByRole("button", { name: "Viejo" }).className).toBe(nuevo.className);
  });

  it("sin tone ni variant sigue siendo el botón por defecto; ghost sigue igual", () => {
    renderKapi(
      <>
        <KapiMenuButton label="Def" items={[{ label: "A" }]} />
        <KapiMenuButton label="Gh" variant="ghost" items={[{ label: "A" }]} />
      </>
    );
    expect(screen.getByRole("button", { name: "Def" }).className).toBe("kapi-btn");
    expect(screen.getByRole("button", { name: "Gh" }).className).toBe("kapi-btn kapi-btn--ghost");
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
  it("resolveMenuItemTone: gana tone; danger: true es danger; nada es undefined", () => {
    expect(resolveMenuItemTone("danger", undefined)).toBe("danger");
    expect(resolveMenuItemTone(undefined, true)).toBe("danger");
    expect(resolveMenuItemTone(undefined, false)).toBeUndefined();
    expect(resolveMenuItemTone(undefined, undefined)).toBeUndefined();
  });

  it('menuItemClass: tone="danger" da las mismas clases que danger: true', () => {
    expect(menuItemClass({ tone: "danger" })).toBe("kapi-ctxmenu__item is-danger");
    expect(menuItemClass({ danger: true })).toBe(menuItemClass({ tone: "danger" }));
    expect(menuItemClass({})).toBe("kapi-ctxmenu__item");
  });

  it('KapiContextMenu: tone="danger" y danger dibujan el mismo ítem', () => {
    renderKapi(
      <KapiContextMenu
        open
        x={10}
        y={10}
        onClose={() => {}}
        items={[{ label: "Nuevo", tone: "danger" }, { label: "Viejo", danger: true }, { label: "Neutro" }]}
      />
    );
    const nuevo = screen.getByRole("menuitem", { name: "Nuevo" });
    expect(nuevo).toHaveClass("is-danger");
    expect(screen.getByRole("menuitem", { name: "Viejo" }).className).toBe(nuevo.className);
    expect(screen.getByRole("menuitem", { name: "Neutro" })).not.toHaveClass("is-danger");
  });

  it('KapiTable toolbarActions: ítem con tone="danger" y el viejo danger: true se ven igual', async () => {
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
              { id: "b", label: "Viejo", danger: true, onAction: vi.fn() },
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
    expect(within(menu).getByRole("menuitem", { name: "Viejo" }).className).toBe(nuevo.className);
    expect(within(menu).getByRole("menuitem", { name: "Neutro" })).not.toHaveClass("is-danger");
  });
});
