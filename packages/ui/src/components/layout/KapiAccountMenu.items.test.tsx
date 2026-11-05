import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiAccountMenu, type KapiAccountMenuProps } from "./KapiAccountMenu";

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

type OwnerProps = Partial<Omit<KapiAccountMenuProps, "open" | "onClose" | "user">>;

const Owner = (props: OwnerProps) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Cuenta
      </button>
      <KapiAccountMenu open={open} onClose={() => setOpen(false)} user={USER} {...props} />
    </>
  );
};

const openMenu = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Cuenta" }));
  return screen.getByRole("menu", { name: "Menú de cuenta" });
};

/** Nombres de los ítems del menú raíz en orden visual (sin los de un submenú abierto). */
const rootItemNames = (menu: HTMLElement): string[] =>
  Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
    .filter((el) => el.closest('[role="menu"]') === menu)
    .map((el) => el.textContent?.trim() ?? "");

describe("KapiAccountMenu: items propios", () => {
  it("sin items ni hideBuiltins dibuja los mismos ítems de siempre", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    const menu = await openMenu(user);
    expect(rootItemNames(menu)).toEqual([
      "Notificaciones",
      "Mi perfil",
      "Configuración",
      "Claro",
      "Oscuro",
      "Sistema",
      "Cerrar sesión"
    ]);
  });

  it("los items van después de Configuración y antes del tema y Cerrar sesión", async () => {
    const items: KapiMenuItem[] = [
      { id: "org", label: "Cambiar organización", icon: <Building2 size={18} /> },
      { label: "Ayuda", href: "/ayuda" }
    ];
    const { user } = renderKapi(<Owner items={items} />, { withTheme: true });
    const menu = await openMenu(user);
    expect(rootItemNames(menu)).toEqual([
      "Notificaciones",
      "Mi perfil",
      "Configuración",
      "Cambiar organización",
      "Ayuda",
      "Claro",
      "Oscuro",
      "Sistema",
      "Cerrar sesión"
    ]);
    expect(screen.getByRole("menuitem", { name: "Cambiar organización" })).toHaveAttribute(
      "data-menu-id",
      "org"
    );
    const link = screen.getByRole("menuitem", { name: "Ayuda" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/ayuda");
  });

  it("click en un item llama a onClick, cierra y devuelve el foco", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<Owner items={[{ label: "Cambiar organización", onClick }]} />, {
      withTheme: true
    });
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Cambiar organización" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("un item con href: onClick recibe el evento y preventDefault deja navegar al router", async () => {
    const onClick = vi.fn((event?: { preventDefault: () => void }) => event?.preventDefault());
    const { user } = renderKapi(<Owner items={[{ label: "Ayuda", href: "/ayuda", onClick }]} />, {
      withTheme: true
    });
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Ayuda" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]?.[0]).toMatchObject({ defaultPrevented: true });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("las flechas llegan a los items y Enter los activa; los deshabilitados se saltean", async () => {
    const onOrg = vi.fn();
    const items: KapiMenuItem[] = [
      { label: "Bloqueado", disabled: true },
      { label: "Cambiar organización", onClick: onOrg }
    ];
    const { user } = renderKapi(<Owner items={items} />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Cambiar organización" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Configuración" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onOrg).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("separadores, encabezados y ítems marcables usan los roles del menú compartido", async () => {
    const items: KapiMenuItem[] = [
      { sep: true },
      { header: "Vista" },
      { label: "Modo compacto", checked: true }
    ];
    const { user } = renderKapi(<Owner items={items} />, { withTheme: true });
    const menu = await openMenu(user);
    expect(within(menu).getByText("Vista")).toHaveAttribute("role", "presentation");
    expect(screen.getByRole("menuitemcheckbox", { name: "Modo compacto" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(within(menu).getAllByRole("separator")).toHaveLength(2);
  });

  it("un submenú abre con ArrowRight, se recorre y ArrowLeft vuelve al ítem", async () => {
    const onPick = vi.fn();
    const items: KapiMenuItem[] = [
      {
        label: "Cambiar organización",
        items: [
          { label: "Facultad de Ingeniería", onClick: () => onPick("fi") },
          { label: "Rectorado", onClick: () => onPick("rec") }
        ]
      }
    ];
    const { user } = renderKapi(<Owner items={items} />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    const parent = screen.getByRole("menuitem", { name: "Cambiar organización" });
    expect(parent).toHaveFocus();
    expect(parent).toHaveAttribute("aria-haspopup", "menu");
    await user.keyboard("{ArrowRight}");
    expect(parent).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Facultad de Ingeniería" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Rectorado" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(parent).toHaveFocus();
    expect(screen.getByRole("menu", { name: "Menú de cuenta" })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledWith("fi");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("hideBuiltins oculta los ítems fijos (y el separador con Cerrar sesión)", async () => {
    const { user } = renderKapi(
      <Owner
        hideBuiltins={["notifications", "config", "theme", "logout"]}
        items={[{ label: "Cambiar organización" }]}
      />,
      { withTheme: true }
    );
    const menu = await openMenu(user);
    expect(rootItemNames(menu)).toEqual(["Mi perfil", "Cambiar organización"]);
    expect(screen.queryByRole("group", { name: "Tema" })).not.toBeInTheDocument();
    expect(within(menu).queryByRole("separator")).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveFocus();
  });

  it("los ítems fijos siguen llamando a su callback junto a los items", async () => {
    const onNotifications = vi.fn();
    const onConfig = vi.fn();
    const onLogout = vi.fn();
    const { user } = renderKapi(
      <Owner
        items={[{ label: "Cambiar organización" }]}
        onNotifications={onNotifications}
        onConfig={onConfig}
        onLogout={onLogout}
      />,
      { withTheme: true }
    );
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Notificaciones" }));
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Configuración" }));
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));
    expect(onNotifications).toHaveBeenCalledTimes(1);
    expect(onConfig).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("no tiene violaciones de axe con items propios", async () => {
    const items: KapiMenuItem[] = [
      { label: "Cambiar organización", items: [{ label: "Rectorado" }] },
      { sep: true },
      { label: "Ayuda", href: "/ayuda", description: "Guías y contacto" }
    ];
    const { user, container } = renderKapi(<Owner items={items} />, { withTheme: true });
    await openMenu(user);
    expect(await axe(container)).toHaveNoViolations();
  });
});
