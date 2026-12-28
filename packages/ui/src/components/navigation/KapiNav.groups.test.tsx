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
