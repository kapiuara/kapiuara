import { screen } from "@testing-library/react";
import { useState } from "react";
import { Settings } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiModal } from "./KapiModal";
import { KapiMenuButton } from "./KapiMenuButton";

const items = [{ label: "Editar" }, { label: "Eliminar" }];

describe("KapiMenuButton: size, disabled, estado controlado, solo ícono y chevron (DOM)", () => {
  it("`size` usa la misma escala que KapiButton", () => {
    renderKapi(<KapiMenuButton label="Acciones" size="sm" items={items} />);
    expect(screen.getByRole("button", { name: "Acciones" })).toHaveClass("kapi-btn--sm");
  });

  it("sin `size` el disparador queda en md (comportamiento previo)", () => {
    renderKapi(<KapiMenuButton label="Acciones" items={items} />);
    const trigger = screen.getByRole("button", { name: "Acciones" });
    expect(trigger).not.toHaveClass("kapi-btn--sm");
    expect(trigger).not.toHaveClass("kapi-btn--lg");
  });

  it("`disabled` deshabilita el disparador y no abre el menú", async () => {
    const { user } = renderKapi(<KapiMenuButton label="Acciones" disabled items={items} />);
    const trigger = screen.getByRole("button", { name: "Acciones" });
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("`defaultOpen` abre sin controlar y avisa los cambios con `onOpenChange`", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapi(
      <KapiMenuButton label="Acciones" defaultOpen onOpenChange={onOpenChange} items={items} />
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("`open` controlado: el clic sólo pide el cambio; el padre decide", async () => {
    const onOpenChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiMenuButton label="Acciones" open={false} onOpenChange={onOpenChange} items={items} />
    );
    await user.click(screen.getByRole("button", { name: "Acciones" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    rerender(<KapiMenuButton label="Acciones" open onOpenChange={onOpenChange} items={items} />);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("elegir un ítem en modo controlado pide cerrar con `onOpenChange(false)`", async () => {
    const Owner = () => {
      const [open, setOpen] = useState(false);
      return <KapiMenuButton label="Acciones" open={open} onOpenChange={setOpen} items={items} />;
    };
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Acciones" }));
    await user.click(screen.getByRole("menuitem", { name: "Editar" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("solo ícono: sin `label`, botón cuadrado nombrado por `aria-label` y sin chevron", async () => {
    const { user, container } = renderKapi(
      <KapiMenuButton icon={<Settings />} aria-label="Opciones" items={items} />
    );
    const trigger = screen.getByRole("button", { name: "Opciones" });
    expect(trigger).toHaveClass("kapi-btn--iconbtn");
    expect(trigger.querySelector(".kapi-menubtn__chevron")).toBeNull();
    await user.click(trigger);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con texto, el chevron se ve por defecto y `chevron={false}` lo oculta", () => {
    renderKapi(
      <>
        <KapiMenuButton label="Con" items={items} />
        <KapiMenuButton label="Sin" chevron={false} items={items} />
      </>
    );
    expect(
      screen.getByRole("button", { name: "Con" }).querySelector(".kapi-menubtn__chevron")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Sin" }).querySelector(".kapi-menubtn__chevron")).toBeNull();
  });

  it("`label={null}` con `icon` dibuja el botón previo: ícono y chevron, no cuadrado", () => {
    renderKapi(<KapiMenuButton label={null} icon={<Settings />} aria-label="Más" items={items} />);
    const trigger = screen.getByRole("button", { name: "Más" });
    expect(trigger.querySelector(".kapi-menubtn__chevron")).not.toBeNull();
    expect(trigger).not.toHaveClass("kapi-btn--iconbtn");
  });

  it("sin `label` ni `icon` (uso previo con `label={null}`) mantiene el chevron como único contenido", () => {
    renderKapi(<KapiMenuButton label={null} aria-label="Elegir" items={items} />);
    const trigger = screen.getByRole("button", { name: "Elegir" });
    expect(trigger.querySelector(".kapi-menubtn__chevron")).not.toBeNull();
    expect(trigger).not.toHaveClass("kapi-btn--iconbtn");
  });
});

describe("KapiMenuButton: Escape por la pila compartida (DOM)", () => {
  it("Escape con el foco en el menú se consume en la capa: no llega al documento ni a la ventana", async () => {
    const seen: boolean[] = [];
    const spy = (event: KeyboardEvent) => {
      if (event.key === "Escape") seen.push(event.defaultPrevented);
    };
    window.addEventListener("keydown", spy);
    try {
      const { user } = renderKapi(<KapiMenuButton label="Acciones" items={items} />);
      await user.click(screen.getByRole("button", { name: "Acciones" }));
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(seen).toEqual([]);
    } finally {
      window.removeEventListener("keydown", spy);
    }
  });

  it("dentro de un modal, Escape cierra sólo el menú; el segundo cierra el modal", async () => {
    const MenuInModal = () => {
      const [modal, setModal] = useState(true);
      return (
        <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
          <KapiMenuButton label="Acciones" items={items} />
        </KapiModal>
      );
    };
    const { user } = renderKapi(<MenuInModal />);
    const trigger = screen.getByRole("button", { name: "Acciones" });
    await user.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("KapiMenuButton: ranura del disparador y chevron (huecos de la migración del Portal)", () => {
  it("`triggerClassName` llega al <button> disparador, no a la raíz", () => {
    const { container } = renderKapi(
      <KapiMenuButton label="Acciones" className="mi-raiz" triggerClassName="mi-boton" items={items} />
    );
    const trigger = screen.getByRole("button", { name: "Acciones" });
    expect(trigger).toHaveClass("kapi-btn", "mi-boton");
    expect(trigger).not.toHaveClass("mi-raiz");
    expect(container.querySelector(".mi-raiz")).not.toHaveClass("mi-boton");
  });

  it("sin `triggerClassName` el disparador conserva sus clases de siempre", () => {
    renderKapi(<KapiMenuButton label="Acciones" className="mi-raiz" items={items} />);
    const trigger = screen.getByRole("button", { name: "Acciones" });
    expect(trigger).toHaveClass("kapi-btn");
    expect(trigger).not.toHaveClass("mi-raiz");
  });

  it("el chevron usa los defaults de lucide (16 / trazo 2), como los demás chevrons de navegación", () => {
    const { container } = renderKapi(<KapiMenuButton label="Acciones" items={items} />);
    const chevron = container.querySelector(".kapi-menubtn__chevron")!;
    expect(chevron).toHaveAttribute("width", "16");
    expect(chevron).toHaveAttribute("height", "16");
    expect(chevron).toHaveAttribute("stroke-width", "2");
  });
});
