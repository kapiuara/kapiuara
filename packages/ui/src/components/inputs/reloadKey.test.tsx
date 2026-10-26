import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "./KapiSelect";
import { KapiFacetedSearch } from "./KapiFacetedSearch";
import type { KapiFacet, KapiFacetOption } from "./facetedSearchLogic";

/* `reloadKey` existe porque lo que cargó `loadOptions` vive ADENTRO del componente: sin esto, la
   única forma de refrescarlo era desmontarlo. Los datos que el consumidor ya tiene se refrescan
   pasando props nuevas, y para eso no hace falta nada. */

describe("reloadKey: volver a pedir lo que el componente cargó solo", () => {
  it("KapiSelect vuelve a pedir cuando cambia, y no antes", async () => {
    let n = 0;
    const load = vi.fn(async () => {
      n += 1;
      return [{ value: `v${n}`, label: `Opción ${n}` }];
    });

    const { user, rerender } = renderKapi(
      <KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} />
    );
    await user.click(screen.getByRole("combobox"));
    expect(await screen.findByRole("option", { name: "Opción 1" })).toBeInTheDocument();
    const llamadas = load.mock.calls.length;

    // Un re-render con la MISMA clave no vuelve a pedir: no es una invalidación.
    rerender(<KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} reloadKey={1} />);
    rerender(<KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} reloadKey={1} />);
    expect(load.mock.calls.length).toBe(llamadas);

    rerender(<KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} reloadKey={2} />);
    expect(await screen.findByRole("option", { name: "Opción 2" })).toBeInTheDocument();
  });

  it("la búsqueda facetada vuelve a pedir los valores de la faceta pendiente", async () => {
    let n = 0;
    const load = vi.fn(async (): Promise<KapiFacetOption[]> => {
      n += 1;
      return [{ value: `c${n}`, label: `Carrera ${n}` }];
    });
    const facets: KapiFacet[] = [
      { key: "carrera", label: "Carrera", kind: "list", loadOptions: load, apply: vi.fn() }
    ];
    const vista = (key: number) => (
      <KapiFacetedSearch facets={facets} chips={[]} onText={vi.fn()} loadDelay={0} reloadKey={key} />
    );

    const { user, rerender } = renderKapi(vista(1));
    await user.click(screen.getByRole("combobox"));
    // La fila de la faceta trae la pista "· elegir valor…", así que se busca por prefijo.
    await user.click((await screen.findAllByRole("option", { name: /^Carrera/ }))[0]!);
    expect(await screen.findByRole("option", { name: /Carrera 1/ })).toBeInTheDocument();

    rerender(vista(2));
    expect(await screen.findByRole("option", { name: /Carrera 2/ })).toBeInTheDocument();
  });

  it("sin `reloadKey` nada cambia: un re-render no dispara pedidos de más", async () => {
    const load = vi.fn(async () => [{ value: "a", label: "Una" }]);
    const { user, rerender } = renderKapi(
      <KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} />
    );
    await user.click(screen.getByRole("combobox"));
    await screen.findByRole("option", { name: "Una" });
    const llamadas = load.mock.calls.length;

    rerender(<KapiSelect value={null} onChange={vi.fn()} loadOptions={load} loadDelay={0} />);
    await waitFor(() => expect(load.mock.calls.length).toBe(llamadas));
  });
});
