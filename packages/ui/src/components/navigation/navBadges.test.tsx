import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyPanelItem, CapyPanelList } from "../layout/CapyPanelParts";
import { CapyContextSections } from "./CapyContextPanel";
import { CapyPanelGroup } from "./CapyPanelGroup";

const badgeIn = (name: RegExp | string) =>
  screen.getByRole("button", { name }).querySelector(".capy-navbadge");

describe("badges de navegación en paneles (DOM)", () => {
  it("CapyPanelItem: aviso al final, antes de `trailing`, y suma al nombre", async () => {
    const { container } = renderSuave(
      <CapyPanelList>
        <CapyPanelItem badge={3} badgeTone="danger" badgeLabel="3 vencidos" trailing={<span>›</span>}>
          Mi trabajo
        </CapyPanelItem>
        <CapyPanelItem badge={0}>Carpetas</CapyPanelItem>
      </CapyPanelList>
    );
    const item = screen.getByRole("button", { name: /Mi trabajo/ });
    expect(item).toHaveAccessibleName("Mi trabajo 3 vencidos ›");
    expect(badgeIn(/Mi trabajo/)).toHaveClass("capy-navbadge--inline", "capy-badge--danger");
    expect(badgeIn(/Mi trabajo/)!.nextElementSibling).toHaveClass("capy-navbadge__sr");
    expect(badgeIn("Carpetas")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("CapyContextSections: el ítem acepta badge igual que el rail", () => {
    renderSuave(
      <CapyContextSections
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
    expect(badgeIn(/Por vencer/)).toHaveClass("capy-navbadge--dot", "capy-badge--warning");
  });

  it("CapyPanelGroup: `count` (total, muestra 0) y `badge` (atención) conviven en cabecera y subítems", () => {
    renderSuave(
      <CapyPanelGroup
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
    expect(head.querySelector(".capy-panelgroup__count")).toHaveTextContent("0");
    expect(head.querySelector(".capy-navbadge")).toHaveTextContent("3");
    expect(badgeIn(/Vencidos/)).toHaveTextContent("999+");
  });

  it("ítems enlace (href): el aviso va antes del aviso de pestaña nueva en el nombre", () => {
    renderSuave(
      <CapyPanelGroup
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
    expect(link.querySelector(".capy-navbadge")).toHaveTextContent("2");
  });
});
