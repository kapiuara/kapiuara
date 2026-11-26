import { describe, expect, expectTypeOf, it } from "vitest";
import { KapiChecklist } from "./inputs/KapiChecklist";
import type { KapiChecklistItem } from "./inputs/checklistLogic";
import { KapiSegmented, type KapiSegmentedItem } from "./inputs/KapiSegmented";
import { KapiRail, type KapiRailItem } from "./layout/KapiRail";
import { KapiAccordion, type KapiAccordionItem } from "./navigation/KapiAccordion";
import { KapiContextPanel, type KapiContextPanelSection } from "./navigation/KapiContextPanel";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import type { KapiFilterChipItem } from "./navigation/filterChipsLogic";
import { KapiPanelGroup, type KapiPanelGroupItem } from "./navigation/KapiPanelGroup";
import { KapiTabs, type KapiTabItem } from "./navigation/KapiTabs";
import { KapiTree } from "./navigation/KapiTree";
import type { KapiTreeNode } from "./navigation/treeLogic";

/*
 * Test de tipos: lo verifica `tsc --noEmit` (`pnpm typecheck`). No se monta nada.
 *
 * Toda prop opcional que lleve un `Id` que ya se infiere de los ítems va en `NoInfer<Id>`. Si
 * participa de la inferencia, su literal se suma como candidato, ancla `Id` a él y el componente
 * ACEPTA un id que no existe entre los ítems.
 *
 * Lo que este archivo fija es el caso que se escapaba: el handler con el parámetro INFERIDO. Antes
 * de 0.24.0 el tipado sólo protegía cuando el consumidor escribía el handler con el parámetro
 * anotado a mano (`onChange={setView}`), que es lo que ya probaba `selectionApi.types.test.tsx`.
 * Con una flecha de parámetro inferido —la forma en que cualquiera escribe un handler— los nueve
 * componentes de acá aceptaban un id inexistente, y el error aparecía recién en el navegador: una
 * pestaña que nunca se marca activa, un nodo que no se expande.
 *
 * Cada `@ts-expect-error` se verificó EN ROJO antes del arreglo (sin `NoInfer` todos compilaban);
 * si alguno dejara de ser error, `tsc` falla por directiva sin usar.
 */

type V = "a" | "b";
const nada = (_id: unknown) => {};

describe("ids inferidos · un id ajeno no compila (handler de parámetro inferido)", () => {
  it("KapiRail · activeId", () => {
    const items: KapiRailItem<V>[] = [{ id: "a", label: "A", icon: null }];
    // @ts-expect-error "ajeno" no está entre los ids de los ítems.
    const mal = <KapiRail items={items} activeId="ajeno" onSelect={(id) => nada(id)} />;
    expect(mal).toBeTruthy();
  });

  it("KapiTabs · value y defaultValue", () => {
    const items: KapiTabItem<V>[] = [{ id: "a", label: "A" }];
    // @ts-expect-error id ajeno en `value`.
    const malValue = <KapiTabs items={items} value="ajeno" onChange={(id) => nada(id)} />;
    // @ts-expect-error id ajeno en `defaultValue`.
    const malDefault = <KapiTabs items={items} defaultValue="ajeno" onChange={(id) => nada(id)} />;
    expect([malValue, malDefault]).toHaveLength(2);
  });

  it("KapiContextPanel · activeId", () => {
    const sections: KapiContextPanelSection<V>[] = [{ id: "s", items: [{ id: "a", label: "A" }] }];
    const mal = (
      // @ts-expect-error id ajeno en `activeId`.
      <KapiContextPanel title="t" sections={sections} activeId="ajeno" onSelect={(id) => nada(id)} />
    );
    expect(mal).toBeTruthy();
  });

  it("KapiPanelGroup · activeId", () => {
    const items: KapiPanelGroupItem<V>[] = [{ id: "a", label: "A" }];
    // @ts-expect-error id ajeno en `activeId`.
    const mal = <KapiPanelGroup label="l" items={items} activeId="ajeno" onSelect={(id) => nada(id)} />;
    expect(mal).toBeTruthy();
  });

  it("KapiFilterChips · value y defaultValue", () => {
    const items: KapiFilterChipItem<V>[] = [{ id: "a", label: "A" }];
    // @ts-expect-error id ajeno en `value`.
    const malValue = <KapiFilterChips items={items} value="ajeno" onChange={(id) => nada(id)} />;
    // @ts-expect-error id ajeno en `defaultValue`.
    const malDefault = <KapiFilterChips items={items} defaultValue="ajeno" onChange={(id) => nada(id)} />;
    expect([malValue, malDefault]).toHaveLength(2);
  });

  it("KapiSegmented · value y defaultValue", () => {
    const items: KapiSegmentedItem<V>[] = [{ id: "a", label: "A" }];
    // @ts-expect-error id ajeno en `value`.
    const malValue = <KapiSegmented items={items} value="ajeno" onChange={(id) => nada(id)} />;
    // @ts-expect-error id ajeno en `defaultValue`.
    const malDefault = <KapiSegmented items={items} defaultValue="ajeno" onChange={(id) => nada(id)} />;
    expect([malValue, malDefault]).toHaveLength(2);
  });

  it("KapiChecklist · value y defaultValue", () => {
    const items: KapiChecklistItem<V>[] = [{ id: "a", label: "A" }];
    // @ts-expect-error id ajeno en `value`.
    const malValue = <KapiChecklist items={items} value={["ajeno"]} onChange={(ids) => nada(ids)} />;
    // @ts-expect-error id ajeno en `defaultValue`.
    const malDefault = <KapiChecklist items={items} defaultValue={["ajeno"]} onChange={(ids) => nada(ids)} />;
    expect([malValue, malDefault]).toHaveLength(2);
  });

  it("KapiAccordion · openIds y defaultOpenIds", () => {
    const items: KapiAccordionItem<V>[] = [{ id: "a", title: "A", content: null }];
    // @ts-expect-error id ajeno en `openIds`.
    const malOpen = <KapiAccordion items={items} openIds={["ajeno"]} onOpenIdsChange={(ids) => nada(ids)} />;
    // @ts-expect-error id ajeno en `defaultOpenIds`.
    const malDefault = <KapiAccordion items={items} defaultOpenIds={["ajeno"]} />;
    expect([malOpen, malDefault]).toHaveLength(2);
  });

  it("KapiTree · selectedIds y expandedIds", () => {
    const nodes: KapiTreeNode<unknown, V>[] = [{ id: "a", label: "A" }];
    const malSel = (
      // @ts-expect-error id ajeno en `selectedIds`.
      <KapiTree nodes={nodes} selectedIds={["ajeno"]} onSelectedIdsChange={(ids) => nada(ids)} />
    );
    // @ts-expect-error id ajeno en `defaultSelectedIds`.
    const malSelDefault = <KapiTree nodes={nodes} defaultSelectedIds={["ajeno"]} />;
    const malExp = (
      // @ts-expect-error id ajeno en `expandedIds`.
      <KapiTree nodes={nodes} expandedIds={["ajeno"]} onExpandedIdsChange={(ids) => nada(ids)} />
    );
    // @ts-expect-error id ajeno en `defaultExpandedIds`.
    const malExpDefault = <KapiTree nodes={nodes} defaultExpandedIds={["ajeno"]} />;
    expect([malSel, malSelDefault, malExp, malExpDefault]).toHaveLength(4);
  });
});

describe("ids inferidos · la salida explícita para ids sueltos de la app", () => {
  it("anotar los ítems con el genérico en `string` deja `Id = string`", () => {
    /*
     * Es la forma de pedir ids sueltos, y la que usa el propio demo cuando el id activo lo manda la
     * ruta (`ROUTE_TABS: KapiTabItem[]` en `demo/views/TabsBreadcrumbDemo.tsx`): un segmento de URL
     * no se puede probar en tiempo de compilación como parte de la unión.
     */
    const items: KapiTabItem[] = [{ id: "a", label: "A" }];
    const ok = (
      <KapiTabs
        items={items}
        value={"cualquiera" as string}
        onChange={(id) => expectTypeOf(id).toBeString()}
      />
    );
    expect(ok).toBeTruthy();
  });

  it("con ítems anotados, el handler sigue recibiendo el tipo de los ids", () => {
    const items: KapiSegmentedItem<V>[] = [{ id: "a", label: "A" }];
    const ok = (
      <KapiSegmented items={items} value="a" onChange={(id) => expectTypeOf(id).toEqualTypeOf<V>()} />
    );
    expect(ok).toBeTruthy();
  });
});
