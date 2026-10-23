import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraAccountMenu } from "./KapiuaraAccountMenu";

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

const Owner = ({ onProfile }: { onProfile?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Cuenta
      </button>
      <button type="button">Otro</button>
      <KapiuaraAccountMenu open={open} onClose={() => setOpen(false)} user={USER} onProfile={onProfile} />
    </>
  );
};

const openMenu = async (user: ReturnType<typeof renderKapiuara>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Cuenta" }));
  return screen.getByRole("menu", { name: "Menú de cuenta" });
};

describe("KapiuaraAccountMenu (DOM)", () => {
  it("al abrir enfoca el primer ítem; los ítems salen del orden de tabulación", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    expect(screen.getByRole("menuitem", { name: "Notificaciones" })).toHaveFocus();
    expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveAttribute("tabindex", "-1");
  });

  it("flechas (con vuelta), Home y End recorren todos los ítems", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Cerrar sesión" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Notificaciones" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Cerrar sesión" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Notificaciones" })).toHaveFocus();
  });

  it("tema y fuente son menuitemradio agrupados con aria-checked", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    const group = screen.getByRole("group", { name: "Tema" });
    expect(group).toBeInTheDocument();
    const dark = screen.getByRole("menuitemradio", { name: "Oscuro" });
    await user.click(dark);
    expect(dark).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Claro" })).toHaveAttribute("aria-checked", "false");
  });

  it("Escape cierra y devuelve el foco al disparador", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("elegir un ítem lo ejecuta, cierra y devuelve el foco", async () => {
    const onProfile = vi.fn();
    const { user } = renderKapiuara(<Owner onProfile={onProfile} />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onProfile).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("Tab cierra el menú", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Tab cierra y el foco sigue desde el disparador, no cae en body", async () => {
    const { user } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("button", { name: "Otro" })).toHaveFocus();
  });

  it("no tiene violaciones de axe", async () => {
    const { user, container } = renderKapiuara(<Owner />, { withTheme: true });
    await openMenu(user);
    expect(await axe(container)).toHaveNoViolations();
  });
});
