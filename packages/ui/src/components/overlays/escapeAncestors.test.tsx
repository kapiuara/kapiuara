import { act, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { useRef, useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "../data/KapiTable";
import { KapiAnnotation } from "../display/KapiAnnotation";
import { KapiFab } from "../feedback/KapiFab";
import { KapiAccountMenu } from "../layout/KapiAccountMenu";
import { KapiNotificationBell } from "../layout/KapiNotificationBell";
import { KapiContextMenu, type KapiMenuItem } from "./KapiContextMenu";
import { KapiMenuButton } from "./KapiMenuButton";
import { KapiModal } from "./KapiModal";
import { KapiPopover } from "./KapiPopover";
import { KapiShapeSheet } from "./KapiShapeSheet";

/* Escape con el foco dentro de una capa abierta (la de arriba de la pila de `useDismiss`) cierra solo
   esa capa y se consume ahí: no llega a los `onKeyDown` React de la app que envuelven la capa ni al
   documento (un panel de la app que cierra con Escape no se cierra junto con el menú). */

const items: KapiMenuItem[] = [{ label: "Editar" }, { label: "Duplicar" }];

const ancestorSpy = vi.fn();
const documentSpy = vi.fn();
const onDocumentKey = (event: KeyboardEvent) => {
  if (event.key === "Escape") documentSpy();
};

beforeEach(() => {
  ancestorSpy.mockClear();
  documentSpy.mockClear();
  document.addEventListener("keydown", onDocumentKey);
});
afterEach(() => document.removeEventListener("keydown", onDocumentKey));

/** Panel de la app que cierra con Escape: envuelve la capa en el árbol React. */
const AppPanel = ({ children }: { children: ReactNode }) => (
  <div
    onKeyDown={(e) => {
      if (e.key === "Escape") ancestorSpy();
    }}
  >
    {children}
  </div>
);

const ContextMenuFixture = () => {
  const [open, setOpen] = useState(true);
  return <KapiContextMenu open={open} x={40} y={60} items={items} onClose={() => setOpen(false)} />;
};

const AccountFixture = () => {
  const [open, setOpen] = useState(true);
  return (
    <KapiAccountMenu
      open={open}
      onClose={() => setOpen(false)}
      user={{ name: "Ana Pérez", email: "a@b.c" }}
    />
  );
};

const PopoverFixture = () => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={anchorRef} type="button" onClick={() => setOpen(true)}>
        Filtros
      </button>
      <KapiPopover
        aria-label="Panel de filtros"
        open={open}
        anchorRef={anchorRef}
        onClose={() => setOpen(false)}
      >
        <input aria-label="Buscar" />
      </KapiPopover>
    </>
  );
};

type Case = {
  name: string;
  ui: ReactNode;
  open: (user: UserEvent) => Promise<void>;
  isOpen: () => boolean;
};

const cases: Case[] = [
  {
    name: "KapiContextMenu",
    ui: <ContextMenuFixture />,
    open: async () => {
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus());
    },
    isOpen: () => screen.queryByRole("menu") !== null
  },
  {
    name: "KapiAccountMenu",
    ui: <AccountFixture />,
    open: async () => {
      await waitFor(() =>
        expect(screen.getByRole("menu")).toContainElement(document.activeElement as HTMLElement)
      );
    },
    isOpen: () => screen.queryByRole("menu") !== null
  },
  {
    name: "panel «Columnas» de KapiTable",
    ui: (
      <KapiTable
        columns={[
          { key: "name", label: "Nombre" },
          { key: "city", label: "Ciudad" }
        ]}
        rows={[{ id: 1, name: "Ana", city: "Paraná" }]}
        columnToggle
      />
    ),
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: "Columnas" }));
      expect(screen.getByRole("listbox", { name: "Columnas" })).toHaveFocus();
    },
    isOpen: () => screen.queryByRole("dialog", { name: "Columnas" }) !== null
  },
  {
    name: "KapiMenuButton",
    ui: <KapiMenuButton label="Acciones" items={items} />,
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: "Acciones" }));
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus());
    },
    isOpen: () => screen.queryByRole("menu") !== null
  },
  {
    name: "KapiPopover",
    ui: <PopoverFixture />,
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: "Filtros" }));
      await user.click(screen.getByRole("textbox", { name: "Buscar" }));
    },
    isOpen: () => screen.queryByRole("dialog", { name: "Panel de filtros" }) !== null
  },
  {
    name: "KapiNotificationBell",
    ui: <KapiNotificationBell items={[{ id: "a", title: "Nueva solicitud", date: new Date(2026, 0, 1) }]} />,
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: /Notificaciones/ }));
      await waitFor(() =>
        expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement)
      );
    },
    isOpen: () => screen.queryByRole("dialog") !== null
  },
  {
    name: "KapiFab con panel",
    ui: (
      <KapiFab
        label="Simular permisos"
        panelTitle="Simular permisos"
        panel={<input aria-label="Usuario" />}
      />
    ),
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: "Simular permisos" }));
      expect(screen.getByRole("textbox", { name: "Usuario" })).toHaveFocus();
    },
    isOpen: () => screen.queryByRole("dialog", { name: "Simular permisos" }) !== null
  },
  {
    name: "KapiShapeSheet",
    ui: (
      <KapiShapeSheet title="Acción rápida" label="Abrir acción rápida">
        <input aria-label="Nombre" />
      </KapiShapeSheet>
    ),
    open: async (user) => {
      await user.click(screen.getByRole("button", { name: "Abrir acción rápida" }));
      await waitFor(() => expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus());
    },
    isOpen: () =>
      screen.getByRole("button", { name: "Abrir acción rápida" }).getAttribute("aria-expanded") === "true"
  },
  {
    name: "KapiAnnotation interactiva",
    ui: (
      <KapiAnnotation data-testid="an" popover={{ body: "Detalle" }} info="x" interactive>
        CUIT
      </KapiAnnotation>
    ),
    open: async () => {
      act(() => screen.getByTestId("an").focus());
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
    },
    isOpen: () => screen.queryByRole("tooltip") !== null
  }
];

describe("Escape dentro de una capa abierta no llega a los ancestros de la app (DOM)", () => {
  it.each(cases)(
    "$name: cierra la capa y no llama al onKeyDown del ancestro",
    async ({ ui, open, isOpen }) => {
      const { user } = renderKapi(<AppPanel>{ui}</AppPanel>);
      await open(user);
      expect(isOpen()).toBe(true);
      await user.keyboard("{Escape}");
      expect(isOpen()).toBe(false);
      expect(ancestorSpy).not.toHaveBeenCalled();
      expect(documentSpy).not.toHaveBeenCalled();
    }
  );

  it("con la capa cerrada, Escape sigue llegando al ancestro", async () => {
    const { user } = renderKapi(
      <AppPanel>
        <KapiMenuButton label="Acciones" items={items} />
      </AppPanel>
    );
    act(() => screen.getByRole("button", { name: "Acciones" }).focus());
    await user.keyboard("{Escape}");
    expect(ancestorSpy).toHaveBeenCalledTimes(1);
  });

  it("KapiContextMenu: Escape en un submenú vuelve al ítem padre sin cerrar el menú ni llegar al ancestro", async () => {
    const withSub: KapiMenuItem[] = [{ label: "Mover", items: [{ label: "Arriba" }, { label: "Abajo" }] }];
    const Fixture = () => {
      const [open, setOpen] = useState(true);
      return <KapiContextMenu open={open} x={40} y={60} items={withSub} onClose={() => setOpen(false)} />;
    };
    const { user } = renderKapi(
      <AppPanel>
        <Fixture />
      </AppPanel>
    );
    const parent = screen.getByRole("menuitem", { name: "Mover" });
    await waitFor(() => expect(parent).toHaveFocus());
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Arriba" })).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(parent).toHaveFocus();
    expect(screen.queryByRole("menuitem", { name: "Arriba" })).not.toBeInTheDocument();
    expect(ancestorSpy).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(ancestorSpy).not.toHaveBeenCalled();
  });

  it("KapiMenuButton dentro de un modal con un ancestro que escucha Escape: primero el menú, después el modal", async () => {
    const MenuInModal = () => {
      const [modal, setModal] = useState(true);
      return (
        <AppPanel>
          <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
            <KapiMenuButton label="Acciones" items={items} />
          </KapiModal>
        </AppPanel>
      );
    };
    const { user } = renderKapi(<MenuInModal />);
    const trigger = screen.getByRole("button", { name: "Acciones" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(ancestorSpy).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
