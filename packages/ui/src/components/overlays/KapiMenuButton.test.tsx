import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiMenuButton } from "./KapiMenuButton";

const setup = () => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const utils = renderKapi(
    <KapiMenuButton
      label="Acciones"
      items={[
        { header: "Alumno" },
        { label: "Editar", onClick: onEdit },
        { sep: true },
        { label: "Eliminar", onClick: onDelete, tone: "danger" }
      ]}
    />
  );
  return { ...utils, onEdit, onDelete, trigger: screen.getByRole("button", { name: "Acciones" }) };
};

describe("KapiMenuButton (DOM)", () => {
  it("el disparador anuncia el menú y click lo abre con foco en el primer ítem", async () => {
    const { user, trigger } = setup();
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const menu = screen.getByRole("menu");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", menu.id);
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
  });

  it("ArrowDown desde el disparador abre; las flechas saltan separadores y vuelven al inicio", async () => {
    const { user } = setup();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
  });

  it("un ítem disabled anuncia aria-disabled, no se ejecuta ni cierra y las flechas lo saltean", async () => {
    const onArchive = vi.fn();
    const { user } = renderKapi(
      <KapiMenuButton
        label="Acciones"
        items={[
          { label: "Editar" },
          { label: "Archivar", disabled: true, onClick: onArchive },
          { label: "Eliminar" }
        ]}
      />
    );
    await user.click(screen.getByRole("button", { name: "Acciones" }));
    const archive = screen.getByRole("menuitem", { name: "Archivar" });
    expect(archive).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
    await user.click(archive);
    expect(onArchive).not.toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
    // Con el foco en el ítem deshabilitado (el click lo enfoca), Enter y Space tampoco lo ejecutan.
    archive.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onArchive).not.toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("Escape cierra y devuelve el foco al disparador", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("elegir un ítem lo ejecuta, cierra y devuelve el foco", async () => {
    const { user, trigger, onDelete } = setup();
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Eliminar" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("click afuera cierra", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("`current` marca el ítem con aria-current y la clase is-current", async () => {
    const { user } = renderKapi(
      <KapiMenuButton label="Ir a" items={[{ label: "Uno" }, { label: "Dos", current: true }]} />
    );
    await user.click(screen.getByRole("button", { name: "Ir a" }));
    expect(screen.getByRole("menuitem", { name: "Dos" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("menuitem", { name: "Dos" })).toHaveClass("is-current");
    expect(screen.getByRole("menuitem", { name: "Uno" })).not.toHaveAttribute("aria-current");
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, trigger, container } = setup();
    await user.click(trigger);
    expect(await axe(container)).toHaveNoViolations();
  });
});
