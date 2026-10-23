import { createRef } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiuaraTable, type KapiuaraTableColumn } from "./data/KapiuaraTable";
import { KapiuaraAnnotation } from "./display/KapiuaraAnnotation";
import { KapiuaraProgress } from "./feedback/KapiuaraProgress";
import { KapiuaraAutocomplete } from "./inputs/KapiuaraAutocomplete";
import { KapiuaraRail, type KapiuaraRailItem } from "./layout/KapiuaraRail";
import { KapiuaraAccordion, type KapiuaraAccordionItem } from "./navigation/KapiuaraAccordion";
import { KapiuaraBreadcrumb } from "./navigation/KapiuaraBreadcrumb";
import { KapiuaraContextPanel, type KapiuaraContextPanelSection } from "./navigation/KapiuaraContextPanel";
import { KapiuaraFilterChips } from "./navigation/KapiuaraFilterChips";
import { KapiuaraPanelGroup, type KapiuaraPanelGroupItem } from "./navigation/KapiuaraPanelGroup";
import { KapiuaraTabs, type KapiuaraTabItem } from "./navigation/KapiuaraTabs";
import { KapiuaraTree } from "./navigation/KapiuaraTree";
import type { KapiuaraTreeNode } from "./navigation/treeLogic";
import { KapiuaraModal } from "./overlays/KapiuaraModal";
import { KapiuaraSplitModal } from "./overlays/KapiuaraSplitModal";

// Test de tipos de la API de selección: lo verifica `tsc --noEmit` (pnpm typecheck). Cada
// `@ts-expect-error` falla la compilación si el error que espera deja de existir. No se monta nada.

type View = "list" | "grid";
const setView = (_v: View) => {};
const setText = (_v: string) => {};

describe("ids genéricos: inferencia sin argumentos de tipo", () => {
  it("KapiuaraTabs: `value` + `onChange(id)` con el tipo de los ids", () => {
    const tabs: KapiuaraTabItem<View>[] = [
      { id: "list", label: "Lista" },
      { id: "grid", label: "Grilla" }
    ];
    const els = [
      <KapiuaraTabs key="1" tabs={tabs} value="list" onChange={setView} />,
      <KapiuaraTabs
        key="2"
        tabs={tabs}
        value="grid"
        onChange={(id) => {
          expectTypeOf(id).toEqualTypeOf<View>();
        }}
      />,
      // Pestañas literales con un estado `string` siguen funcionando (Id se infiere como string).
      <KapiuaraTabs
        key="3"
        tabs={[
          { id: "datos", label: "Datos" },
          { id: "notas", label: "Notas" }
        ]}
        value={"datos" as string}
        onChange={setText}
      />,
      // @ts-expect-error un id que no está entre los de las pestañas.
      <KapiuaraTabs key="4" tabs={tabs} value="map" onChange={setView} />,
      // @ts-expect-error con el argumento explícito, un id fuera de la unión.
      <KapiuaraTabs<View> key="5" tabs={[{ id: "list", label: "Lista" }]} value="map" onChange={() => {}} />
    ];
    expect(els).toHaveLength(5);
  });

  it("KapiuaraFilterChips, KapiuaraRail, KapiuaraPanelGroup, KapiuaraContextPanel y KapiuaraAccordion", () => {
    const railItems: KapiuaraRailItem<View>[] = [
      { id: "list", label: "Lista", icon: null },
      { id: "grid", label: "Grilla", icon: null }
    ];
    const groupItems: KapiuaraPanelGroupItem<View>[] = [{ id: "list", label: "Lista" }];
    const sections: KapiuaraContextPanelSection<View>[] = [
      { id: "s", items: [{ id: "grid", label: "Grilla" }] }
    ];
    const accordion: KapiuaraAccordionItem<View>[] = [{ id: "list", title: "Lista", content: null }];
    const els = [
      <KapiuaraFilterChips
        key="1"
        items={[{ id: "list", label: "Lista" }]}
        value="list"
        onChange={setView}
      />,
      <KapiuaraRail key="2" items={railItems} activeId="list" onSelect={setView} />,
      <KapiuaraPanelGroup key="3" label="Vistas" items={groupItems} activeId="list" onSelect={setView} />,
      <KapiuaraContextPanel key="4" title="Vistas" sections={sections} activeId="grid" onSelect={setView} />,
      <KapiuaraAccordion
        key="5"
        items={accordion}
        defaultOpenIds={["list"]}
        onOpenIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<View[]>();
        }}
      />,
      // @ts-expect-error activeId fuera de los ids del rail.
      <KapiuaraRail key="6" items={railItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error activeId fuera de los ids del grupo.
      <KapiuaraPanelGroup key="7" label="Vistas" items={groupItems} activeId="map" onSelect={setView} />,
      // @ts-expect-error openIds fuera de los ids del acordeón.
      <KapiuaraAccordion key="8" items={accordion} openIds={["map"]} onOpenIdsChange={(_ids: View[]) => {}} />
    ];
    expect(els).toHaveLength(8);
  });
});

describe("KapiuaraTree: `data` tipado y `onSelectedChange`", () => {
  type Unit = { code: number };
  const nodes: KapiuaraTreeNode<Unit, View>[] = [
    { id: "list", label: "Lista", data: { code: 1 }, children: [{ id: "grid", label: "Grilla" }] }
  ];

  it("los callbacks reciben el nodo con su `data` y los ids con su tipo", () => {
    const el = (
      <KapiuaraTree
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
      <KapiuaraTree key="1" nodes={nodes} selected={["map"]} onSelectedChange={(_s: View[]) => {}} />,
      // @ts-expect-error `onSelect` se renombró a `onSelectedChange`.
      <KapiuaraTree key="2" nodes={nodes} onSelect={() => {}} />
    ];
    expect(els).toHaveLength(2);
  });
});

describe("KapiuaraTable: clave de columna y renombres", () => {
  type Row = { id: number; name: string; city: string };
  const rows: Row[] = [{ id: 1, name: "Ana", city: "Salto" }];

  it("sin `render` la clave es una propiedad de la fila; con `render` es libre", () => {
    const columns: KapiuaraTableColumn<Row>[] = [
      { key: "name", label: "Nombre" },
      { key: "full", label: "Completo", render: (r) => `${r.name} (${r.city})` },
      { key: "city", label: "Ciudad", copyValue: (r) => r.city, csvValue: (r) => r.city.length }
    ];
    const el = (
      <KapiuaraTable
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
    const bad: KapiuaraTableColumn<Row>[] = [
      // @ts-expect-error "nmae" no es una propiedad de Row y no hay `render`.
      { key: "nmae", label: "Nombre" },
      // @ts-expect-error copyValue devuelve un primitivo (o null/undefined), no un objeto.
      { key: "city", label: "Ciudad", copyValue: (r) => ({ city: r.city }) }
    ];
    const el = (
      // @ts-expect-error `onSelectionChange` se renombró a `onSelectedIdsChange`.
      <KapiuaraTable columns={bad} rows={rows} onSelectionChange={() => {}} />
    );
    expect(el).toBeTruthy();
  });
});

describe("props duplicadas de las nativas eliminadas", () => {
  it("ariaLabel e inputRef ya no existen", () => {
    const ref = createRef<HTMLInputElement>();
    const els = [
      // @ts-expect-error usa `aria-label`.
      <KapiuaraTabs key="1" tabs={[]} value="" onChange={() => {}} ariaLabel="Vistas" />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraFilterChips key="2" items={[]} value="" onChange={() => {}} ariaLabel="Estado" />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraBreadcrumb key="3" items={[]} ariaLabel="Ruta" />,
      // @ts-expect-error `ref` ya llega al input.
      <KapiuaraAutocomplete key="4" value="" onChange={() => {}} options={[]} inputRef={ref} />,
      <KapiuaraAutocomplete key="5" value="" onChange={() => {}} options={[]} ref={ref} />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraProgress key="6" value={10} ariaLabel="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraAnnotation key="7" info="i" ariaLabel="Nombre">
        t
      </KapiuaraAnnotation>,
      <KapiuaraProgress key="8" value={10} aria-label="Avance" />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraModal key="9" open onClose={() => {}} ariaLabel="Ficha" />,
      // @ts-expect-error usa `aria-labelledby`.
      <KapiuaraModal key="10" open onClose={() => {}} ariaLabelledBy="t" />,
      // @ts-expect-error usa `aria-label`.
      <KapiuaraSplitModal key="11" open onClose={() => {}} ariaLabel="Ficha" />,
      <KapiuaraModal key="12" open onClose={() => {}} aria-label="Ficha" aria-labelledby="t" />,
      <KapiuaraSplitModal key="13" open onClose={() => {}} aria-label="Ficha" />
    ];
    expect(els).toHaveLength(13);
  });
});
