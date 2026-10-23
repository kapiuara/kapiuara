import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelItem, KapiPanelList } from "../layout/KapiPanelParts";
import { KapiContextSections } from "./KapiContextPanel";
import { KapiPanelGroup } from "./KapiPanelGroup";

const badgeIn = (name: RegExp | string) =>
  screen.getByRole("button", { name }).querySelector(".kapi-navbadge");

describe("badges de navegación en paneles (DOM)", () => {
  it("KapiPanelItem: aviso al final, antes de `trailing`, y suma al nombre", async () => {
    const { container } = renderKapi(
      <KapiPanelList>
        <KapiPanelItem badge={3} badgeTone="danger" badgeLabel="3 vencidos" trailing={<span>›</span>}>
          Mi trabajo
        </KapiPanelItem>
        <KapiPanelItem badge={0}>Carpetas</KapiPanelItem>
      </KapiPanelList>
    );
    const item = screen.getByRole("button", { name: /Mi trabajo/ });
    expect(item).toHaveAccessibleName("Mi trabajo 3 vencidos ›");
    expect(badgeIn(/Mi trabajo/)).toHaveClass("kapi-navbadge--inline", "kapi-badge--danger");
    expect(badgeIn(/Mi trabajo/)!.nextElementSibling).toHaveClass("kapi-navbadge__sr");
    expect(badgeIn("Carpetas")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("KapiContextSections: el ítem acepta badge igual que el rail", () => {
    renderKapi(
      <KapiContextSections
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
    expect(badgeIn(/Por vencer/)).toHaveClass("kapi-navbadge--dot", "kapi-badge--warning");
  });

  it("KapiPanelGroup: `count` (total, muestra 0) y `badge` (atención) conviven en cabecera y subítems", () => {
    renderKapi(
      <KapiPanelGroup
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
    expect(head.querySelector(".kapi-panelgroup__count")).toHaveTextContent("0");
    expect(head.querySelector(".kapi-navbadge")).toHaveTextContent("3");
    expect(badgeIn(/Vencidos/)).toHaveTextContent("999+");
  });

  it("ítems enlace (href): el aviso va antes del aviso de pestaña nueva en el nombre", () => {
    renderKapi(
      <KapiPanelGroup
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
    expect(link.querySelector(".kapi-navbadge")).toHaveTextContent("2");
  });
});
