import { act, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { KapiShell } from "../layout/KapiShell";
import { KapiNavPanel } from "./KapiNavPanel";
import { KapiNavRail } from "./KapiNavRail";
import type { KapiNavNode } from "./navModel";
import { useKapiNav } from "./useKapiNav";

const TREE: KapiNavNode[] = [
  { id: "inicio", label: "Inicio", icon: <span>I</span> },
  {
    id: "tramites",
    label: "Trámites",
    icon: <span>T</span>,
    children: [
      {
        id: "abiertos",
        label: "Abiertos",
        children: [
          { id: "bandeja", label: "Bandeja" },
          { id: "vencidos", label: "Vencidos", badge: 3 }
        ]
      },
      { id: "cerrados", label: "Cerrados" }
    ]
  },
  {
    id: "ajustes",
    label: "Ajustes",
    icon: <span>A</span>,
    children: [
      { id: "perfil", label: "Perfil" },
      { id: "avisos", label: "Avisos", href: "/ajustes/avisos" }
    ]
  }
];

const rail = () => screen.getByRole("navigation", { name: "Navegación principal" });
const current = (scope: HTMLElement) =>
  Array.from(scope.querySelectorAll('[aria-current="page"]'), (el) => el.textContent);

const slotOf = (name: string) => screen.getByRole("complementary", { name }).closest(".kapi-ctxslot");

const toMobile = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
afterEach(() => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false })));

describe("KapiNavRail", () => {
  it("marks the rail item of a deep id and selects by rail id", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiNavRail tree={TREE} currentId="vencidos" onSelect={onSelect} />);
    expect(current(rail())).toEqual([expect.stringContaining("Trámites")]);
    await user.click(within(rail()).getByRole("button", { name: /Ajustes/ }));
    expect(onSelect).toHaveBeenCalledWith("ajustes");
  });
});

describe("KapiNavPanel", () => {
  it("items and groups of the panel are one continuous list: the track keeps the list's own gap", () => {
    // 2.21.0: el tramo llevaba `gap: inherit` y heredaba los 13px del panel, así que entre un ítem y
    // un grupo (o dos grupos) quedaba ~12px más que entre dos ítems (medido en Chrome: 36px de ítem,
    // 38px entre ítems, 49px entre grupos). Sin estilo propio usa el de `.kapi-ctxlist` (2px).
    const { container } = renderKapi(<KapiNavPanel tree={TREE} currentId="vencidos" />);
    const track = container.querySelector<HTMLElement>(".kapi-ctxpanel .kapi-ctxlist")!;
    expect(track.querySelector(".kapi-panelgroup")).not.toBeNull();
    expect(track.style.gap).toBe("");
  });

  it("draws the children of the active rail item: groups open on the active leaf, items flat", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderKapi(
      <KapiNavPanel tree={TREE} currentId="vencidos" onSelect={onSelect} />
    );
    const panel = screen.getByRole("complementary", { name: "Trámites" });
    expect(screen.getByRole("button", { name: /Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    expect(current(panel)).toEqual([expect.stringContaining("Vencidos")]);
    await user.click(screen.getByRole("button", { name: "Cerrados" }));
    expect(onSelect).toHaveBeenLastCalledWith("cerrados");
    await user.click(screen.getByRole("button", { name: "Bandeja" }));
    expect(onSelect).toHaveBeenLastCalledWith("bandeja");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a flat item is active by its own id, and an href becomes a real link", () => {
    renderKapi(<KapiNavPanel tree={TREE} currentId="avisos" />);
    expect(screen.getByRole("link", { name: "Avisos" })).toHaveAttribute("href", "/ajustes/avisos");
    expect(screen.getByRole("link", { name: "Avisos" })).toHaveAttribute("aria-current", "page");
  });

  it("an area id with resolveToLeaf={false} marks no panel item (the default still marks the first leaf)", () => {
    const { unmount } = renderKapi(<KapiNavPanel tree={TREE} currentId="ajustes" />);
    expect(screen.getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-current", "page");
    unmount();
    renderKapi(<KapiNavPanel tree={TREE} currentId="ajustes" resolveToLeaf={false} />);
    expect(screen.getByRole("button", { name: "Perfil" })).not.toHaveAttribute("aria-current");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
  });

  it("a group id with resolveToLeaf={false} opens the group with no subitem active", () => {
    renderKapi(<KapiNavPanel tree={TREE} currentId="abiertos" resolveToLeaf={false} />);
    expect(screen.getByRole("button", { name: /Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Bandeja/ })).not.toHaveAttribute("aria-current");
  });

  it("one sliding indicator for the whole panel, so it travels between groups and loose items", () => {
    const { container, rerender } = renderKapi(<KapiNavPanel tree={TREE} currentId="vencidos" />);
    const indicators = container.querySelectorAll(".kapi-ctxlist__indicator");
    expect(indicators).toHaveLength(1);
    const indicator = indicators[0]!;
    expect(indicator).toHaveClass("is-visible");
    // Moving from a group's sub-item to a loose item keeps the SAME element (it slides, it does not
    // hide in one list and pop up in another).
    rerender(<KapiNavPanel tree={TREE} currentId="cerrados" />);
    expect(container.querySelectorAll(".kapi-ctxlist__indicator")).toHaveLength(1);
    expect(container.querySelector(".kapi-ctxlist__indicator")).toBe(indicator);
    expect(indicator).toHaveClass("is-visible");
  });

  it("moving into a group that is still folded slides instead of snapping (keeps is-ready)", async () => {
    const { container, rerender } = renderKapi(<KapiNavPanel tree={TREE} currentId="cerrados" />);
    const indicator = container.querySelector(".kapi-ctxlist__indicator")!;
    await waitFor(() => expect(indicator).toHaveClass("is-ready"));
    rerender(<KapiNavPanel tree={TREE} currentId="bandeja" />);
    expect(screen.getByRole("button", { name: /Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    // The group opens right after the route change; the shared list sees it and shows the pill again.
    await waitFor(() => expect(indicator).toHaveClass("is-visible"));
    expect(indicator).toHaveClass("is-ready");
  });

  it("the shared indicator hides when the active item sits inside a collapsed group", async () => {
    const { user, container } = renderKapi(<KapiNavPanel tree={TREE} currentId="vencidos" />);
    await user.click(screen.getByRole("button", { name: /Abiertos/ }));
    expect(container.querySelector(".kapi-ctxlist__indicator")).not.toHaveClass("is-visible");
  });

  it("draws nothing when the rail item has no children", () => {
    const { container } = renderKapi(<KapiNavPanel tree={TREE} currentId="inicio" />);
    expect(container.querySelector("aside")).toBeNull();
  });

  it("title, a label above the list and extra content are the app's", () => {
    renderKapi(
      <KapiNavPanel tree={TREE} currentId="perfil" title="Mi cuenta" listLabel="Secciones">
        <p>Extra</p>
      </KapiNavPanel>
    );
    expect(screen.getByRole("complementary", { name: "Mi cuenta" })).toBeInTheDocument();
    expect(screen.getByText("Secciones")).toBeInTheDocument();
    expect(screen.getByText("Extra")).toBeInTheDocument();
  });
});

const App = ({ start = "inicio" }: { start?: string }) => {
  const [id, setId] = useState(start);
  const nav = useKapiNav({ tree: TREE, currentId: id, onNavigate: setId });
  return (
    <KapiShell rail={<KapiNavRail {...nav.rail} />} panel={<KapiNavPanel {...nav.panel} />}>
      <p data-testid="leaf">{nav.state.leafId}</p>
    </KapiShell>
  );
};

describe("useKapiNav", () => {
  it("a rail item goes to its first leaf, and later back to the last leaf visited under it", async () => {
    const { user } = renderKapi(<App />);
    await user.click(within(rail()).getByRole("button", { name: /Trámites/ }));
    expect(screen.getByTestId("leaf")).toHaveTextContent("bandeja");
    await user.click(screen.getByRole("button", { name: "Cerrados" }));
    await user.click(within(rail()).getByRole("button", { name: /Ajustes/ }));
    expect(screen.getByTestId("leaf")).toHaveTextContent("perfil");
    await user.click(within(rail()).getByRole("button", { name: /Trámites/ }));
    expect(screen.getByTestId("leaf")).toHaveTextContent("cerrados");
  });

  it("resolveToLeaf: false keeps the area in the rail and the breadcrumb ends at the area", () => {
    const AreaApp = () => {
      const nav = useKapiNav({
        tree: TREE,
        currentId: "ajustes",
        onNavigate: () => {},
        resolveToLeaf: false
      });
      return (
        <KapiShell rail={<KapiNavRail {...nav.rail} />} panel={<KapiNavPanel {...nav.panel} />}>
          <p data-testid="crumbs">{nav.state.breadcrumb.map((c) => c.label).join(" / ")}</p>
        </KapiShell>
      );
    };
    renderKapi(<AreaApp />);
    expect(current(rail())).toEqual([expect.stringContaining("Ajustes")]);
    expect(screen.getByTestId("crumbs")).toHaveTextContent(/^Ajustes$/);
    expect(screen.getByRole("button", { name: "Perfil" })).not.toHaveAttribute("aria-current");
  });

  it("deep link: everything active from the id alone", () => {
    renderKapi(<App start="vencidos" />);
    expect(current(rail())).toEqual([expect.stringContaining("Trámites")]);
    expect(screen.getByRole("button", { name: /Abiertos/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Vencidos/ })).toHaveAttribute("aria-current", "page");
  });

  it("on a phone, a rail item with children opens the drawer and choosing an item closes it", async () => {
    toMobile();
    const { user } = renderKapi(<App />);
    await user.click(within(rail()).getByRole("button", { name: /Ajustes/ }));
    const panel = slotOf("Ajustes");
    expect(panel).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "Perfil" }));
    expect(panel).toHaveClass("is-collapsed");
    await user.click(within(rail()).getByRole("button", { name: /Trámites/ }));
    expect(slotOf("Trámites")).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "Cerrados" }));
    expect(slotOf("Trámites")).toHaveClass("is-collapsed");
  });
});

const LINK_TREE: KapiNavNode[] = [
  { id: "inicio", label: "Inicio", icon: <span>I</span> },
  {
    id: "ajustes",
    label: "Ajustes",
    icon: <span>A</span>,
    children: [
      { id: "perfil", label: "Perfil", href: "#perfil" },
      {
        id: "grupo",
        label: "Grupo",
        children: [
          { id: "uno", label: "Uno", href: "#uno" },
          { id: "dos", label: "Dos", render: <a href="#dos" /> }
        ]
      }
    ]
  }
];

const LinkApp = ({ start = "inicio" }: { start?: string }) => {
  const [id, setId] = useState(start);
  const nav = useKapiNav({ tree: LINK_TREE, currentId: id, onNavigate: setId });
  return <KapiShell rail={<KapiNavRail {...nav.rail} />} panel={<KapiNavPanel {...nav.panel} />} />;
};

describe("KapiNavPanel · tapping the active link on a phone closes the drawer", () => {
  it("the first leaf the rail opened, a link, closes the drawer when tapped again", async () => {
    toMobile();
    const { user } = renderKapi(<LinkApp />);
    await user.click(within(rail()).getByRole("button", { name: /Ajustes/ }));
    const panel = slotOf("Ajustes");
    expect(panel).not.toHaveClass("is-collapsed");
    const perfil = screen.getByRole("link", { name: "Perfil" });
    expect(perfil).toHaveAttribute("aria-current", "page");
    await user.click(perfil);
    expect(panel).toHaveClass("is-collapsed");
  });

  it("the active link inside a group closes it too, and onSelect is not called", async () => {
    toMobile();
    const onSelect = vi.fn();
    const tree = LINK_TREE[1]!;
    const { user } = renderKapi(
      <KapiShell panel={<KapiNavPanel tree={[tree]} currentId="dos" onSelect={onSelect} defaultOpen />} />
    );
    const panel = slotOf("Ajustes");
    expect(panel).not.toHaveClass("is-collapsed");
    const dos = screen.getByRole("link", { name: "Dos" });
    expect(dos).toHaveAttribute("aria-current", "page");
    await user.click(dos);
    expect(panel).toHaveClass("is-collapsed");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("on a desktop the panel stays open", async () => {
    const { user } = renderKapi(<LinkApp start="perfil" />);
    const panel = slotOf("Ajustes");
    await user.click(screen.getByRole("link", { name: "Perfil" }));
    expect(panel).not.toHaveClass("is-collapsed");
  });
});

describe("KapiNavRail · a node's shortLabel reaches the phone bar", () => {
  it("on the phone the rail item shows and is named by the node's shortLabel", () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true });
    const tree: KapiNavNode[] = [{ id: "fund", label: "Fundamentos", shortLabel: "Base", icon: <span /> }];
    renderKapi(<KapiNavRail tree={tree} />);
    expect(screen.getByRole("button", { name: "Base" })).toBeInTheDocument();
  });
});
