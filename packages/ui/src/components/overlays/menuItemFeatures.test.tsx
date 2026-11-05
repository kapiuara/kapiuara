import { act, fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextMenu, type KapiMenuItem } from "./KapiContextMenu";
import { KapiMenuButton } from "./KapiMenuButton";

/** Cada caso se prueba en los dos menús que comparten el renderer de ítems. */
const ContextHarness = ({ items, onClose }: { items: KapiMenuItem[]; onClose?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <KapiContextMenu
        open={open}
        x={40}
        y={60}
        items={items}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      />
    </>
  );
};

const ButtonHarness = ({ items }: { items: KapiMenuItem[] }) => (
  <KapiMenuButton label="Abrir" items={items} />
);

const MENUS = [
  ["KapiContextMenu", ContextHarness],
  ["KapiMenuButton", ButtonHarness]
] as const;

describe.each(MENUS)("ítems ricos en %s", (_name, Harness) => {
  const open = async (items: KapiMenuItem[]) => {
    const utils = renderKapi(<Harness items={items} />);
    await utils.user.click(screen.getByRole("button", { name: "Abrir" }));
    return utils;
  };

  it("href dibuja un enlace con rol menuitem; Enter lo activa y el menú se cierra", async () => {
    const onClick = vi.fn((e?: { preventDefault: () => void }) => e?.preventDefault());
    const { user } = await open([{ label: "Perfil", href: "#/perfil", onClick }, { label: "Salir" }]);
    const link = screen.getByRole("menuitem", { name: "Perfil" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "#/perfil");
    expect(link).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0]).toHaveProperty("preventDefault");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("target _blank suma rel seguro y el aviso compartido de pestaña nueva", async () => {
    await open([{ label: "Ayuda", href: "https://example.org", target: "_blank" }]);
    const link = screen.getByRole("menuitem", { name: "Ayuda (se abre en una pestaña nueva)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("un enlace deshabilitado no tiene href", async () => {
    await open([{ label: "A" }, { label: "Perfil", href: "#/perfil", disabled: true }]);
    const link = screen.getByRole("menuitem", { name: "Perfil" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });

  it("shortcut se ve como pista y se anuncia con aria-keyshortcuts", async () => {
    await open([{ label: "Guardar", shortcut: "Control+S" }]);
    const item = screen.getByRole("menuitem", { name: "Guardar" });
    expect(item).toHaveAttribute("aria-keyshortcuts", "Control+S");
    expect(item.querySelector("kbd")).toHaveTextContent("Control+S");
  });

  it("description es una segunda línea que describe el ítem", async () => {
    await open([{ label: "Exportar", description: "CSV con los filtros aplicados" }]);
    const item = screen.getByRole("menuitem", { name: "Exportar" });
    expect(item).toHaveAccessibleDescription("CSV con los filtros aplicados");
  });

  it("checked y type radio usan menuitemcheckbox / menuitemradio con aria-checked", async () => {
    await open([
      { label: "Mostrar archivados", checked: true },
      { sep: true },
      { label: "Lista", type: "radio", checked: true },
      { label: "Grilla", type: "radio", checked: false }
    ]);
    expect(screen.getByRole("menuitemcheckbox", { name: "Mostrar archivados" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByRole("menuitemradio", { name: "Lista" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Grilla" })).toHaveAttribute("aria-checked", "false");
  });

  it("keepOpen deja el menú abierto tras activar el ítem", async () => {
    const onClick = vi.fn();
    const { user } = await open([{ label: "Negrita", checked: false, keepOpen: true, onClick }]);
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Negrita" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("submenú: ArrowRight lo abre con foco en su primer ítem; ArrowLeft vuelve al padre", async () => {
    const onPdf = vi.fn();
    const { user } = await open([
      { label: "Copiar" },
      {
        label: "Exportar",
        items: [
          { label: "CSV", disabled: true },
          { label: "PDF", onClick: onPdf }
        ]
      }
    ]);
    await user.keyboard("{ArrowDown}");
    const parent = screen.getByRole("menuitem", { name: "Exportar" });
    expect(parent).toHaveFocus();
    expect(parent).toHaveAttribute("aria-haspopup", "menu");
    expect(parent).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{ArrowRight}");
    expect(parent).toHaveAttribute("aria-expanded", "true");
    const sub = screen.getByRole("menu", { name: "Exportar" });
    expect(within(sub).getByRole("menuitem", { name: "PDF" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.queryByRole("menu", { name: "Exportar" })).not.toBeInTheDocument();
    expect(parent).toHaveFocus();
    // Enter también abre; activar un ítem del submenú cierra todo el menú.
    await user.keyboard("{Enter}");
    expect(
      within(screen.getByRole("menu", { name: "Exportar" })).getByRole("menuitem", { name: "PDF" })
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onPdf).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByRole("menu")).toHaveLength(0);
  });

  it("Escape dentro del submenú cierra solo el submenú", async () => {
    const { user } = await open([{ label: "Exportar", items: [{ label: "PDF" }] }]);
    await user.keyboard("{ArrowRight}");
    expect(screen.getAllByRole("menu")).toHaveLength(2);
    await user.keyboard("{Escape}");
    expect(screen.getAllByRole("menu")).toHaveLength(1);
    expect(screen.getByRole("menuitem", { name: "Exportar" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryAllByRole("menu")).toHaveLength(0);
  });

  it("el hover abre el submenú tras una pausa corta", async () => {
    vi.useFakeTimers();
    try {
      const { user } = renderKapi(<Harness items={[{ label: "Exportar", items: [{ label: "PDF" }] }]} />, {
        user: { advanceTimers: vi.advanceTimersByTime }
      });
      await user.click(screen.getByRole("button", { name: "Abrir" }));
      fireEvent.mouseEnter(screen.getByRole("menuitem", { name: "Exportar" }));
      expect(screen.getAllByRole("menu")).toHaveLength(1);
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(screen.getAllByRole("menu")).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("label ReactNode con textValue: nombre accesible y typeahead", async () => {
    const { user } = await open([
      { label: "Abrir" },
      { label: <strong>Medicina</strong>, textValue: "Medicina", id: "med" },
      { label: "Música" }
    ]);
    const med = screen.getByRole("menuitem", { name: "Medicina" });
    expect(med).toHaveAttribute("data-menu-id", "med");
    await user.keyboard("me");
    expect(med).toHaveFocus();
    await user.keyboard("{Escape}");
  });

  it("sin violaciones de axe con todos los campos nuevos", async () => {
    const { container } = await open([
      { label: "Perfil", href: "#/perfil", shortcut: "Control+P", description: "Tus datos" },
      { label: "Archivados", checked: true },
      { label: "Exportar", items: [{ label: "PDF" }] }
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("ítems de texto sin los campos nuevos (comportamiento previo)", () => {
  it("se dibujan como <button> sin marca, atajo, enlace ni submenú, y Enter ejecuta y cierra", async () => {
    const onEdit = vi.fn();
    const { user } = renderKapi(
      <KapiMenuButton label="Abrir" items={[{ label: "Editar", onClick: onEdit }]} />
    );
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const item = screen.getByRole("menuitem", { name: "Editar" });
    expect(item.tagName).toBe("BUTTON");
    expect(item.className).toBe("kapi-ctxmenu__item");
    expect(item.innerHTML).toBe("Editar");
    for (const attr of [
      "aria-checked",
      "aria-haspopup",
      "aria-keyshortcuts",
      "aria-describedby",
      "aria-label"
    ])
      expect(item).not.toHaveAttribute(attr);
    await user.keyboard("{Enter}");
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
