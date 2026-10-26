import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFacetedSearch } from "./KapiFacetedSearch";
import type { KapiFacet, KapiFacetOption } from "./facetedSearchLogic";

const deferred = <T,>() => {
  let settle: (v: T) => void = () => {};
  let fail: (e: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    settle = res;
    fail = rej;
  });
  return { promise, settle, fail };
};

const facetaAsync = (loadOptions: KapiFacet["loadOptions"], apply = vi.fn()): KapiFacet[] => [
  { key: "carrera", label: "Carrera", kind: "list", loadOptions, apply }
];

/** Abre el menú y elige la faceta, que es lo que la vuelve pendiente y dispara la carga. */
const elegirFaceta = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: /Carrera/ }));
};

describe("KapiFacetedSearch (DOM): opciones que vienen del servidor", () => {
  it("avisa que está buscando y después muestra lo que trajo, sin filtrar de nuevo", async () => {
    const d = deferred<KapiFacetOption[]>();
    const load = vi.fn(() => d.promise);
    const { user, container } = renderKapi(
      <KapiFacetedSearch facets={facetaAsync(load)} chips={[]} onText={vi.fn()} loadDelay={0} />
    );
    await elegirFaceta(user);
    // La promesa la resuelve el test, así que el estado intermedio se puede mirar sin carreras.
    expect(await screen.findByText("Buscando…")).toBeInTheDocument();

    d.settle([
      { value: "inf", label: "Ingeniería" },
      { value: "psi", label: "Psicología" }
    ]);
    // Lo que devuelve el servidor se muestra tal cual: el filtro ya lo hizo él.
    expect(await screen.findByRole("option", { name: /Ingeniería/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Psicología/ })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("si la carga falla lo dice, en vez de quedar como “sin opciones”", async () => {
    const load = vi.fn(() => Promise.reject(new Error("502")));
    const { user } = renderKapi(
      <KapiFacetedSearch facets={facetaAsync(load)} chips={[]} onText={vi.fn()} loadDelay={0} />
    );
    await elegirFaceta(user);
    expect(await screen.findByText("No se pudieron cargar los valores")).toBeInTheDocument();
    expect(screen.queryByText("Sin opciones")).toBeNull();
  });

  it("un throw sincrónico de loadOptions se trata como un rechazo y no escapa del timer", async () => {
    const load = vi.fn(() => {
      throw new Error("explotó al armar el pedido");
    }) as unknown as KapiFacet["loadOptions"];
    const { user } = renderKapi(
      <KapiFacetedSearch facets={facetaAsync(load)} chips={[]} onText={vi.fn()} loadDelay={0} />
    );
    await elegirFaceta(user);
    expect(await screen.findByText("No se pudieron cargar los valores")).toBeInTheDocument();
  });

  it("una respuesta vieja que llega tarde no pisa a la nueva, y el pedido viejo se aborta", async () => {
    const primera = deferred<KapiFacetOption[]>();
    const segunda = deferred<KapiFacetOption[]>();
    const señales: AbortSignal[] = [];
    let n = 0;
    const load = vi.fn((_q: string, ctx: { signal: AbortSignal }) => {
      señales.push(ctx.signal);
      n += 1;
      return n === 1 ? primera.promise : segunda.promise;
    });

    const { user } = renderKapi(
      <KapiFacetedSearch facets={facetaAsync(load)} chips={[]} onText={vi.fn()} loadDelay={0} />
    );
    await elegirFaceta(user);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));

    await user.type(screen.getByRole("combobox"), "i");
    await waitFor(() => expect(load.mock.calls.length).toBeGreaterThan(1));
    // Empezar otro aborta el anterior: nadie queda esperando una respuesta que ya no importa.
    expect(señales[0]?.aborted).toBe(true);

    segunda.settle([{ value: "inf", label: "Ingeniería" }]);
    expect(await screen.findByRole("option", { name: /Ingeniería/ })).toBeInTheDocument();

    // La vieja resuelve después y no cambia nada.
    primera.settle([{ value: "viejo", label: "Resultado viejo" }]);
    await waitFor(() => expect(screen.queryByText("Resultado viejo")).toBeNull());
    expect(screen.getByRole("option", { name: /Ingeniería/ })).toBeInTheDocument();
  });

  it("al cerrar el menú aborta lo que esté en vuelo", async () => {
    const d = deferred<KapiFacetOption[]>();
    const señales: AbortSignal[] = [];
    const load = vi.fn((_q: string, ctx: { signal: AbortSignal }) => {
      señales.push(ctx.signal);
      return d.promise;
    });
    const { user } = renderKapi(
      <KapiFacetedSearch facets={facetaAsync(load)} chips={[]} onText={vi.fn()} loadDelay={0} />
    );
    await elegirFaceta(user);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(señales[0]?.aborted).toBe(true));
  });

  it("una faceta con `options` sigue filtrando localmente, sin pedir nada", async () => {
    const local: KapiFacet[] = [
      {
        key: "estado",
        label: "Estado",
        kind: "list",
        options: [
          { value: "a", label: "Aprobado" },
          { value: "p", label: "Pendiente" }
        ],
        apply: vi.fn()
      }
    ];
    const { user } = renderKapi(<KapiFacetedSearch facets={local} chips={[]} onText={vi.fn()} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Estado/ }));
    await user.type(screen.getByRole("combobox"), "apro");
    expect(await screen.findByRole("option", { name: /Aprobado/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Pendiente/ })).toBeNull();
  });
});
