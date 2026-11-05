import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { KapiTabs } from "./navigation/KapiTabs";
import { KapiTree } from "./navigation/KapiTree";
import type { KapiTreeNode } from "./navigation/treeLogic";
import { KapiWizard, type KapiWizardStep } from "./navigation/KapiWizard";
import { KapiTable } from "./data/KapiTable";
import { dialogStore, kapiAlert, kapiAlertDialog, kapiCloseDialogs } from "./overlays/dialogStore";

/*
 * S8 (nombres sueltos): cada nombre nuevo funciona, el viejo sigue haciendo exactamente lo mismo
 * (alias deprecado hasta 1.0) y, si llegan los dos, gana el nuevo.
 */

const TABS = [
  { id: "a", label: "Uno" },
  { id: "b", label: "Dos" }
];
const OTHER_TABS = [{ id: "z", label: "Otra" }];

describe("KapiTabs: items (antes tabs)", () => {
  it("items dibuja las pestañas y cambia con clic", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTabs items={TABS} onChange={onChange} />);
    expect(screen.getByRole("tab", { name: "Uno" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Dos" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("el alias deprecado tabs sigue andando igual", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiTabs tabs={TABS} onChange={onChange} />);
    expect(screen.getByRole("tab", { name: "Uno" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "Dos" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("con items y tabs gana items", () => {
    renderKapi(<KapiTabs items={TABS} tabs={OTHER_TABS} />);
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.queryByRole("tab", { name: "Otra" })).not.toBeInTheDocument();
  });
});

const NODES: KapiTreeNode[] = [
  { id: "fac", label: "Facultades", children: [{ id: "ing", label: "Ingeniería" }] },
  { id: "bib", label: "Biblioteca" }
];
const item = (name: string) => screen.getByRole("treeitem", { name });

describe("KapiTree: expandedIds / selectedIds (antes expanded / selected)", () => {
  it("defaultExpandedIds y defaultSelectedIds fijan el estado inicial", () => {
    renderKapi(
      <KapiTree aria-label="Árbol" nodes={NODES} defaultExpandedIds={["fac"]} defaultSelectedIds={["bib"]} />
    );
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
  });

  it("onExpandedIdsChange y onSelectedIdsChange avisan sin controlar", async () => {
    const onExpandedIdsChange = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        onExpandedIdsChange={onExpandedIdsChange}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByText("Facultades"));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["fac"], NODES[0]);
    await user.keyboard("{ArrowRight}");
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith(["fac"]);
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
  });

  it("expandedIds y selectedIds controlan (el cambio solo avisa)", async () => {
    const onExpandedIdsChange = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        expandedIds={[]}
        selectedIds={["bib"]}
        onExpandedIdsChange={onExpandedIdsChange}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByText("Facultades"));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["fac"], NODES[0]);
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowRight}");
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith(["fac"]);
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "false");
  });

  it("los alias deprecados (defaultExpanded, defaultSelected, onExpandedChange, onSelectedChange) siguen andando", async () => {
    const onExpandedChange = vi.fn();
    const onSelectedChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        defaultExpanded={["fac"]}
        defaultSelected={["bib"]}
        onExpandedChange={onExpandedChange}
        onSelectedChange={onSelectedChange}
      />
    );
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByText("Facultades"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["fac"], NODES[0]);
    await user.keyboard("{ArrowLeft}");
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
  });

  it("los alias deprecados expanded y selected siguen controlando", async () => {
    const onSelectedChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        expanded={["fac"]}
        selected={["bib"]}
        onSelectedChange={onSelectedChange}
      />
    );
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByText("Facultades"));
    expect(onSelectedChange).toHaveBeenLastCalledWith(["fac"], NODES[0]);
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
  });

  it("con los dos nombres gana el nuevo (valor, default y callback)", async () => {
    const onSelectedChange = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const onExpandedChange = vi.fn();
    const onExpandedIdsChange = vi.fn();
    const { user, unmount } = renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        expandedIds={["fac"]}
        expanded={[]}
        selectedIds={["bib"]}
        selected={["fac"]}
        onSelectedChange={onSelectedChange}
        onSelectedIdsChange={onSelectedIdsChange}
        onExpandedChange={onExpandedChange}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
    expect(item("Facultades")).toHaveAttribute("aria-selected", "false");
    await user.click(screen.getByText("Facultades"));
    expect(onSelectedIdsChange).toHaveBeenCalledTimes(1);
    expect(onSelectedChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowLeft}");
    expect(onExpandedIdsChange).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).not.toHaveBeenCalled();
    unmount();

    renderKapi(
      <KapiTree
        aria-label="Árbol"
        nodes={NODES}
        defaultExpandedIds={["fac"]}
        defaultExpanded={[]}
        defaultSelectedIds={["bib"]}
        defaultSelected={["fac"]}
      />
    );
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Biblioteca")).toHaveAttribute("aria-selected", "true");
  });
});

const STEPS: KapiWizardStep[] = [
  { title: "Datos", content: <p>Paso datos</p> },
  { title: "Fin", content: <p>Paso fin</p> }
];

describe("KapiWizard: onClose (antes onCancel)", () => {
  it("Cancelar en el primer paso llama a onClose", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={STEPS} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("el alias deprecado onCancel sigue andando igual", async () => {
    const onCancel = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={STEPS} onCancel={onCancel} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("con onClose y onCancel gana onClose", async () => {
    const onClose = vi.fn();
    const onCancel = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={STEPS} onClose={onClose} onCancel={onCancel} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });
});

type Row = { id: number; name: string };
const ROWS: Row[] = [
  { id: 1, name: "Bruno" },
  { id: 2, name: "Ana" }
];
const COLUMNS = [{ key: "name" as const, label: "Nombre" }];

describe("KapiTable: defaultSelectedIds / defaultExpandedIds", () => {
  it("defaultSelectedIds arranca con esas filas tildadas y sigue sin controlar", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        rows={ROWS}
        columns={COLUMNS}
        keyField="id"
        selectable
        defaultSelectedIds={[2]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar Bruno" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(expect.arrayContaining([1, 2]));
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).toBeChecked();
  });

  it("defaultExpandedIds arranca con esas filas abiertas", () => {
    renderKapi(
      <KapiTable
        rows={ROWS}
        columns={COLUMNS}
        keyField="id"
        renderSubComponent={(r) => `Detalle de ${r.name}`}
        defaultExpandedIds={[1]}
      />
    );
    expect(screen.getByText("Detalle de Bruno")).toBeInTheDocument();
    expect(screen.queryByText("Detalle de Ana")).not.toBeInTheDocument();
  });

  it("selectedIds controlado gana sobre defaultSelectedIds", () => {
    renderKapi(
      <KapiTable
        rows={ROWS}
        columns={COLUMNS}
        keyField="id"
        selectable
        selectedIds={[1]}
        defaultSelectedIds={[2]}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).not.toBeChecked();
  });
});

describe("kapiAlertDialog() (antes kapiAlert())", () => {
  afterEach(() => kapiCloseDialogs());

  it("kapiAlertDialog encola un aviso con sus opciones", () => {
    void kapiAlertDialog({ title: "Guardado", tone: "success" });
    expect(dialogStore.getSnapshot().dialog).toMatchObject({
      kind: "alert",
      options: { title: "Guardado", tone: "success" }
    });
  });

  it("el alias deprecado kapiAlert es la misma función", () => {
    expect(kapiAlert).toBe(kapiAlertDialog);
    void kapiAlert({ title: "Viejo" });
    expect(dialogStore.getSnapshot().dialog).toMatchObject({ kind: "alert", options: { title: "Viejo" } });
  });
});
