import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraPanelItem, KapiuaraPanelList } from "../layout/KapiuaraPanelParts";
import { KapiuaraContextSections } from "./KapiuaraContextPanel";
import { KapiuaraPanelGroup } from "./KapiuaraPanelGroup";

const badgeIn = (name: RegExp | string) =>
  screen.getByRole("button", { name }).querySelector(".kapiuara-navbadge");

describe("badges de navegación en paneles (DOM)", () => {
  it("KapiuaraPanelItem: aviso al final, antes de `trailing`, y suma al nombre", async () => {
    const { container } = renderKapiuara(
      <KapiuaraPanelList>
        <KapiuaraPanelItem badge={3} badgeTone="danger" badgeLabel="3 vencidos" trailing={<span>›</span>}>
          Mi trabajo
        </KapiuaraPanelItem>
        <KapiuaraPanelItem badge={0}>Carpetas</KapiuaraPanelItem>
      </KapiuaraPanelList>
    );
    const item = screen.getByRole("button", { name: /Mi trabajo/ });
    expect(item).toHaveAccessibleName("Mi trabajo 3 vencidos ›");
    expect(badgeIn(/Mi trabajo/)).toHaveClass("kapiuara-navbadge--inline", "kapiuara-badge--danger");
    expect(badgeIn(/Mi trabajo/)!.nextElementSibling).toHaveClass("kapiuara-navbadge__sr");
    expect(badgeIn("Carpetas")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiuaraContextSections: el ítem acepta badge igual que el rail", () => {
    renderKapiuara(
      <KapiuaraContextSections
        sections={[
          {
            id: "s",
            items: [
              {
                id: "venc",
                label: "Por vencer",
                badge: "dot",
                badgeTone: "warning",
                badgeLabel: "Hay trámites por vencer"
              }
            ]
          }
        ]}
      />
    );
    expect(screen.getByRole("button", { name: "Por vencer Hay trámites por vencer" })).toBeInTheDocument();
    expect(badgeIn(/Por vencer/)).toHaveClass("kapiuara-navbadge--dot", "kapiuara-badge--warning");
  });

  it("KapiuaraPanelGroup: `count` (total, muestra 0) y `badge` (atención) conviven en cabecera y subítems", () => {
    renderKapiuara(
      <KapiuaraPanelGroup
        label="Trámites"
        count={0}
        badge={3}
        badgeTone="danger"
        badgeLabel="3 vencidos"
        defaultOpen
        items={[{ id: "a", label: "Vencidos", count: 3, badge: 1200, badgeLabel: "1200 sin leer" }]}
      />
    );
    const head = screen.getByRole("button", { name: /^Trámites/ });
    expect(head).toHaveAccessibleName("Trámites 3 vencidos 0");
    expect(head.querySelector(".kapiuara-panelgroup__count")).toHaveTextContent("0");
    expect(head.querySelector(".kapiuara-navbadge")).toHaveTextContent("3");
    expect(badgeIn(/Vencidos/)).toHaveTextContent("999+");
  });

  it("ítems enlace (href): el aviso va antes del aviso de pestaña nueva en el nombre", () => {
    renderKapiuara(
      <KapiuaraPanelGroup
        label="Sistemas"
        defaultOpen
        items={[
          {
            id: "p",
            label: "Portal",
            href: "https://example.org",
            newTab: true,
            badge: 2,
            badgeLabel: "2 avisos"
          }
        ]}
      />
    );
    const link = screen.getByRole("link", { name: /Portal/ });
    expect(link).toHaveAccessibleName("Portal 2 avisos (se abre en una pestaña nueva)");
    expect(link.querySelector(".kapiuara-navbadge")).toHaveTextContent("2");
  });
});
