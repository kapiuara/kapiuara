import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiNav, type KapiNavGroup } from "./KapiNav";

const GROUPS: KapiNavGroup[] = [
  {
    id: "general",
    label: "General",
    items: [
      { id: "resumen", label: "Resumen" },
      { id: "datos", label: "Datos" }
    ]
  },
  {
    id: "cursada",
    label: "Cursada",
    items: [
      { id: "inscripciones", label: "Inscripciones" },
      { id: "calendario", label: "Calendario académico" },
      { id: "aulas", label: "Aulas", disabled: true }
    ]
  },
  {
    id: "resultados",
    label: "Resultados",
    items: [{ id: "historial", label: "Historial académico" }]
  }
];

const linkTexts = (nav: HTMLElement) =>
  within(nav)
    .queryAllByRole("button")
    .filter((b) => b.classList.contains("kapi-nav__link"))
    .map((b) => b.textContent);

describe("KapiNav groups", () => {
  it("renders a vertical nav with one labelled list per group and marks the active link", async () => {
    const { container } = renderKapi(<KapiNav aria-label="Secciones" groups={GROUPS} activeId="datos" />);
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    expect(nav).toHaveClass("kapi-nav--grouped", "kapi-nav--vertical");
    expect(
      within(nav)
        .getAllByRole("list")
        .map((l) => l.getAttribute("aria-labelledby"))
    ).toHaveLength(3);
    expect(within(nav).getByRole("list", { name: "Cursada" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Datos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Aulas" })).toBeDisabled();
    // Sin indicador deslizante: el activo se pinta en el enlace.
    expect(nav.querySelector(".kapi-nav__indicator")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("collapsible: only the active link's group starts open; headers toggle with aria-expanded and a count", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(
      <KapiNav aria-label="Secciones" groups={GROUPS} activeId="calendario" onSelect={onSelect} collapsible />
    );
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    const cursada = screen.getByRole("button", { name: "Cursada 3" });
    expect(cursada).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "General 2" })).toHaveAttribute("aria-expanded", "false");
    expect(linkTexts(nav)).toEqual(["Inscripciones", "Calendario académico", "Aulas"]);

    await user.click(screen.getByRole("button", { name: "General 2" }));
    expect(screen.getByRole("button", { name: "General 2" })).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "Resumen" }));
    expect(onSelect).toHaveBeenCalledWith("resumen");

    await user.click(cursada);
    expect(cursada).toHaveAttribute("aria-expanded", "false");
    expect(linkTexts(nav)).toEqual(["Resumen", "Datos"]);
  });

  it("collapsible: the group of a new active link opens by itself", () => {
    const { rerender } = renderKapi(
      <KapiNav aria-label="Secciones" groups={GROUPS} activeId="resumen" collapsible />
    );
    expect(screen.getByRole("button", { name: "Resultados 1" })).toHaveAttribute("aria-expanded", "false");
    rerender(<KapiNav aria-label="Secciones" groups={GROUPS} activeId="historial" collapsible />);
    expect(screen.getByRole("button", { name: "Resultados 1" })).toHaveAttribute("aria-expanded", "true");
  });

  it("collapsible and controlled: openGroupIds decides, onOpenGroupIdsChange reports", async () => {
    const onChange = vi.fn();
    const Controlled = () => {
      const [open, setOpen] = useState<string[]>(["resultados"]);
      return (
        <KapiNav
          aria-label="Secciones"
          groups={GROUPS}
          collapsible
          openGroupIds={open}
          onOpenGroupIdsChange={(ids) => {
            onChange(ids);
            setOpen(ids);
          }}
        />
      );
    };
    const { user } = renderKapi(<Controlled />);
    expect(screen.getByRole("button", { name: "Resultados 1" })).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "General 2" }));
    expect(onChange).toHaveBeenLastCalledWith(["resultados", "general"]);
    expect(screen.getByRole("button", { name: "General 2" })).toHaveAttribute("aria-expanded", "true");
  });

  describe("singleOpen", () => {
    const lists = () => screen.queryAllByRole("list").map((l) => l.getAttribute("aria-labelledby"));
    const head = (name: RegExp) => screen.getByRole("button", { name });
    const expanded = () =>
      screen
        .getAllByRole("button")
        .filter((b) => b.getAttribute("aria-expanded") === "true")
        .map((b) => b.textContent);

    it("opening a group closes the other, keeps focus on its header, and it can be closed", async () => {
      const onChange = vi.fn();
      const { user } = renderKapi(
        <KapiNav groups={GROUPS} activeId="datos" collapsible singleOpen onOpenGroupIdsChange={onChange} />
      );
      expect(expanded()).toEqual(["General 2"]);
      await user.click(head(/Cursada/));
      expect(expanded()).toEqual(["Cursada 3"]);
      expect(head(/Cursada/)).toHaveFocus();
      expect(onChange).toHaveBeenLastCalledWith(["cursada"]);
      await user.click(head(/Cursada/));
      expect(lists()).toEqual([]);
      expect(onChange).toHaveBeenLastCalledWith([]);
    });

    it("the group of a new active link is left as the only one open", () => {
      const { rerender } = renderKapi(<KapiNav groups={GROUPS} activeId="datos" collapsible singleOpen />);
      rerender(<KapiNav groups={GROUPS} activeId="historial" collapsible singleOpen />);
      expect(expanded()).toEqual(["Resultados 1"]);
    });

    it("reopens the group of the active link when it changes inside a group the user left closed", async () => {
      const props = { groups: GROUPS, collapsible: true, singleOpen: true };
      const { user, rerender } = renderKapi(<KapiNav {...props} activeId="datos" />);
      await user.click(head(/Cursada/));
      rerender(<KapiNav {...props} activeId="datos" />);
      expect(expanded()).toEqual(["Cursada 3"]);
      rerender(<KapiNav {...props} activeId="resumen" />);
      expect(expanded()).toEqual(["General 2"]);
    });

    it("closes every group when the active link is no longer in one of them", () => {
      const props = { groups: GROUPS, collapsible: true, singleOpen: true };
      const { rerender } = renderKapi(<KapiNav {...props} activeId="datos" />);
      rerender(<KapiNav {...props} activeId="fuera" />);
      expect(expanded()).toEqual([]);
      rerender(<KapiNav {...props} activeId="datos" />);
      expect(expanded()).toEqual(["General 2"]);
    });

    it("on mount defaultOpenGroupIds wins, and only its first id counts", () => {
      renderKapi(
        <KapiNav
          groups={GROUPS}
          activeId="datos"
          collapsible
          singleOpen
          defaultOpenGroupIds={["cursada", "resultados"]}
        />
      );
      expect(expanded()).toEqual(["Cursada 3"]);
    });

    it("controlled: reports one id and draws only what it is given", async () => {
      const onChange = vi.fn();
      const props = { groups: GROUPS, collapsible: true, singleOpen: true, onOpenGroupIdsChange: onChange };
      const { user, rerender } = renderKapi(<KapiNav {...props} openGroupIds={["general"]} />);
      await user.click(head(/Resultados/));
      expect(onChange).toHaveBeenCalledExactlyOnceWith(["resultados"]);
      expect(expanded()).toEqual(["General 2"]);
      rerender(<KapiNav {...props} openGroupIds={["resultados"]} />);
      expect(expanded()).toEqual(["Resultados 1"]);
    });

    it("searching shows every match; clearing goes back to one group", async () => {
      const { user } = renderKapi(
        <KapiNav groups={GROUPS} activeId="datos" collapsible singleOpen searchable />
      );
      await user.type(screen.getByRole("searchbox"), "academico");
      expect(expanded()).toHaveLength(2);
      await user.clear(screen.getByRole("searchbox"));
      expect(expanded()).toEqual(["General 2"]);
    });

    it("scrolls by what the header moved, so it stays under the pointer", async () => {
      const { user } = renderKapi(<KapiNav groups={GROUPS} activeId="datos" collapsible singleOpen />);
      const target = head(/Cursada/);
      vi.spyOn(target, "getBoundingClientRect").mockImplementation(
        () => new DOMRect(0, target.getAttribute("aria-expanded") === "true" ? 100 : 300, 200, 40)
      );
      const page = document.scrollingElement ?? document.documentElement;
      page.scrollTop = 500;
      Object.defineProperty(document, "scrollingElement", { value: page, configurable: true });
      await user.click(target);
      expect(page.scrollTop).toBe(300);
      page.scrollTop = 0;
      Reflect.deleteProperty(document, "scrollingElement");
    });
  });

  it("searchable: filters across groups ignoring accents and case and shows matching groups open", async () => {
    const { user } = renderKapi(
      <KapiNav aria-label="Secciones" groups={GROUPS} activeId="resumen" collapsible searchable />
    );
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    await user.type(screen.getByRole("searchbox", { name: "Buscar" }), "ACADEMICO");
    expect(linkTexts(nav)).toEqual(["Calendario académico", "Historial académico"]);
    expect(screen.getByRole("button", { name: "Cursada 1" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Resultados 1" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByRole("button", { name: /^General/ })).toBeNull();
  });

  it("searchable: says so when nothing matches, with the text from labels", async () => {
    const { user } = renderKapi(
      <KapiNav
        aria-label="Secciones"
        groups={GROUPS}
        searchable
        labels={{
          search: "Buscar sección",
          searchPlaceholder: "Buscar sección…",
          noResults: "Ninguna sección coincide."
        }}
      />
    );
    const box = screen.getByRole("searchbox", { name: "Buscar sección" });
    expect(box).toHaveAttribute("placeholder", "Buscar sección…");
    await user.type(box, "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("Ninguna sección coincide.");
    await user.clear(box);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getAllByRole("list")).toHaveLength(3);
  });

  it("without collapsible the group labels are fixed titles and every link is visible", () => {
    renderKapi(<KapiNav aria-label="Secciones" groups={GROUPS} />);
    expect(screen.queryByRole("button", { name: /^General/ })).toBeNull();
    expect(screen.getByRole("list", { name: "General" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
  });

  it("takes its search texts from the locale provider under the `nav` key", () => {
    renderKapi(
      <KapiLocaleProvider locale="en" labels={{ nav: { search: "Search sections" } }}>
        <KapiNav aria-label="Sections" groups={GROUPS} searchable />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Search sections" })).toBeInTheDocument();
  });
});
