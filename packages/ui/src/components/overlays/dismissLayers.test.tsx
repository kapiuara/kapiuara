import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccountMenu } from "../layout/KapiAccountMenu";
import { KapiTable } from "../data/KapiTable";
import { KapiContextMenu, type KapiMenuItem } from "./KapiContextMenu";
import { KapiModal } from "./KapiModal";

/* S12: ContextMenu, el panel «Columnas» de KapiTable y KapiAccountMenu descartan con la pila compartida
   (`useDismiss`) y devuelven el foco con `useFocusReturn`. Dentro de un KapiModal, Escape cierra solo la
   capa de arriba aunque el foco ya no esté en ella; el clic afuera (el backdrop) cierra la capa y no el
   modal; Escape o elegir devuelve el foco al disparador. */

const items: KapiMenuItem[] = [{ label: "Editar" }, { label: "Duplicar" }];

const ContextMenuInModal = () => {
  const [modal, setModal] = useState(true);
  const [menu, setMenu] = useState(false);
  return (
    <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
      <button type="button" onClick={() => setMenu(true)}>
        Opciones
      </button>
      <button type="button">Otro</button>
      <KapiContextMenu open={menu} x={40} y={60} items={items} onClose={() => setMenu(false)} />
    </KapiModal>
  );
};

type Row = { id: number; name: string; city: string };
const rows: Row[] = [
  { id: 1, name: "Ana", city: "Paraná" },
  { id: 2, name: "Beto", city: "Concordia" }
];

const TableInModal = () => {
  const [modal, setModal] = useState(true);
  return (
    <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
      <button type="button">Otro</button>
      <KapiTable
        columns={[
          { key: "name", label: "Nombre" },
          { key: "city", label: "Ciudad" }
        ]}
        rows={rows}
        columnToggle
      />
    </KapiModal>
  );
};

const AccountInModal = () => {
  const [modal, setModal] = useState(true);
  const [menu, setMenu] = useState(false);
  return (
    <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
      <button type="button" onClick={() => setMenu(true)}>
        Cuenta
      </button>
      <button type="button">Otro</button>
      <KapiAccountMenu
        open={menu}
        onClose={() => setMenu(false)}
        user={{ name: "Ana Pérez", email: "a@b.c" }}
      />
    </KapiModal>
  );
};

const modalOpen = () => screen.queryByRole("dialog", { name: "Editar alumno" });

describe("KapiContextMenu dentro de un modal (DOM)", () => {
  it("Escape con el foco en el menú cierra solo el menú y el foco vuelve al disparador", async () => {
    const { user } = renderKapi(<ContextMenuInModal />);
    const trigger = screen.getByRole("button", { name: "Opciones" });
    await user.click(trigger);
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(modalOpen()).not.toBeInTheDocument();
  });

  it("Escape con el foco fuera del menú (en el modal) cierra solo el menú", async () => {
    const { user } = renderKapi(<ContextMenuInModal />);
    await user.click(screen.getByRole("button", { name: "Opciones" }));
    const other = screen.getByRole("button", { name: "Otro" });
    act(() => other.focus());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
    // El foco no se había perdido: queda donde estaba.
    expect(other).toHaveFocus();
  });

  it("clic afuera (backdrop) cierra el menú y no el modal", async () => {
    const { user } = renderKapi(<ContextMenuInModal />);
    const trigger = screen.getByRole("button", { name: "Opciones" });
    await user.click(trigger);
    fireEvent.mouseDown(document.querySelector(".kapi-ctxmenu__backdrop")!);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe("Panel «Columnas» de KapiTable dentro de un modal (DOM)", () => {
  it("Escape con el foco en el panel cierra solo el panel y el foco vuelve al botón", async () => {
    const { user } = renderKapi(<TableInModal />);
    const button = screen.getByRole("button", { name: "Columnas" });
    await user.click(button);
    expect(screen.getByRole("listbox", { name: "Columnas" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Columnas" })).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
    expect(button).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(modalOpen()).not.toBeInTheDocument();
  });

  it("Escape con el foco fuera del panel (en el modal) cierra solo el panel", async () => {
    const { user } = renderKapi(<TableInModal />);
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    act(() => screen.getByRole("button", { name: "Otro" }).focus());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Columnas" })).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
  });

  it("clic afuera (backdrop) cierra el panel y no el modal", async () => {
    const { user } = renderKapi(<TableInModal />);
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    await user.click(document.querySelector<HTMLElement>(".kapi-dropdown__backdrop")!);
    expect(screen.queryByRole("dialog", { name: "Columnas" })).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
  });
});

describe("KapiAccountMenu dentro de un modal (DOM)", () => {
  it("Escape con el foco en el menú cierra solo el menú y el foco vuelve al disparador", async () => {
    const { user } = renderKapi(<AccountInModal />);
    const trigger = screen.getByRole("button", { name: "Cuenta" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("Escape con el foco fuera del menú (en el modal) cierra solo el menú", async () => {
    const { user } = renderKapi(<AccountInModal />);
    await user.click(screen.getByRole("button", { name: "Cuenta" }));
    act(() => screen.getByRole("button", { name: "Otro" }).focus());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
  });

  it("clic afuera (backdrop) cierra el menú y no el modal", async () => {
    const { user } = renderKapi(<AccountInModal />);
    await user.click(screen.getByRole("button", { name: "Cuenta" }));
    await user.click(document.querySelector<HTMLElement>(".kapi-acct__backdrop")!);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(modalOpen()).toBeInTheDocument();
  });

  it("elegir una acción cierra y devuelve el foco al disparador", async () => {
    const { user } = renderKapi(<AccountInModal />);
    const trigger = screen.getByRole("button", { name: "Cuenta" });
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
