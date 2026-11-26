import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSteps } from "./KapiSteps";

const circuit = [
  { id: "inicio", label: "Iniciado", description: "Mesa de entradas" },
  { id: "revision", label: "En revisión" },
  { id: "firma", label: "A la firma" },
  { id: "cierre", label: "Cerrado" }
];

describe("KapiSteps (DOM)", () => {
  it("es una lista ordenada con un ítem por paso y aria-current en el actual", () => {
    renderKapi(<KapiSteps steps={circuit} current="revision" aria-label="Circuito del trámite" />);
    const list = screen.getByRole("list", { name: "Circuito del trámite" });
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items.filter((li) => li.hasAttribute("aria-current"))).toHaveLength(1);
    expect(screen.getByText("Mesa de entradas")).toBeInTheDocument();
  });

  it("anuncia el estado de cada paso con texto oculto (labels por defecto)", () => {
    renderKapi(<KapiSteps steps={circuit} current="revision" />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Completado");
    expect(items[1]).toHaveTextContent("En curso");
    expect(items[2]).toHaveTextContent("Pendiente");
    expect(items[0]).toHaveClass("is-complete");
    expect(items[2]).toHaveClass("is-upcoming");
  });

  it("status explícito gana (error) y labels parciales pisan los defaults", () => {
    renderKapi(
      <KapiSteps
        steps={[
          { id: "a", label: "Iniciado" },
          { id: "b", label: "Revisión", status: "error" }
        ]}
        current="b"
        labels={{ error: "Rechazado" }}
      />
    );
    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveClass("is-error");
    expect(items[1]).toHaveTextContent("Rechazado");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("Completado");
  });

  it("orientación horizontal y tamaño sm por clase; passthrough nativo en el <ol>", () => {
    renderKapi(
      <KapiSteps steps={circuit} orientation="horizontal" size="sm" className="extra" id="pasos" data-x="1" />
    );
    const list = screen.getByRole("list");
    expect(list).toHaveClass("kapi-steps", "kapi-steps--horizontal", "kapi-steps--sm", "extra");
    expect(list).toHaveAttribute("id", "pasos");
    expect(list).toHaveAttribute("data-x", "1");
  });

  it("no tiene violaciones de axe (vertical y horizontal)", async () => {
    const { container, rerender } = renderKapi(
      <KapiSteps steps={circuit} current="firma" aria-label="Circuito" />
    );
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiSteps steps={circuit} current="firma" orientation="horizontal" aria-label="Circuito" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSteps seleccionable (DOM)", () => {
  it("SIN onSelect no hay ningún botón: el camino de solo lectura no cambia", () => {
    // Control del resto del bloque. `KapiSteps` nació de solo lectura y sigue siéndolo por
    // defecto: si esto se rompe, el componente se volvió interactivo para todos los que ya lo
    // usan, y eso se vería como un cambio de markup y de foco que nadie pidió.
    renderKapi(<KapiSteps steps={circuit} current="revision" aria-label="Circuito" />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("con onSelect cada paso es un botón y al apretarlo avisa con su id", async () => {
    const vistos: string[] = [];
    const { user } = renderKapi(
      <KapiSteps
        steps={circuit}
        current="revision"
        onSelect={(id) => vistos.push(id)}
        aria-label="Circuito"
      />
    );
    const botones = screen.getAllByRole("button");
    expect(botones).toHaveLength(4);
    await user.click(screen.getByRole("button", { name: /A la firma/ }));
    await user.click(screen.getByRole("button", { name: /Iniciado/ }));
    expect(vistos).toEqual(["firma", "inicio"]);
  });

  it("el nombre accesible del botón lleva el label Y el estado", () => {
    renderKapi(<KapiSteps steps={circuit} current="revision" onSelect={() => {}} />);
    // El estado viaja en el texto oculto; si el botón no lo envuelve, la persona que usa un
    // lector de pantalla oye "En revisión" sin saber que es el paso en curso.
    // El estado va al FINAL. En el medio partía el texto visible en dos, y entonces ese texto
    // dejaba de ser una sub-cadena del nombre: `label-content-name-mismatch` (WCAG 2.5.3).
    expect(screen.getByRole("button", { name: "2 En revisión (En curso)" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Iniciado Mesa de entradas (Completado)" })
    ).toBeInTheDocument();
  });

  it("el número del marcador SÍ entra al nombre accesible, y separado", () => {
    /*
     * Esto estaba al revés hasta 0.23.1, y el motivo del cambio importa.
     *
     * Antes el marcador quedaba fuera del nombre para que el paso no se anunciara
     * "2En revisión(En curso)". El problema real de ahí no era el dígito: era que el algoritmo
     * concatena los nodos SIN separador. Con espacios de texto reales entre las partes, el nombre
     * lee "2 En revisión (En curso)" y el dígito deja de molestar.
     *
     * Y tiene que estar: el número se VE. Un nombre accesible que no contiene el texto visible
     * incumple «Label in Name» (WCAG 2.5.3) y deja el paso inalcanzable por comando de voz.
     */
    renderKapi(<KapiSteps steps={circuit} current="revision" onSelect={() => {}} />);
    const boton = screen.getByRole("button", { name: "2 En revisión (En curso)" });
    expect(boton.textContent).toContain("2");
  });

  it("se activa con teclado: Enter y Espacio, y se llega con Tab", async () => {
    const vistos: string[] = [];
    const { user } = renderKapi(
      <KapiSteps steps={circuit} current="inicio" onSelect={(id) => vistos.push(id)} />
    );
    await user.tab();
    expect(screen.getByRole("button", { name: /Iniciado/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard(" ");
    expect(vistos).toEqual(["inicio", "revision"]);
  });

  it("un paso con disabled no se puede apretar ni recibe el foco, y los demás siguen andando", async () => {
    const vistos: string[] = [];
    const pasos = [
      { id: "a", label: "Uno" },
      { id: "b", label: "Dos", disabled: true },
      { id: "c", label: "Tres" }
    ];
    const { user } = renderKapi(<KapiSteps steps={pasos} current="a" onSelect={(id) => vistos.push(id)} />);
    const dos = screen.getByRole("button", { name: /Dos/ });
    expect(dos).toBeDisabled();
    await user.click(dos);
    expect(vistos).toEqual([]);
    // El teclado lo saltea solo porque es un <button disabled>, no por lógica propia.
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: /Tres/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(vistos).toEqual(["c"]);
  });

  it("aria-current sigue en el <li>, no en el botón, y sigue habiendo uno solo", () => {
    renderKapi(<KapiSteps steps={circuit} current="firma" onSelect={() => {}} />);
    const items = screen.getAllByRole("listitem");
    expect(items[2]).toHaveAttribute("aria-current", "step");
    expect(items.filter((li) => li.hasAttribute("aria-current"))).toHaveLength(1);
    expect(screen.getByRole("button", { name: /A la firma/ })).not.toHaveAttribute("aria-current");
  });

  it("no tiene violaciones de axe con onSelect, en las dos orientaciones y con un paso deshabilitado", async () => {
    const pasos = [...circuit.slice(0, 3), { id: "cierre", label: "Cerrado", disabled: true }];
    const { container, rerender } = renderKapi(
      <KapiSteps steps={pasos} current="firma" onSelect={() => {}} aria-label="Circuito" />
    );
    expect(await axe(container)).toHaveNoViolations();
    rerender(
      <KapiSteps
        steps={pasos}
        current="firma"
        onSelect={() => {}}
        orientation="horizontal"
        aria-label="Circuito"
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
