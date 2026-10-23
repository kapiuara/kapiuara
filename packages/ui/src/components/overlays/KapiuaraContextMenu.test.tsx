import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraContextMenu, type KapiuaraMenuItem } from "./KapiuaraContextMenu";

const Harness = ({ onEdit, onDelete }: { onEdit?: () => void; onDelete?: () => void }) => {
  const [open, setOpen] = useState(false);
  const items: KapiuaraMenuItem[] = [
    { header: "Alumno" },
    { label: "Editar", onClick: onEdit },
    { label: "Duplicar" },
    { sep: true },
    { label: "Eliminar", danger: true, onClick: onDelete }
  ];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Opciones
      </button>
      <KapiuaraContextMenu open={open} x={40} y={60} items={items} onClose={() => setOpen(false)} />
    </>
  );
};

const openMenu = async (user: ReturnType<typeof renderKapiuara>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Opciones" }));
  return screen.getByRole("menu");
};

describe("KapiuaraContextMenu (DOM)", () => {
  it("open={false} no renderiza nada", () => {
    const { container } = renderKapiuara(
      <KapiuaraContextMenu open={false} x={0} y={0} items={[{ label: "A" }]} onClose={() => {}} />
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(container.querySelector(".kapiuara-ctxmenu__backdrop")).toBeNull();
  });

  it("al montar enfoca el primer ítem accionable (saltea header y separador)", async () => {
    const { user } = renderKapiuara(<Harness />);
    await openMenu(user);
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual([
      "Editar",
      "Duplicar",
      "Eliminar"
    ]);
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("flechas recorren con vuelta; Home/End a los extremos", async () => {
    const { user } = renderKapiuara(<Harness />);
    await openMenu(user);
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
  });

  it("Enter ejecuta la acción, cierra y el foco vuelve a donde estaba", async () => {
    const onDelete = vi.fn();
    const { user } = renderKapiuara(<Harness onDelete={onDelete} />);
    await openMenu(user);
    await user.keyboard("{End}{Enter}");
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Opciones" })).toHaveFocus();
  });

  it("Escape cierra y devuelve el foco", async () => {
    const onEdit = vi.fn();
    const { user } = renderKapiuara(<Harness onEdit={onEdit} />);
    await openMenu(user);
    await user.keyboard("{Escape}");
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Opciones" })).toHaveFocus();
  });

  it("mousedown o click derecho en el fondo cierran", async () => {
    const onClose = vi.fn();
    const { container, rerender } = renderKapiuara(
      <KapiuaraContextMenu open x={0} y={0} items={[{ label: "A" }]} onClose={onClose} />
    );
    fireEvent.mouseDown(container.querySelector(".kapiuara-ctxmenu__backdrop")!);
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<KapiuaraContextMenu open x={0} y={0} items={[{ label: "A" }]} onClose={onClose} />);
    const prevented = !fireEvent.contextMenu(container.querySelector(".kapiuara-ctxmenu__backdrop")!);
    expect(prevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("un ítem disabled se ve atenuado, anuncia aria-disabled, no se ejecuta y las flechas lo saltean", async () => {
    const onArchive = vi.fn();
    const onClose = vi.fn();
    const items: KapiuaraMenuItem[] = [
      { label: "Editar" },
      { label: "Archivar", disabled: true, onClick: onArchive },
      { label: "Eliminar" }
    ];
    const { user, container } = renderKapiuara(
      <KapiuaraContextMenu open x={0} y={0} items={items} onClose={onClose} />
    );
    const archive = screen.getByRole("menuitem", { name: "Archivar" });
    expect(archive).toHaveAttribute("aria-disabled", "true");
    expect(archive).toHaveClass("is-disabled");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    await user.click(archive);
    archive.focus();
    await user.keyboard("{Enter}");
    expect(onArchive).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    await openMenu(user);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el menú tiene nombre accesible por defecto y acepta aria-label y labels", () => {
    const items: KapiuaraMenuItem[] = [{ label: "Editar" }];
    const { rerender } = renderKapiuara(
      <KapiuaraContextMenu open x={0} y={0} items={items} onClose={() => {}} />
    );
    expect(screen.getByRole("menu", { name: "Menú contextual" })).toBeInTheDocument();
    rerender(
      <KapiuaraContextMenu open x={0} y={0} items={items} onClose={() => {}} aria-label="Acciones de fila" />
    );
    expect(screen.getByRole("menu", { name: "Acciones de fila" })).toBeInTheDocument();
  });

  it("dos ítems con la misma etiqueta no chocan de key y cada uno actúa por su cuenta", async () => {
    // Con `key={label}` React avisa de keys duplicadas y puede reusar el nodo equivocado.
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const first = vi.fn();
    const second = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraContextMenu
        open
        x={0}
        y={0}
        items={[{ label: "Ver", onClick: first }, { sep: true }, { label: "Ver", onClick: second }]}
        onClose={() => {}}
      />
    );
    const rows = screen.getAllByRole("menuitem", { name: "Ver" });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(rows[1]).toHaveFocus();
    await user.click(rows[1]!);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(error.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    error.mockRestore();
  });
});
