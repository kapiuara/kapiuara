import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraCommandPalette, type KapiuaraCommandGroup } from "./KapiuaraCommandPalette";

const makeGroups = (spies: Record<string, () => void> = {}): KapiuaraCommandGroup[] => [
  {
    id: "nav",
    label: "Ir a",
    commands: [
      { id: "alumnos", label: "Alumnos", onSelect: spies.alumnos ?? (() => {}) },
      { id: "docentes", label: "Docentes", disabled: true, onSelect: spies.docentes ?? (() => {}) }
    ]
  },
  {
    id: "acciones",
    label: "Acciones",
    commands: [
      {
        id: "nuevo",
        label: "Nuevo trámite",
        keywords: ["crear"],
        onSelect: spies.nuevo ?? (() => {})
      },
      { id: "salir", label: "Cerrar sesión", onSelect: spies.salir ?? (() => {}) }
    ]
  }
];

const Harness = ({
  groups = makeGroups(),
  onClose
}: {
  groups?: KapiuaraCommandGroup[];
  onClose?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Buscar
      </button>
      <KapiuaraCommandPalette
        open={open}
        groups={groups}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      />
    </>
  );
};

const combobox = () => screen.getByRole("combobox", { name: "Buscar o ir a…" });
const activeOption = () => {
  const id = combobox().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("KapiuaraCommandPalette (DOM)", () => {
  it("abre un dialog modal con el foco en el combobox y el primer comando activo", async () => {
    const { user } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    const dialog = screen.getByRole("dialog", { name: "Buscar o ir a…" });
    expect(dialog).toHaveAttribute("open");
    expect(combobox()).toHaveFocus();
    expect(combobox()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    expect(activeOption()).toHaveTextContent("Alumnos");
    expect(screen.getByRole("option", { name: "Alumnos" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("group", { name: "Ir a" })).toBeInTheDocument();
  });

  it("flechas saltean los deshabilitados y cruzan grupos; Home/End a los extremos", async () => {
    const { user } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Nuevo trámite");
    expect(screen.getByRole("option", { name: "Docentes" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{End}");
    expect(activeOption()).toHaveTextContent("Cerrar sesión");
    await user.keyboard("{Home}");
    expect(activeOption()).toHaveTextContent("Alumnos");
    expect(combobox()).toHaveFocus();
  });

  it("filtra por texto y keywords; sin resultados muestra el estado vacío", async () => {
    const { user } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.keyboard("crear");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Nuevo trámite"]);
    expect(screen.queryByRole("group", { name: "Ir a" })).not.toBeInTheDocument();
    expect(activeOption()).toHaveTextContent("Nuevo trámite");
    await user.clear(combobox());
    await user.keyboard("zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent("Sin resultados");
    expect(combobox()).not.toHaveAttribute("aria-activedescendant");
  });

  it("Enter ejecuta el comando activo, cierra y el foco vuelve al disparador", async () => {
    const nuevo = vi.fn();
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness groups={makeGroups({ nuevo })} onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Buscar" });
    await user.click(opener);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(nuevo).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("click en un comando lo ejecuta; en uno deshabilitado no", async () => {
    const alumnos = vi.fn();
    const docentes = vi.fn();
    const { user } = renderKapiuara(<Harness groups={makeGroups({ alumnos, docentes })} />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.click(screen.getByRole("option", { name: "Docentes" }));
    expect(docentes).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Alumnos" }));
    expect(alumnos).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Escape y click en el fondo piden cierre y el foco vuelve", async () => {
    const onClose = vi.fn();
    const { user } = renderKapiuara(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Buscar" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
    await user.click(opener);
    const dialog = screen.getByRole("dialog");
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abierto (con resultados y vacío) no tiene violaciones de axe", async () => {
    const { user, container } = renderKapiuara(<Harness />);
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("zzz");
    expect(await axe(container)).toHaveNoViolations();
  });
});
