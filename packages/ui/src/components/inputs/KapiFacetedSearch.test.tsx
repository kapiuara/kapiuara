import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFacetedSearch } from "./KapiFacetedSearch";
import type { KapiFacet, KapiFacetChip } from "./facetedSearchLogic";

const Harness = ({
  onText,
  clearAll = false,
  onRange
}: {
  onText?: (t: string) => void;
  clearAll?: boolean;
  onRange?: (v: string) => void;
}) => {
  const [chips, setChips] = useState<KapiFacetChip[]>([]);
  const add = (key: string, label: string) =>
    setChips((cs) => [
      ...cs,
      { key, label, onRemove: () => setChips((all) => all.filter((c) => c.key !== key)) }
    ]);
  const facets: KapiFacet[] = [
    {
      key: "estado",
      label: "Estado",
      kind: "list",
      options: [
        { value: "pend", label: "Pendiente", count: 4 },
        { value: "ok", label: "Aprobado" }
      ],
      apply: (v) => add(`estado-${v}`, `Estado: ${v === "ok" ? "Aprobado" : "Pendiente"}`)
    },
    { key: "desde", label: "Fecha desde", kind: "date", apply: (v) => add("desde", `Desde: ${v}`) },
    { key: "urg", label: "Urgente", kind: "flag", apply: () => add("urg", "Urgente") },
    {
      key: "creado",
      label: "Creado",
      kind: "dateRange",
      apply: (v) => {
        onRange?.(v);
        add("creado", `Creado: ${v}`);
      }
    }
  ];
  return (
    <KapiFacetedSearch
      facets={facets}
      chips={chips}
      onText={onText ?? (() => {})}
      onClearAll={clearAll ? () => setChips([]) : undefined}
    />
  );
};

const combo = () => screen.getByRole("combobox", { name: "Buscar o filtrar" });
const activeOption = () => {
  const id = combo().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("KapiFacetedSearch (DOM)", () => {
  it("es una región search; al enfocar el combobox abre el listbox de facetas", async () => {
    const { user } = renderKapi(<Harness />);
    expect(screen.getByRole("search")).toBeInTheDocument();
    await user.click(combo());
    expect(combo()).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Buscar o filtrar" });
    expect(combo()).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Estado · elegir valor…",
      "Fecha desde · elegir valor…",
      "Urgente",
      "Creado · elegir valor…"
    ]);
  });

  it("texto libre + Enter llama onText y limpia", async () => {
    const onText = vi.fn();
    const { user } = renderKapi(<Harness onText={onText} />);
    await user.click(combo());
    await user.keyboard("ana{Enter}");
    expect(onText).toHaveBeenCalledWith("ana");
    expect(combo()).toHaveValue("");
  });

  it("flechas + Enter: faceta lista → opción → chip removible; el foco vuelve al campo", async () => {
    const { user } = renderKapi(<Harness />);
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
    const { user } = renderKapi(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(screen.getByText("Urgente")).toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
    await user.keyboard("{Backspace}");
    expect(screen.queryByRole("button", { name: "Quitar Urgente" })).not.toBeInTheDocument();
  });

  it("Escape suelta la faceta pendiente y, sin pendiente, cierra el menú", async () => {
    const { user } = renderKapi(<Harness />);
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
    const { user } = renderKapi(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Fecha desde/ }));
    const date = await screen.findByRole("textbox", { name: "Valor de Fecha desde" });
    await waitFor(() => expect(date).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(combo()).toHaveFocus());
  });

  it("una opción con count lo muestra y lo lee (Pendiente, 4); sin count, solo el label", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Estado/ }));
    const pend = screen.getByRole("option", { name: "Pendiente, 4" });
    expect(pend.querySelector(".kapi-facets__count")).toHaveTextContent("4");
    expect(screen.getByRole("option", { name: "Aprobado" }).querySelector(".kapi-facets__count")).toBeNull();
    await user.click(pend);
    expect(screen.getByText("Estado: Pendiente")).toBeInTheDocument();
  });

  it("Limpiar todo: solo con onClearAll y algún chip; llama onClearAll y devuelve el foco", async () => {
    const { user } = renderKapi(<Harness clearAll />);
    expect(screen.queryByRole("button", { name: "Limpiar todo" })).not.toBeInTheDocument();
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(screen.getByRole("button", { name: "Quitar Urgente" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpiar todo" }));
    expect(screen.queryByRole("button", { name: "Quitar Urgente" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpiar todo" })).not.toBeInTheDocument();
    await waitFor(() => expect(combo()).toHaveFocus());
  });

  it("sin onClearAll no hay botón Limpiar todo aunque haya chips (comportamiento previo)", async () => {
    const { user } = renderKapi(<Harness />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(screen.getByRole("button", { name: "Quitar Urgente" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpiar todo" })).not.toBeInTheDocument();
  });

  it("una faceta dateRange pide el rango en un solo campo y aplica yyyy-mm-dd/yyyy-mm-dd", async () => {
    const onRange = vi.fn();
    const { user } = renderKapi(<Harness onRange={onRange} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Creado/ }));
    const range = await screen.findByRole("textbox", { name: "Valor de Creado" });
    await waitFor(() => expect(range).toHaveFocus());
    await user.type(range, "01/03/2026 – 15/03/2026");
    await user.tab();
    expect(onRange).toHaveBeenCalledWith("2026-03-01/2026-03-15");
    expect(screen.getByText("Creado: 2026-03-01/2026-03-15")).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (cerrado, abierto y con chips)", async () => {
    const { user, container } = renderKapi(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(combo());
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("nombre accesible de la región", () => {
  it("nombra la región role=search por defecto", () => {
    // Sin nombre, dos búsquedas en la misma página son indistinguibles (axe: landmark-unique).
    renderKapi(<KapiFacetedSearch facets={[]} chips={[]} onText={() => {}} />);
    expect(screen.getByRole("search")).toHaveAccessibleName("Búsqueda");
  });

  it("el aria-label del consumidor gana", () => {
    renderKapi(<KapiFacetedSearch facets={[]} chips={[]} onText={() => {}} aria-label="Filtrar trámites" />);
    expect(screen.getByRole("search")).toHaveAccessibleName("Filtrar trámites");
  });
});

describe("chip con value", () => {
  it("dibuja `label: value` y el botón de quitar lo anuncia igual", () => {
    const chips = [
      { key: "carrera", label: "Carrera", value: "Abogacía", onRemove: () => {} },
      { key: "carrera", label: "Carrera", value: "Civil", onRemove: () => {} }
    ];
    renderKapi(<KapiFacetedSearch facets={[]} chips={chips} onText={() => {}} />);
    expect(screen.getByText("Carrera: Abogacía")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Carrera: Abogacía" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Carrera: Civil" })).toBeInTheDocument();
  });

  it("sin value dibuja el label solo", () => {
    renderKapi(
      <KapiFacetedSearch
        facets={[]}
        chips={[{ key: "u", label: "Urgentes", onRemove: () => {} }]}
        onText={() => {}}
      />
    );
    expect(screen.getByRole("button", { name: "Quitar Urgentes" })).toBeInTheDocument();
  });
});
