import { createRef } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import { CapyTable, type CapyTableColumn } from "./data/CapyTable";
import { CapyAnnotation } from "./display/CapyAnnotation";
import { CapyProgress } from "./feedback/CapyProgress";
import { CapyAutocomplete } from "./inputs/CapyAutocomplete";
import { CapyRail, type CapyRailItem } from "./layout/CapyRail";
import { CapyAccordion, type CapyAccordionItem } from "./navigation/CapyAccordion";
import { CapyBreadcrumb } from "./navigation/CapyBreadcrumb";
import { CapyContextPanel, type CapyContextPanelSection } from "./navigation/CapyContextPanel";
import { CapyFilterChips } from "./navigation/CapyFilterChips";
import { CapyPanelGroup, type CapyPanelGroupItem } from "./navigation/CapyPanelGroup";
import { CapyTabs, type CapyTabItem } from "./navigation/CapyTabs";
import { CapyTree } from "./navigation/CapyTree";
import type { CapyTreeNode } from "./navigation/treeLogic";
import { CapyModal } from "./overlays/CapyModal";
import { CapySplitModal } from "./overlays/CapySplitModal";

// Test de tipos de la API de selección: lo verifica `tsc --noEmit` (pnpm typecheck). Cada
// `@ts-expect-error` falla la compilación si el error que espera deja de existir. No se monta nada.

type View = "list" | "grid";
const setView = (_v: View) => {};
const setText = (_v: string) => {};

describe("ids genéricos: inferencia sin argumentos de tipo", () => {
  it("CapyTabs: `value` + `onChange(id)` con el tipo de los ids", () => {
    const tabs: CapyTabItem<View>[] = [
      { id: "list", label: "Lista" },
      { id: "grid", label: "Grilla" }
    ];
    const els = [
      <CapyTabs key="1" tabs={tabs} value="list" onChange={setView} />,
      <CapyTabs
        key="2"
        tabs={tabs}
        value="grid"
        onChange={(id) => {
          expectTypeOf(id).toEqualTypeOf<View>();
        }}
      />,
      // Pestañas literales con un estado `string` siguen funcionando (Id se infiere como string).
      <CapyTabs
        key="3"
        tabs={[
          { id: "datos", label: "Datos" },
          { id: "notas", label: "Notas" }
        ]}
        value={"datos" as string}
        onChange={setText}
      />,
      // @ts-expect-error un id que no está entre los de las pestañas.
      <CapyTabs key="4" tabs={tabs} value="map" onChange={setView} />,
      // @ts-expect-error con el argumento explícito, un id fuera de la unión.
      <CapyTabs<View> key="5" tabs={[{ id: "list", label: "Lista" }]} value="map" onChange={() => {}} />
    ];
    expect(els).toHaveLength(5);
  });

  it("CapyFilterChips, CapyRail, CapyPanelGroup, CapyContextPanel y CapyAccordion", () => {
    const railItems: CapyRailItem<View>[] = [
      { id: "list", label: "Lista", icon: null },
      { id: "grid", label: "Grilla", icon: null }
    ];
    const groupItems: CapyPanelGroupItem<View>[] = [{ id: "list", label: "Lista" }];
    const sections: CapyContextPanelSection<View>[] = [{ id: "s", items: [{ id: "grid", label: "Grilla" }] }];
    const accordion: CapyAccordionItem<View>[] = [{ id: "list", title: "Lista", content: null }];
    const els = [
      <CapyFilterChips key="1" items={[{ id: "list", label: "Lista" }]} value="list" onChange={setView} />,
      <CapyRail key="2" items={railItems} activeId="list" onSelect={setView} />,
      <CapyPanelGroup key="3" label="Vistas" items={groupItems} activeId="list" onSelect={setView} />,
      <CapyContextPanel key="4" title="Vistas" sections={sections} activeId="grid" onSelect={setView} />,
      <CapyAccordion
        key="5"
        items={accordion}
        defaultOpenIds={["list"]}
        onOpenIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<View[]>();
        }}
      />,
      // @ts-expect-error activeId fuera de los ids del rail.
      <CapyRail key="6" items={railItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error activeId fuera de los ids del grupo.
      <CapyPanelGroup key="7" label="Vistas" items={groupItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error openIds fuera de los ids del acordeón.
      <CapyAccordion key="8" items={accordion} openIds={["map"]} onOpenIdsChange={(_ids: View[]) => {}} />
    ];
    expect(els).toHaveLength(8);
  });
});

describe("CapyTree: `data` tipado y `onSelectedChange`", () => {
  type Unit = { code: number };
  const nodes: CapyTreeNode<Unit, View>[] = [
    { id: "list", label: "Lista", data: { code: 1 }, children: [{ id: "grid", label: "Grilla" }] }
  ];

  it("los callbacks reciben el nodo con su `data` y los ids con su tipo", () => {
    const el = (
      <CapyTree
        nodes={nodes}
        onSelectedChange={(selected, node) => {
          expectTypeOf(selected).toEqualTypeOf<View[]>();
          expectTypeOf(node.data).toEqualTypeOf<Unit | undefined>();
        }}
        onExpandedChange={(expanded) => {
          expectTypeOf(expanded).toEqualTypeOf<View[]>();
        }}
        onExpand={(node) => {
          expectTypeOf(node.id).toEqualTypeOf<View>();
        }}
        renderLabel={(node) => node.data?.code}
      />
    );
    expect(el).toBeTruthy();
  });

  it("rechaza ids ajenos y el viejo `onSelect`", () => {
    const els = [
      // @ts-expect-error `selected` fuera de los ids del árbol.
      <CapyTree key="1" nodes={nodes} selected={["map"]} onSelectedChange={(_s: View[]) => {}} />,
      // @ts-expect-error `onSelect` se renombró a `onSelectedChange`.
      <CapyTree key="2" nodes={nodes} onSelect={() => {}} />
    ];
    expect(els).toHaveLength(2);
  });
});

describe("CapyTable: clave de columna y renombres", () => {
  type Row = { id: number; name: string; city: string };
  const rows: Row[] = [{ id: 1, name: "Ana", city: "Salto" }];

  it("sin `render` la clave es una propiedad de la fila; con `render` es libre", () => {
    const columns: CapyTableColumn<Row>[] = [
      { key: "name", label: "Nombre" },
      { key: "full", label: "Completo", render: (r) => `${r.name} (${r.city})` },
      { key: "city", label: "Ciudad", copyValue: (r) => r.city, csvValue: (r) => r.city.length }
    ];
    const el = (
      <CapyTable
        columns={columns}
        rows={rows}
        keyField="id"
        selectable
        onSelectedIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<number[]>();
        }}
        onExpandedIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<number[]>();
        }}
      />
    );
    expect(el).toBeTruthy();
  });

  it("rechaza una clave con error de tipeo sin `render` y valores no primitivos", () => {
    const bad: CapyTableColumn<Row>[] = [
      // @ts-expect-error "nmae" no es una propiedad de Row y no hay `render`.
      { key: "nmae", label: "Nombre" },
      // @ts-expect-error copyValue devuelve un primitivo (o null/undefined), no un objeto.
      { key: "city", label: "Ciudad", copyValue: (r) => ({ city: r.city }) }
    ];
    const el = (
      // @ts-expect-error `onSelectionChange` se renombró a `onSelectedIdsChange`.
      <CapyTable columns={bad} rows={rows} onSelectionChange={() => {}} />
    );
    expect(el).toBeTruthy();
  });
});

describe("props duplicadas de las nativas eliminadas", () => {
  it("ariaLabel e inputRef ya no existen", () => {
    const ref = createRef<HTMLInputElement>();
    const els = [
      // @ts-expect-error usa `aria-label`.
      <CapyTabs key="1" tabs={[]} value="" onChange={() => {}} ariaLabel="Vistas" />,
      // @ts-expect-error usa `aria-label`.
      <CapyFilterChips key="2" items={[]} value="" onChange={() => {}} ariaLabel="Estado" />,
      // @ts-expect-error usa `aria-label`.
      <CapyBreadcrumb key="3" items={[]} ariaLabel="Ruta" />,
      // @ts-expect-error `ref` ya llega al input.
      <CapyAutocomplete key="4" value="" onChange={() => {}} options={[]} inputRef={ref} />,
      <CapyAutocomplete key="5" value="" onChange={() => {}} options={[]} ref={ref} />,
      // @ts-expect-error usa `aria-label`.
      <CapyProgress key="6" value={10} ariaLabel="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <CapyAnnotation key="7" info="i" ariaLabel="Nombre">
        t
      </CapyAnnotation>,
      <CapyProgress key="8" value={10} aria-label="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <CapyModal key="9" open onClose={() => {}} ariaLabel="Ficha" />,
      // @ts-expect-error usa `aria-labelledby`.
      <CapyModal key="10" open onClose={() => {}} ariaLabelledBy="t" />,
      // @ts-expect-error usa `aria-label`.
      <CapySplitModal key="11" open onClose={() => {}} ariaLabel="Ficha" />,
      <CapyModal key="12" open onClose={() => {}} aria-label="Ficha" aria-labelledby="t" />,
      <CapySplitModal key="13" open onClose={() => {}} aria-label="Ficha" />
    ];
    expect(els).toHaveLength(13);
  });
});
