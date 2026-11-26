import { createRef } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiTable, type KapiTableColumn, type KapiTableSelectionPreset } from "./data/KapiTable";
import { KapiAnnotation } from "./display/KapiAnnotation";
import { KapiProgress } from "./feedback/KapiProgress";
import { KapiAutocomplete } from "./inputs/KapiAutocomplete";
import { KapiRail, type KapiRailItem } from "./layout/KapiRail";
import { KapiAccordion, type KapiAccordionItem } from "./navigation/KapiAccordion";
import { KapiBreadcrumb } from "./navigation/KapiBreadcrumb";
import { KapiContextPanel, type KapiContextPanelSection } from "./navigation/KapiContextPanel";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import { KapiPanelGroup, type KapiPanelGroupItem } from "./navigation/KapiPanelGroup";
import { KapiTabs, type KapiTabItem } from "./navigation/KapiTabs";
import { KapiTree } from "./navigation/KapiTree";
import type { KapiTreeNode } from "./navigation/treeLogic";
import { KapiModal } from "./overlays/KapiModal";
import { KapiSplitModal } from "./overlays/KapiSplitModal";

// Test de tipos de la API de selección: lo verifica `tsc --noEmit` (pnpm typecheck). Cada
// `@ts-expect-error` falla la compilación si el error que espera deja de existir. No se monta nada.

type View = "list" | "grid";
const setView = (_v: View) => {};
const setText = (_v: string) => {};

describe("ids genéricos: inferencia sin argumentos de tipo", () => {
  it("KapiTabs: `value` + `onChange(id)` con el tipo de los ids", () => {
    const tabs: KapiTabItem<View>[] = [
      { id: "list", label: "Lista" },
      { id: "grid", label: "Grilla" }
    ];
    const looseTabs: KapiTabItem[] = [
      { id: "datos", label: "Datos" },
      { id: "notas", label: "Notas" }
    ];
    const els = [
      <KapiTabs key="1" items={tabs} value="list" onChange={setView} />,
      <KapiTabs
        key="2"
        items={tabs}
        value="grid"
        onChange={(id) => {
          expectTypeOf(id).toEqualTypeOf<View>();
        }}
      />,
      // Un estado `string` suelto se pide ANOTANDO los ítems con el genérico en `string`. Desde
      // 0.24.0 `value` va en `NoInfer<Id>`, así que con ítems inline `Id` sale sólo de ellos y un
      // `string` no entra. Ésta es la salida explícita, la misma que usa el demo para una ruta.
      <KapiTabs key="3" items={looseTabs} value={"datos" as string} onChange={setText} />,
      // @ts-expect-error un id que no está entre los de las pestañas.
      <KapiTabs key="4" items={tabs} value="map" onChange={setView} />,
      // Con ítems inline y SIN un handler de parámetro anotado, antes de 0.24.0 esto compilaba:
      // `value` sumaba su literal como candidato de `Id`. Es el agujero que cerró `NoInfer`.
      // @ts-expect-error "map" no es uno de los ids escritos en los ítems.
      <KapiTabs key="6" items={[{ id: "list", label: "Lista" }]} value="map" onChange={(id) => void id} />,
      // @ts-expect-error con el argumento explícito, un id fuera de la unión.
      <KapiTabs<View> key="5" items={[{ id: "list", label: "Lista" }]} value="map" onChange={() => {}} />
    ];
    expect(els).toHaveLength(6);
  });

  it("KapiFilterChips, KapiRail, KapiPanelGroup, KapiContextPanel y KapiAccordion", () => {
    const railItems: KapiRailItem<View>[] = [
      { id: "list", label: "Lista", icon: null },
      { id: "grid", label: "Grilla", icon: null }
    ];
    const groupItems: KapiPanelGroupItem<View>[] = [{ id: "list", label: "Lista" }];
    const sections: KapiContextPanelSection<View>[] = [{ id: "s", items: [{ id: "grid", label: "Grilla" }] }];
    const accordion: KapiAccordionItem<View>[] = [{ id: "list", title: "Lista", content: null }];
    const els = [
      <KapiFilterChips key="1" items={[{ id: "list", label: "Lista" }]} value="list" onChange={setView} />,
      <KapiRail key="2" items={railItems} activeId="list" onSelect={setView} />,
      <KapiPanelGroup key="3" label="Vistas" items={groupItems} activeId="list" onSelect={setView} />,
      <KapiContextPanel key="4" title="Vistas" sections={sections} activeId="grid" onSelect={setView} />,
      <KapiAccordion
        key="5"
        items={accordion}
        defaultOpenIds={["list"]}
        onOpenIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<View[]>();
        }}
      />,
      // @ts-expect-error activeId fuera de los ids del rail.
      <KapiRail key="6" items={railItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error activeId fuera de los ids del grupo.
      <KapiPanelGroup key="7" label="Vistas" items={groupItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error openIds fuera de los ids del acordeón.
      <KapiAccordion key="8" items={accordion} openIds={["map"]} onOpenIdsChange={(_ids: View[]) => {}} />
    ];
    expect(els).toHaveLength(8);
  });
});

describe("KapiTree: `data` tipado y `onSelectedIdsChange`", () => {
  type Unit = { code: number };
  const nodes: KapiTreeNode<Unit, View>[] = [
    { id: "list", label: "Lista", data: { code: 1 }, children: [{ id: "grid", label: "Grilla" }] }
  ];

  it("los callbacks reciben el nodo con su `data` y los ids con su tipo", () => {
    const el = (
      <KapiTree
        nodes={nodes}
        onSelectedIdsChange={(selected, node) => {
          expectTypeOf(selected).toEqualTypeOf<View[]>();
          expectTypeOf(node.data).toEqualTypeOf<Unit | undefined>();
        }}
        onExpandedIdsChange={(expanded) => {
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
      <KapiTree key="1" nodes={nodes} selectedIds={["map"]} onSelectedIdsChange={(_s: View[]) => {}} />,
      // @ts-expect-error `onSelect` se renombró a `onSelectedIdsChange`.
      <KapiTree key="2" nodes={nodes} onSelect={() => {}} />
    ];
    expect(els).toHaveLength(2);
  });
});

describe("KapiTable: clave de columna y renombres", () => {
  type Row = { id: number; name: string; city: string };
  const rows: Row[] = [{ id: 1, name: "Ana", city: "Salto" }];

  it("sin `render` la clave es una propiedad de la fila; con `render` es libre", () => {
    const columns: KapiTableColumn<Row>[] = [
      { key: "name", label: "Nombre" },
      { key: "full", label: "Completo", render: (r) => `${r.name} (${r.city})` },
      { key: "city", label: "Ciudad", copyValue: (r) => r.city, csvValue: (r) => r.city.length }
    ];
    const el = (
      <KapiTable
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

  it("selectionPresets no ancla T: un match con un tipo más chico se rechaza", () => {
    const columns: KapiTableColumn<Row>[] = [{ key: "name", label: "Nombre" }];
    const ok = [{ id: "a", label: "A", match: (r: Row) => r.name === "Ana" }];
    const narrow = [{ id: "b", label: "B", match: (r: { id: 1 }) => r.id === 1 }];
    const el = (
      <>
        <KapiTable columns={columns} rows={rows} selectable selectionPresets={ok} />
        {/* @ts-expect-error NoInfer<T>: el preset no puede achicar T a `{ id: 1 }`. */}
        <KapiTable columns={columns} rows={rows} selectable selectionPresets={narrow} />
      </>
    );
    expect(el).toBeTruthy();
  });

  it("selectionPresets: una condición es local (`match`) o remota (`count` + `onSelect`), nunca mezcla", () => {
    const columns: KapiTableColumn<Row>[] = [{ key: "name", label: "Nombre" }];
    const local: KapiTableSelectionPreset<Row> = { id: "l", label: "L", match: (r) => r.id > 0 };
    const remote: KapiTableSelectionPreset<Row> = { id: "r", label: "R", count: 10, onSelect: () => {} };
    // @ts-expect-error `match` y `count` juntos: una condición no puede ser local y remota a la vez.
    const both: KapiTableSelectionPreset<Row> = {
      id: "b",
      label: "B",
      match: () => true,
      count: 1,
      onSelect: () => {}
    };
    // @ts-expect-error `count` sin `onSelect`: un número del servidor no se resuelve con las filas locales.
    const noSelect: KapiTableSelectionPreset<Row> = { id: "c", label: "C", count: 1 };
    // @ts-expect-error `onSelect` sin `count`: falta el número que el menú muestra.
    const noCount: KapiTableSelectionPreset<Row> = { id: "d", label: "D", onSelect: () => {} };
    // @ts-expect-error `match` con `onSelect`: la forma local no resuelve por callback.
    const matchSelect: KapiTableSelectionPreset<Row> = {
      id: "e",
      label: "E",
      match: () => true,
      onSelect: () => {}
    };
    // @ts-expect-error ni `match` ni `count`: no es ninguna de las dos formas.
    const neither: KapiTableSelectionPreset<Row> = { id: "f", label: "F" };
    const el = <KapiTable columns={columns} rows={rows} selectable selectionPresets={[local, remote]} />;
    expect([el, both, noSelect, noCount, matchSelect, neither]).toBeTruthy();
  });

  it("rechaza una clave con error de tipeo sin `render` y valores no primitivos", () => {
    const bad: KapiTableColumn<Row>[] = [
      // @ts-expect-error "nmae" no es una propiedad de Row y no hay `render`.
      { key: "nmae", label: "Nombre" },
      // @ts-expect-error copyValue devuelve un primitivo (o null/undefined), no un objeto.
      { key: "city", label: "Ciudad", copyValue: (r) => ({ city: r.city }) }
    ];
    const el = (
      // @ts-expect-error `onSelectionChange` se renombró a `onSelectedIdsChange`.
      <KapiTable columns={bad} rows={rows} onSelectionChange={() => {}} />
    );
    expect(el).toBeTruthy();
  });
});

describe("props duplicadas de las nativas eliminadas", () => {
  it("ariaLabel e inputRef ya no existen", () => {
    const ref = createRef<HTMLInputElement>();
    const els = [
      // @ts-expect-error usa `aria-label`.
      <KapiTabs key="1" items={[]} value="" onChange={() => {}} ariaLabel="Vistas" />,
      // @ts-expect-error usa `aria-label`.
      <KapiFilterChips key="2" items={[]} value="" onChange={() => {}} ariaLabel="Estado" />,
      // @ts-expect-error usa `aria-label`.
      <KapiBreadcrumb key="3" items={[]} ariaLabel="Ruta" />,
      // @ts-expect-error `ref` ya llega al input.
      <KapiAutocomplete key="4" value="" onChange={() => {}} options={[]} inputRef={ref} />,
      <KapiAutocomplete key="5" value="" onChange={() => {}} options={[]} ref={ref} />,
      // @ts-expect-error usa `aria-label`.
      <KapiProgress key="6" value={10} ariaLabel="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <KapiAnnotation key="7" info="i" ariaLabel="Nombre">
        t
      </KapiAnnotation>,
      <KapiProgress key="8" value={10} aria-label="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <KapiModal key="9" open onClose={() => {}} ariaLabel="Ficha" />,
      // @ts-expect-error usa `aria-labelledby`.
      <KapiModal key="10" open onClose={() => {}} ariaLabelledBy="t" />,
      // @ts-expect-error usa `aria-label`.
      <KapiSplitModal key="11" open onClose={() => {}} ariaLabel="Ficha" />,
      <KapiModal key="12" open onClose={() => {}} aria-label="Ficha" aria-labelledby="t" />,
      <KapiSplitModal key="13" open onClose={() => {}} aria-label="Ficha" />
    ];
    expect(els).toHaveLength(13);
  });
});
