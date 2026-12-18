import { useState } from "react";
import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";
import { KapiButton } from "../inputs/KapiButton";

/*
 * Un render que no cambia nada para el usuario no debe tocar el DOM del header.
 *
 * `measureHeights` mide los dos altos agregando y sacando clases, así que cada corrida del efecto de
 * medición es visible para cualquier `MutationObserver` del consumidor sobre ese subárbol. El
 * efecto dependía de la IDENTIDAD de `actions`, `meta`, `subtitle`… que escritos inline son objetos
 * nuevos en cada render: un consumidor que reaccionaba a esas mutaciones con un `setState` entraba
 * en un lazo (mutación → setState → render → efecto → mutación). Medido antes del arreglo: 4
 * mutaciones de `class` por render del padre, sobre un padre que renderiza una vez.
 */

let observer: MutationObserver | undefined;
afterEach(() => observer?.disconnect());

/** Observa TODO lo observable del subárbol: atributos (sin filtro), hijos y texto. */
const watch = (target: Node, init: MutationObserverInit) => {
  const records: MutationRecord[] = [];
  observer = new MutationObserver((r) => records.push(...r));
  observer.observe(target, init);
  return () => {
    records.push(...observer!.takeRecords());
    return records;
  };
};

function Parent({ label = "Nuevo" }: { label?: string }) {
  const [, setN] = useState(0);
  return (
    <div data-testid="host">
      <button type="button" onClick={() => setN((n) => n + 1)}>
        render
      </button>
      {/* Todo inline a propósito: son objetos nuevos en cada render. */}
      <KapiPageHeader
        sticky
        title="Actas"
        subtitle={<span>Subtítulo</span>}
        meta={<span>Meta</span>}
        chip={<span>Chip</span>}
        breadcrumbs={[{ label: "Inicio" }, { label: "Actas" }]}
        actions={
          <>
            <KapiButton>Exportar</KapiButton>
            <KapiButton>{label}</KapiButton>
          </>
        }
      />
    </div>
  );
}

describe("KapiPageHeader · medir no ensucia el DOM observado", () => {
  it("un render del padre sin cambios reales emite cero mutaciones de class", async () => {
    const { user } = renderKapi(<Parent />);
    const flush = watch(screen.getByTestId("host"), {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"]
    });
    await user.click(screen.getByRole("button", { name: "render" }));
    expect(flush()).toHaveLength(0);
  });

  it("tampoco emite mutaciones de ningún otro tipo (atributos sin filtro, hijos, texto)", async () => {
    const { user } = renderKapi(<Parent />);
    const flush = watch(screen.getByTestId("host"), {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true
    });
    await user.click(screen.getByRole("button", { name: "render" }));
    await user.click(screen.getByRole("button", { name: "render" }));
    expect(flush().map((r) => `${r.type}:${r.attributeName ?? ""}`)).toEqual([]);
  });

  it("sigue midiendo cuando el contenido cambia de verdad", () => {
    const { rerender } = renderKapi(<Parent label="Uno" />);
    const header = screen.getByRole("banner");
    const flush = watch(header, { attributes: true, attributeFilter: ["class"] });
    act(() => {
      rerender(<Parent label="Un rótulo bastante más largo" />);
    });
    // La medición pone y saca la clase `--measuring`: si no corrió, el alto quedó viejo.
    expect(flush().length).toBeGreaterThan(0);
  });
});
