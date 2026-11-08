import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiCloseReason } from "../closeReason";
import { KapiAccountMenu } from "./KapiAccountMenu";

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

const Owner = ({
  onProfile,
  onReason
}: {
  onProfile?: () => void;
  onReason?: (reason: KapiCloseReason) => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Cuenta
      </button>
      <button type="button">Otro</button>
      <KapiAccountMenu
        open={open}
        onClose={(reason) => {
          onReason?.(reason);
          setOpen(false);
        }}
        user={USER}
        onProfile={onProfile}
      />
    </>
  );
};

const openMenu = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Cuenta" }));
  return screen.getByRole("menu", { name: "Menú de cuenta" });
};

describe("KapiAccountMenu (DOM)", () => {
  it("al abrir enfoca el primer ítem; los ítems salen del orden de tabulación", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    expect(screen.getByRole("menuitem", { name: "Notificaciones" })).toHaveFocus();
    expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveAttribute("tabindex", "-1");
  });

  it("flechas (con vuelta), Home y End recorren todos los ítems", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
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

  it("el tema es menuitemradio agrupado con aria-checked", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    const group = screen.getByRole("group", { name: "Tema" });
    expect(group).toBeInTheDocument();
    const dark = screen.getByRole("menuitemradio", { name: "Oscuro" });
    await user.click(dark);
    expect(dark).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menuitemradio", { name: "Claro" })).toHaveAttribute("aria-checked", "false");
  });

  it("no ofrece elegir fuente: la librería usa solo Roboto", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    expect(screen.queryByRole("group", { name: "Fuente" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitemradio", { name: "Roboto" })).not.toBeInTheDocument();
  });

  it("Escape cierra y devuelve el foco al disparador", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("elegir un ítem lo ejecuta, cierra y devuelve el foco", async () => {
    const onProfile = vi.fn();
    const { user } = renderKapi(<Owner onProfile={onProfile} />, { withTheme: true });
    await openMenu(user);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onProfile).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("Tab cierra el menú", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Tab cierra y el foco sigue desde el disparador, no cae en body", async () => {
    const { user } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("button", { name: "Otro" })).toHaveFocus();
  });

  it("cada camino de cierre reporta su razón (y elegir no es un Escape)", async () => {
    // Toda acción del menú cerraba con `escape`, el default del helper interno: elegir «Mi perfil»
    // llegaba al consumidor igual que un Escape accidental, cuando `item-selected` ya existía en el
    // vocabulario y es lo que usa KapiContextMenu. El escáner de convenciones no lo caza —el
    // archivo reenvía razones en otros caminos—, así que la cobertura es ésta.
    const onReason = vi.fn();

    const a = renderKapi(<Owner onProfile={() => {}} onReason={onReason} />, { withTheme: true });
    await openMenu(a.user);
    await a.user.keyboard("{ArrowDown}{Enter}");
    expect(onReason).toHaveBeenLastCalledWith("item-selected");
    a.unmount();

    const b = renderKapi(<Owner onReason={onReason} />, { withTheme: true });
    await openMenu(b.user);
    await b.user.keyboard("{Escape}");
    expect(onReason).toHaveBeenLastCalledWith("escape");
    b.unmount();

    // Tab no es una tecla de descarte: el foco se fue del menú, como un clic afuera.
    const c = renderKapi(<Owner onReason={onReason} />, { withTheme: true });
    await openMenu(c.user);
    await c.user.tab();
    expect(onReason).toHaveBeenLastCalledWith("outside");
  });

  it("un ítem de `items` también cierra con `item-selected`", async () => {
    // Las acciones propias y los ítems del consumidor cierran por caminos distintos (`act` y
    // `onCustomActivate`): el test de arriba sólo pasaba por el primero, así que cambiarle la razón
    // al segundo no ponía nada en rojo.
    const onReason = vi.fn();
    const onClick = vi.fn();
    const ConItems = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiAccountMenu
          open={open}
          onClose={(reason) => {
            onReason(reason);
            setOpen(false);
          }}
          user={USER}
          items={[{ label: "Mis trámites", onClick }]}
        />
      );
    };
    const { user } = renderKapi(<ConItems />, { withTheme: true });
    await user.click(screen.getByRole("menuitem", { name: "Mis trámites" }));
    expect(onClick).toHaveBeenCalled();
    expect(onReason).toHaveBeenLastCalledWith("item-selected");
  });

  it("Tab con un submenú abierto cierra UNA vez, con `outside`", async () => {
    // Con un submenú abierto hay dos handlers de teclado en la cadena (el del submenú y el del menú
    // raíz), así que acá lo que importa es que el consumidor reciba UN pedido de cierre y no dos.
    // Medido: llega uno. Ojo, esto NO cubre el `onClose` de la fila (`MenuEntry`): mutar esa línea
    // no pone nada en rojo porque el Tab lo atiende el keydown raíz antes, así que ese callback no
    // se alcanza por este camino. El test prueba el comportamiento, no esa línea.
    const onReason = vi.fn();
    const ConSubmenu = () => {
      const [open, setOpen] = useState(true);
      return (
        <>
          <KapiAccountMenu
            open={open}
            onClose={(reason) => {
              onReason(reason);
              setOpen(false);
            }}
            user={USER}
            items={[{ label: "Exportar", items: [{ label: "CSV" }, { label: "PDF" }] }]}
          />
          <button type="button">Otro</button>
        </>
      );
    };
    const { user } = renderKapi(<ConSubmenu />, { withTheme: true });
    await user.click(screen.getByRole("menuitem", { name: "Exportar" }));
    expect(await screen.findByRole("menuitem", { name: "CSV" })).toBeInTheDocument();
    await user.tab();
    expect(onReason.mock.calls).toEqual([["outside"]]);
  });

  it("no tiene violaciones de axe", async () => {
    const { user, container } = renderKapi(<Owner />, { withTheme: true });
    await openMenu(user);
    expect(await axe(container)).toHaveNoViolations();
  });
});
