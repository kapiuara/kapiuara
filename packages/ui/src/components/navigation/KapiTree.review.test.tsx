/* Los cuatro defectos que encontró la revisión de `gentle-ai` sobre T20.
 *
 * Están juntos acá, y no repartidos en los archivos de cada feature, porque tres de los cuatro sólo
 * aparecen al COMBINAR features que se escribieron por separado: cargar y reordenar, cargar y
 * plegar, renombrar y salir del árbol. Un archivo por feature no los iba a encontrar nunca, que es
 * justamente por qué los encontró una mirada de afuera y no mis tests.
 */

import { useState } from "react";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode, KapiTreeReorderDetail } from "./treeLogic";

const item = (name: string) => screen.getByRole("treeitem", { name });

const expand = async (user: { keyboard: (t: string) => Promise<void> }, name: string) => {
  item(name).focus();
  await user.keyboard("{ArrowRight}");
};
const collapse = async (user: { keyboard: (t: string) => Promise<void> }, name: string) => {
  item(name).focus();
  await user.keyboard("{ArrowLeft}");
};

describe("KapiTree · lo que encontró la revisión", () => {
  it("un `loadChildren` que tira sin ser async deja el nodo en error, no cargando para siempre", async () => {
    const NODES: KapiTreeNode[] = [{ id: "fac", label: "Facultades", hasChildren: true }];
    const { user } = renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={NODES}
        /* Una función NO async que valida y tira antes de construir el pedido. El README promete que
           un throw se trata como error con reintento, así que esto tiene que cumplirlo. */
        loadChildren={() => {
          throw new Error("node.data inválido");
        }}
      />
    );

    await expand(user, "Facultades");

    /* Sin arreglo la excepción se escapa del handler y el nodo queda con el spinner y `aria-busy`
       para siempre: `needsChildren` ve `loading: true` y no vuelve a pedir. */
    expect(await screen.findByRole("button", { name: /reintentar/i })).toBeInTheDocument();
    expect(item("Facultades")).not.toHaveAttribute("aria-busy", "true");
  });

  it("plegar un nodo que falló se olvida del error, como dice el comentario", async () => {
    const NODES: KapiTreeNode[] = [{ id: "fac", label: "Facultades", hasChildren: true }];
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={NODES} loadChildren={() => Promise.reject(new Error("502"))} />
    );

    await expand(user, "Facultades");
    await screen.findByRole("button", { name: /reintentar/i });
    await collapse(user, "Facultades");

    /* `dropLoad` salía temprano si no había aborter, y en el camino de rechazo el aborter ya se
       había borrado: la fila cerrada se quedaba con el «Reintentar» y con su `aria-describedby`
       de error. Clickear ese botón cargaba hijos en un nodo que seguía cerrado. */
    expect(screen.queryByRole("button", { name: /reintentar/i })).toBeNull();
    expect(item("Facultades")).not.toHaveAttribute("aria-describedby");
  });

  it("reordenar no le devuelve al consumidor el estado de carga del componente", async () => {
    let entregado: KapiTreeNode[] | null = null;

    const Controlado = () => {
      const [nodes, setNodes] = useState<KapiTreeNode[]>([
        { id: "fac", label: "Facultades", hasChildren: true },
        { id: "bib", label: "Biblioteca" }
      ]);
      return (
        <KapiTree
          aria-label="Units"
          nodes={nodes}
          // Nunca resuelve: el nodo se queda con `loading: true` proyectado, que es la condición del bug.
          loadChildren={() => new Promise<KapiTreeNode[]>(() => {})}
          onReorder={(next: readonly KapiTreeNode[], _d: KapiTreeReorderDetail) => {
            entregado = next as KapiTreeNode[];
            setNodes(next as KapiTreeNode[]);
          }}
        />
      );
    };

    const { user } = renderKapi(<Controlado />);
    // Se deja la carga en vuelo: el nodo está con `loading: true` proyectado.
    await expand(user, "Facultades");
    item("Facultades").focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

    await waitFor(() => expect(entregado).not.toBeNull());
    /* El árbol proyecta `loading` y los hijos cargados sobre `nodes` para dibujar. Si `onReorder`
       entrega ESA proyección, el consumidor la guarda en sus propios `nodes` —como dicen el README y
       el demo— y `withLoadedChildren` después respeta ese `node.loading`: el spinner no se apaga
       nunca. El componente es el dueño del estado de carga; no se lo devuelve a nadie. */
    const movido = entregado!.find((n) => n.id === "fac");
    expect(movido).toBeDefined();
    expect(movido).not.toHaveProperty("loading", true);
  });

  it("reordenar un hijo que vino de `loadChildren` funciona, aunque no esté en `nodes`", async () => {
    const HIJOS: KapiTreeNode[] = [
      { id: "ing", label: "Ingeniería" },
      { id: "eco", label: "Ciencias Económicas" }
    ];
    let entregado: KapiTreeNode[] | null = null;

    const Controlado = () => {
      const [nodes, setNodes] = useState<KapiTreeNode[]>([
        { id: "fac", label: "Facultades", hasChildren: true }
      ]);
      return (
        <KapiTree
          aria-label="Units"
          nodes={nodes}
          loadChildren={() => Promise.resolve(HIJOS)}
          onReorder={(next: readonly KapiTreeNode[]) => {
            entregado = next as KapiTreeNode[];
            setNodes(next as KapiTreeNode[]);
          }}
        />
      );
    };

    const { user } = renderKapi(<Controlado />);
    await expand(user, "Facultades");
    await screen.findByRole("treeitem", { name: "Ingeniería" });

    item("Ingeniería").focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

    /* Un hijo cargado existe SÓLO en la proyección: el consumidor nunca lo tuvo en sus `nodes`. Si
       el movimiento se busca contra `nodes`, el nodo no aparece, `moveSibling` devuelve null y
       Alt+Flecha no hace absolutamente nada. Los hijos cargados SÍ tienen que viajar al consumidor
       —si no, reordenarlos no significa nada—; lo que no puede viajar es el `loading`. */
    await waitFor(() => expect(entregado).not.toBeNull());
    const padre = entregado!.find((n) => n.id === "fac");
    expect(padre?.children?.map((c) => c.id)).toEqual(["eco", "ing"]);
  });

  it("salir del campo de renombrar con Tab deja ir el foco fuera del árbol", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(
      <div>
        <KapiTree aria-label="Units" nodes={[{ id: "fac", label: "Facultades" }]} onRename={onRename} />
        <button type="button">Después del árbol</button>
      </div>
    );

    item("Facultades").focus();
    await user.keyboard("{F2}");
    await screen.findByRole("textbox");
    await user.tab();

    /* El `onBlur` llamaba a `focusNode` SIEMPRE, sin mirar por qué se fue el foco: con Tab el árbol
       se lo robaba de vuelta y no se podía salir. Confirmar al salir sí tiene que seguir pasando. */
    await waitFor(() => expect(screen.getByRole("button", { name: "Después del árbol" })).toHaveFocus());
  });
});
