import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyFacetedSearch } from "./CapyFacetedSearch";
import type { CapyFacet, CapyFacetChip } from "./facetedSearchLogic";

const Harness = ({ onText }: { onText?: (t: string) => void }) => {
  const [chips, setChips] = useState<CapyFacetChip[]>([]);
  const add = (key: string, label: string) =>
    setChips((cs) => [
      ...cs,
      { key, label, onRemove: () => setChips((all) => all.filter((c) => c.key !== key)) }
    ]);
  const facets: CapyFacet[] = [
    {
      key: "estado",
      label: "Estado",
      kind: "list",
      options: [
        { value: "pend", label: "Pendiente" },
        { value: "ok", label: "Aprobado" }
      ],
      apply: (v) => add(`estado-${v}`, `Estado: ${v === "ok" ? "Aprobado" : "Pendiente"}`)
    },
    { key: "desde", label: "Fecha desde", kind: "date", apply: (v) => add("desde", `Desde: ${v}`) },
    { key: "urg", label: "Urgente", kind: "flag", apply: () => add("urg", "Urgente") }
  ];
  return <CapyFacetedSearch facets={facets} chips={chips} onText={onText ?? (() => {})} />;
};

const combo = () => screen.getByRole("combobox", { name: "Buscar o filtrar" });
const activeOption = () => {
  const id = combo().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("CapyFacetedSearch (DOM)", () => {
  it("es una región search; al enfocar el combobox abre el listbox de facetas", async () => {
    const { user } = renderSuave(<Harness />);
    expect(screen.getByRole("search")).toBeInTheDocument();
    await user.click(combo());
    expect(combo()).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Buscar o filtrar" });
    expect(combo()).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Estado · elegir valor…",
      "Fecha desde · elegir valor…",
      "Urgente"
    ]);
  });

  it("texto libre + Enter llama onText y limpia", async () => {
    const onText = vi.fn();
    const { user } = renderSuave(<Harness onText={onText} />);
    await user.click(combo());
    await user.keyboard("ana{Enter}");
    expect(onText).toHaveBeenCalledWith("ana");
    expect(combo()).toHaveValue("");
  });

  it("flechas + Enter: faceta lista → opción → chip removible; el foco vuelve al campo", async () => {
    const { user } = renderSuave(<Harness />);
    await user.click(combo());
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Estado");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("listbox", { name: "Estado" })).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Aprobado");
    await user.keyboard("{Enter}");
    expect(screen.getByText("Estado: Aprobado")).toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Quitar Estado: Aprobado" }));
    expect(screen.queryByText("Estado: Aprobado")).not.toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
  });

  it("una faceta flag se aplica directo; Backspace con el campo vacío quita el último chip", async () => {
    const { user } = renderSuave(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(screen.getByText("Urgente")).toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
    await user.keyboard("{Backspace}");
    expect(screen.queryByRole("button", { name: "Quitar Urgente" })).not.toBeInTheDocument();
  });

  it("Escape suelta la faceta pendiente y, sin pendiente, cierra el menú", async () => {
    const { user } = renderSuave(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Estado/ }));
    expect(screen.getByRole("listbox", { name: "Estado" })).toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(screen.getByRole("listbox", { name: "Buscar o filtrar" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
  });

  it("una faceta fecha muestra su campo nombrado y Escape vuelve al combobox", async () => {
    const { user } = renderSuave(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Fecha desde/ }));
    const date = await screen.findByRole("textbox", { name: "Valor de Fecha desde" });
    await waitFor(() => expect(date).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(combo()).toHaveFocus());
  });

  it("no tiene violaciones de axe (cerrado, abierto y con chips)", async () => {
    const { user, container } = renderSuave(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(combo());
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
