import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiActionList, type KapiActionListGroup } from "./KapiActionList";

const GROUPS: KapiActionListGroup[] = [
  {
    id: "altas",
    label: "Altas",
    items: [
      { id: "alta", title: "Dar de alta", description: "Crea un registro nuevo.", icon: <svg /> },
      { id: "copia", title: "Duplicar", description: "Copia el registro.", disabled: true }
    ]
  },
  {
    id: "cuenta",
    label: "Cuenta y accesos",
    items: [
      {
        id: "acceso",
        title: "Vincular acceso",
        description: "Asocia el usuario del sistema.",
        tag: <span>Sin vincular</span>
      }
    ]
  }
];

describe("KapiActionList", () => {
  it("renders one titled region per group, each with a list of full-row buttons", async () => {
    const { container } = renderKapi(<KapiActionList groups={GROUPS} />);
    const altas = screen.getByRole("region", { name: "Altas" });
    expect(within(altas).getByRole("heading", { level: 3, name: "Altas" })).toBeInTheDocument();
    expect(within(altas).getAllByRole("listitem")).toHaveLength(2);
    const alta = within(altas).getByRole("button", { name: "Dar de alta" });
    expect(alta).toHaveAccessibleDescription("Crea un registro nuevo.");
    expect(within(altas).getByRole("button", { name: "Duplicar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Vincular acceso" })).toHaveAccessibleDescription(
      "Asocia el usuario del sistema. Sin vincular"
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("calls onSelect with the row id, and not for a disabled row", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiActionList groups={GROUPS} onSelect={onSelect} />);
    await user.click(screen.getByRole("button", { name: "Dar de alta" }));
    await user.click(screen.getByRole("button", { name: "Duplicar" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("alta");
  });

  it("items: one surface without a title; groupTitleAs sets the heading level", () => {
    const { unmount } = renderKapi(<KapiActionList items={[{ id: "a", title: "Uno" }]} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("button", { name: "Uno" })).toBeInTheDocument();
    unmount();
    renderKapi(<KapiActionList groups={GROUPS} groupTitleAs="h2" />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
  });

  it("searchable: filters by title and description across groups, ignoring accents and case", async () => {
    const { user } = renderKapi(<KapiActionList groups={GROUPS} searchable />);
    await user.type(screen.getByRole("searchbox", { name: "Buscar" }), "USUARIO");
    expect(screen.getAllByRole("button", { name: /./ }).filter((b) => b.closest("li"))).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Vincular acceso" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Altas" })).toBeNull();
  });

  it("searchable: says so when nothing matches", async () => {
    const { user } = renderKapi(
      <KapiActionList groups={GROUPS} searchable labels={{ noResults: "Nada por acá." }} />
    );
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("Nada por acá.");
  });

  it("takes its texts from the locale provider under the `actionList` key", () => {
    renderKapi(
      <KapiLocaleProvider locale="en" labels={{ actionList: { search: "Search actions" } }}>
        <KapiActionList groups={GROUPS} searchable />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Search actions" })).toBeInTheDocument();
  });

  it("`autoFocusSearch` starts in the search field; without it nothing takes the focus", () => {
    const { unmount } = renderKapi(<KapiActionList groups={GROUPS} searchable />);
    expect(document.body).toHaveFocus();
    unmount();
    renderKapi(<KapiActionList groups={GROUPS} searchable autoFocusSearch />);
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });
});
