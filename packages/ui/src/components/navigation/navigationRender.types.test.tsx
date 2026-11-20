import { describe, expect, it } from "vitest";
import { KapiBreadcrumb } from "./KapiBreadcrumb";
import { KapiContextPanel } from "./KapiContextPanel";
import { KapiPanelGroup } from "./KapiPanelGroup";
import { KapiTabs } from "./KapiTabs";
import { KapiRail } from "../layout/KapiRail";
import { KapiPanelItem } from "../layout/KapiPanelParts";

// Test de tipos: lo verifica `tsc --noEmit` (pnpm typecheck). Los elementos no se montan.
//
// `render` es una prop del ÍTEM y no estrena un `Id` propio: agregarla no debe cambiar cómo se infiere
// el `Id` de `items`, que es lo que ata `activeId`/`onSelect`/`value` a los ítems reales.

describe("`render` por ítem no rompe la inferencia del Id", () => {
  const link = <a href="/x">x</a>;

  it("el Id sigue saliendo de `items`, con `render` o sin él", () => {
    const rail = (
      <KapiRail
        items={[
          { id: "a", label: "A", icon: null, render: link },
          { id: "b", label: "B", icon: null }
        ]}
        activeId="a"
        onSelect={(id) => {
          // `id` es la unión de los ids de los ítems, no `string`: con `render` en un ítem sigue siéndolo.
          const ok: "a" | "b" = id;
          return ok;
        }}
      />
    );
    const tabs = <KapiTabs items={[{ id: "t1", label: "T", render: link }]} value="t1" />;
    const group = <KapiPanelGroup label="G" items={[{ id: "g1", label: "G", render: link }]} activeId="g1" />;
    const panel = (
      <KapiContextPanel
        title="P"
        sections={[{ id: "s", items: [{ id: "p1", label: "P", render: link }] }]}
        activeId="p1"
      />
    );
    expect([rail, tabs, group, panel]).toHaveLength(4);
  });

  it("`render` acepta un elemento o una función, en cada componente", () => {
    const fn = (props: object) => <a {...props} href="/x" />;
    const all = [
      <KapiBreadcrumb key="b" items={[{ label: "I", render: fn }, { label: "Actual" }]} />,
      <KapiPanelItem key="p" render={<a href="/x" />}>
        P
      </KapiPanelItem>
    ];
    expect(all).toHaveLength(2);
  });
});
