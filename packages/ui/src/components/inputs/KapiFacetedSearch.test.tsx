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

const TextHarness = ({
  apply,
  onText,
  operators
}: {
  apply: (v: string, op: string) => void;
  onText?: () => void;
  operators?: KapiFacet["operators"];
}) => {
  const facet: KapiFacet = { key: "asunto", label: "Asunto", kind: "text", operators, apply };
  return <KapiFacetedSearch facets={[facet]} chips={[]} onText={onText ?? (() => {})} />;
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

describe("operadores de la faceta", () => {
  type Call = [string, string];
  const OpHarness = ({ calls }: { calls: Call[] }) => {
    const [chips, setChips] = useState<KapiFacetChip[]>([]);
    const add = (facet: string, label: string, v: string, op: KapiFacetChip["operator"]) => {
      calls.push([v, op ?? ""]);
      setChips((cs) => [
        ...cs,
        { key: `${facet}-${v}`, label, value: v, operator: op, onRemove: () => setChips([]) }
      ]);
    };
    const facets: KapiFacet[] = [
      {
        key: "nombre",
        label: "Nombre",
        kind: "list",
        options: [{ value: "ana", label: "Ana" }],
        operators: ["contains", "startsWith"],
        apply: (v, op) => add("nombre", "Nombre", v, op)
      },
      {
        key: "fecha",
        label: "Fecha",
        kind: "date",
        operators: ["gte", "lte"],
        apply: (v, op) => add("fecha", "Fecha", v, op)
      },
      {
        key: "flag",
        label: "Urgente",
        kind: "flag",
        operators: ["eq", "ne"],
        apply: (v, op) => add("flag", "Urgente", v, op)
      },
      {
        key: "uno",
        label: "Código",
        kind: "list",
        options: [{ value: "x", label: "X1" }],
        operators: ["startsWith"],
        apply: (v, op) => add("uno", "Código", v, op)
      },
      {
        key: "plain",
        label: "Estado",
        kind: "list",
        options: [{ value: "p", label: "Pendiente" }],
        apply: (v, op) => add("plain", "Estado", v, op)
      }
    ];
    return <KapiFacetedSearch facets={facets} chips={chips} onText={() => {}} />;
  };

  it("con teclado: faceta → operador → valor; el chip dice la comparación y apply recibe ambos", async () => {
    const calls: Call[] = [];
    const { user } = renderKapi(<OpHarness calls={calls} />);
    await user.click(combo());
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByRole("listbox", { name: "Nombre: Cómo comparar" })).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["contiene", "empieza con"]);
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(screen.getByRole("listbox", { name: "Nombre" })).toBeInTheDocument();
    expect(screen.getByText("Nombre empieza con:")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(calls).toEqual([["ana", "startsWith"]]);
    expect(screen.getByText("Nombre empieza con: ana")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Nombre empieza con: ana" })).toBeInTheDocument();
  });

  it("con mouse: el mismo camino de dos pasos", async () => {
    const calls: Call[] = [];
    const { user } = renderKapi(<OpHarness calls={calls} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Nombre/ }));
    await user.click(screen.getByRole("option", { name: "contiene" }));
    await user.click(screen.getByRole("option", { name: "Ana" }));
    expect(calls).toEqual([["ana", "contains"]]);
  });

  it("Backspace con el campo vacío suelta primero el operador y después la faceta", async () => {
    const { user } = renderKapi(<OpHarness calls={[]} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Nombre/ }));
    await user.click(screen.getByRole("option", { name: "contiene" }));
    expect(screen.getByText("Nombre contiene:")).toBeInTheDocument();
    await user.keyboard("{Backspace}");
    expect(screen.getByText("Nombre:")).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["contiene", "empieza con"]);
    await user.keyboard("{Backspace}");
    expect(screen.queryByText("Nombre:")).not.toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(5);
  });

  it("una faceta de fecha muestra el calendario recién después de elegir la comparación", async () => {
    const { user } = renderKapi(<OpHarness calls={[]} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Fecha/ }));
    expect(screen.queryByRole("textbox", { name: "Valor de Fecha" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "mayor o igual que" }));
    expect(await screen.findByRole("textbox", { name: "Valor de Fecha" })).toBeInTheDocument();
  });

  it("una faceta flag con operadores aplica apenas se elige la comparación", async () => {
    const calls: Call[] = [];
    const { user } = renderKapi(<OpHarness calls={calls} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Urgente" }));
    expect(calls).toEqual([]);
    await user.click(screen.getByRole("option", { name: "no es" }));
    expect(calls).toEqual([["true", "ne"]]);
    expect(screen.getByText("Urgente no es: true")).toBeInTheDocument();
  });

  it("con un solo operador no se pregunta, pero apply lo recibe", async () => {
    const calls: Call[] = [];
    const { user } = renderKapi(<OpHarness calls={calls} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Código/ }));
    expect(screen.getByRole("listbox", { name: "Código" })).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "X1" }));
    expect(calls).toEqual([["x", "startsWith"]]);
  });

  it("una faceta sin operators no cambió: sin paso extra, chip sin comparación, apply con eq", async () => {
    const calls: Call[] = [];
    const { user } = renderKapi(<OpHarness calls={calls} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Estado/ }));
    expect(screen.getByRole("listbox", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByText("Estado:")).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Pendiente" }));
    expect(calls).toEqual([["p", "eq"]]);
    expect(screen.getByText("Estado: p")).toBeInTheDocument();
  });

  it("no tiene violaciones de axe eligiendo la comparación ni con el chip puesto", async () => {
    const { user, container } = renderKapi(<OpHarness calls={[]} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: /Nombre/ }));
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("option", { name: "contiene" }));
    await user.click(screen.getByRole("option", { name: "Ana" }));
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("faceta de texto", () => {
    it("la lista dice «escribir texto…» y no «elegir valor…»", async () => {
      const { user } = renderKapi(<TextHarness apply={vi.fn()} />);
      await user.click(combo());
      expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Asunto · escribir texto…"]);
    });

    it("pendiente y con el campo vacío, el placeholder pide escribir; al soltarla vuelve el de siempre", async () => {
      const { user } = renderKapi(<TextHarness apply={vi.fn()} />);
      await user.click(combo());
      expect(combo()).toHaveAttribute("placeholder", "Buscar o filtrar…");
      await user.click(screen.getByRole("option", { name: /Asunto/ }));
      expect(screen.queryAllByRole("option")).toHaveLength(0);
      expect(combo()).toHaveAttribute("placeholder", "escribir texto…");
      await user.keyboard("{Backspace}");
      expect(combo()).toHaveAttribute("placeholder", "Buscar o filtrar…");
    });

    it("elegirla, escribir y Enter llama apply(texto, 'eq'), no onText, y limpia", async () => {
      const apply = vi.fn();
      const onText = vi.fn();
      const { user, container } = renderKapi(<TextHarness apply={apply} onText={onText} />);
      await user.click(combo());
      await user.click(screen.getByRole("option", { name: /Asunto/ }));
      await user.keyboard("beca  {Enter}");
      expect(apply).toHaveBeenCalledTimes(1);
      expect(apply).toHaveBeenCalledWith("beca", "eq");
      expect(onText).not.toHaveBeenCalled();
      expect(combo()).toHaveValue("");
      expect(await axe(container)).toHaveNoViolations();
    });

    it("con operadores, elige el operador y luego el texto; el click en «Buscar» también aplica", async () => {
      const apply = vi.fn();
      const { user, container } = renderKapi(
        <TextHarness apply={apply} operators={["contains", "startsWith"]} />
      );
      await user.click(combo());
      await user.click(screen.getByRole("option", { name: /Asunto/ }));
      await user.click(screen.getByRole("option", { name: "empieza con" }));
      expect(screen.queryAllByRole("option")).toHaveLength(0);
      await user.keyboard("be");
      expect(await axe(container)).toHaveNoViolations();
      await user.click(screen.getByRole("option", { name: "Buscar “be”" }));
      expect(apply).toHaveBeenCalledWith("be", "startsWith");
    });

    it("Enter con el campo vacío no aplica; Backspace suelta la faceta", async () => {
      const apply = vi.fn();
      const { user } = renderKapi(<TextHarness apply={apply} />);
      await user.click(combo());
      await user.click(screen.getByRole("option", { name: /Asunto/ }));
      await user.keyboard("{Enter}");
      expect(apply).not.toHaveBeenCalled();
      await user.keyboard("{Backspace}");
      expect(screen.queryByText("Asunto:")).not.toBeInTheDocument();
    });
  });
});

describe("menú sin opciones", () => {
  const open = async (loadOptions: () => Promise<{ value: string; label: string }[]>) => {
    const facets = [{ key: "sede", label: "Sede", kind: "list" as const, loadOptions, apply: () => {} }];
    const view = renderKapi(
      <KapiFacetedSearch
        facets={facets}
        chips={[]}
        onText={() => {}}
        loadDelay={0}
        classNames={{ status: "mio" }}
      />
    );
    await view.user.click(combo());
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    await view.user.click(screen.getByRole("option", { name: /Sede/ }));
    return { ...view, region };
  };

  it.each([
    ["cargando", () => new Promise<never>(() => {}), "Buscando…"],
    ["vacío", async () => [], "Sin opciones"],
    ["con error", async () => Promise.reject(new Error("x")), "No se pudieron cargar los valores"]
  ])("%s: lo anuncia y no deja un listbox vacío", async (_, load, text) => {
    const { container, region } = await open(load);
    const status = await screen.findByText(text);
    // La misma región de antes, con otro texto: es lo que un lector de pantalla anuncia.
    expect(status).toBe(region);
    expect(status).toHaveClass("mio");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(document.getElementById(combo().getAttribute("aria-controls")!)).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});
