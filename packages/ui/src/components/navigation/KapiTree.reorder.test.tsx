/* Reordenar nodos con el teclado.
 *
 * El patrón WAI-ARIA Tree View no define teclas para reordenar: no es parte del patrón. Lo que sí
 * hay es un requisito, WCAG 2.2 · 2.5.7 Dragging Movements: si algo se mueve arrastrando, tiene que
 * haber una alternativa que no sea arrastrar. Acá el teclado no es la alternativa, es el camino
 * único, así que el criterio nace cumplido.
 *
 * `Alt+Flechas` porque es el hueco limpio: el keydown del árbol ya descarta cualquier tecla con
 * Alt/Ctrl/Meta, así que no choca con ninguna de las diez teclas del patrón.
 *
 * Y mover tiene que ANUNCIARSE. Un nodo que cambia de lugar es un cambio visual; quien no ve la
 * pantalla no se entera de nada, porque el foco sigue en el mismo nodo con el mismo nombre. Por eso
 * el test de la región viva no es un extra: sin él la feature es inaccesible aunque funcione.
 */

import { useState } from "react";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode, KapiTreeReorderDetail } from "./treeLogic";

const NODES: KapiTreeNode[] = [
  {
    id: "fac",
    label: "Facultades",
    children: [
      { id: "ing", label: "Ingeniería" },
      { id: "eco", label: "Ciencias Económicas" },
      { id: "sal", label: "Ciencias de la Salud" }
    ]
  },
  { id: "bib", label: "Biblioteca" }
];

const item = (name: string) => screen.getByRole("treeitem", { name });

/** Mueve el nodo enfocado: `Alt+Flecha` sobre él. */
const move = async (
  user: { keyboard: (text: string) => Promise<void> },
  name: string,
  dir: "up" | "down"
) => {
  item(name).focus();
  await user.keyboard(dir === "up" ? "{Alt>}{ArrowUp}{/Alt}" : "{Alt>}{ArrowDown}{/Alt}");
};

/** Los ids de los treeitem visibles, en orden de documento. */
const orden = () => screen.getAllByRole("treeitem").map((el) => el.getAttribute("data-tree-id"));

/**
 * El árbol no es dueño de `nodes`, así que para ver el DOM moverse hace falta un consumidor que
 * aplique lo que `onReorder` le devuelve. Es exactamente el código que una app escribe.
 */
const Controlado = ({
  onReorder,
  expanded = ["fac"]
}: {
  onReorder?: (next: KapiTreeNode[], detail: KapiTreeReorderDetail) => void;
  expanded?: string[];
}) => {
  const [nodes, setNodes] = useState(NODES);
  return (
    <KapiTree
      aria-label="Units"
      nodes={nodes}
      defaultExpandedIds={expanded}
      onReorder={(next, detail) => {
        setNodes(next as KapiTreeNode[]);
        onReorder?.(next as KapiTreeNode[], detail);
      }}
    />
  );
};

describe("KapiTree · reordenar por teclado", () => {
  it("Alt+Abajo baja el nodo un lugar entre sus hermanos", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(<Controlado onReorder={onReorder} />);

    await move(user, "Ingeniería", "down");

    await waitFor(() => expect(orden()).toEqual(["fac", "eco", "ing", "sal", "bib"]));
    expect(onReorder).toHaveBeenCalledTimes(1);
    // El detalle alcanza para persistir el cambio sin recorrer el árbol de nuevo.
    expect(onReorder.mock.calls[0]?.[1]).toMatchObject({ from: 0, to: 1, parentId: "fac" });
    expect(onReorder.mock.calls[0]?.[1]?.node).toMatchObject({ id: "ing" });
  });

  it("Alt+Arriba lo sube un lugar", async () => {
    const { user } = renderKapi(<Controlado />);

    await move(user, "Ciencias Económicas", "up");

    await waitFor(() => expect(orden()).toEqual(["fac", "eco", "ing", "sal", "bib"]));
  });

  it("no saca al nodo de su nivel: el primero no sube y el último no baja", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(<Controlado onReorder={onReorder} />);

    await move(user, "Ingeniería", "up");
    await move(user, "Ciencias de la Salud", "down");

    /* Ni se llama al callback ni se cambia de padre. Un "mover" que al llegar al borde salta al
       nivel de arriba reordena algo que el usuario no pidió, y eso en un árbol de permisos o de
       carpetas es destructivo. */
    expect(onReorder).not.toHaveBeenCalled();
    expect(orden()).toEqual(["fac", "ing", "eco", "sal", "bib"]);
  });

  it("mueve dentro del padre correcto, no en la lista plana que se ve", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(<Controlado onReorder={onReorder} />);

    /* "Ciencias de la Salud" es el último hijo de `fac` y en la lista VISIBLE lo sigue `bib`, que
       es una raíz. Bajarlo no puede meterlo entre las raíces ni intercambiarlo con `bib`. */
    await move(user, "Ciencias de la Salud", "down");

    expect(onReorder).not.toHaveBeenCalled();
    // Y una raíz se mueve entre raíces, no entra al subárbol de al lado.
    await move(user, "Biblioteca", "up");
    await waitFor(() => expect(orden()).toEqual(["bib", "fac", "ing", "eco", "sal"]));
    expect(onReorder.mock.calls[0]?.[1]).toMatchObject({ parentId: null });
  });

  it("el foco sigue al nodo movido, no se queda en el lugar", async () => {
    const { user } = renderKapi(<Controlado />);

    await move(user, "Ingeniería", "down");

    /* Si el foco se quedara en el índice, cada Alt+Abajo movería un nodo distinto y repetir la
       tecla sería imposible.
       Esto lo sostiene la `key={node.id}` de los `<li>`: React mueve el nodo del DOM en lugar de
       recrearlo, y el foco va con él. Con la `key` en el índice, React reusa el `<li>` de la
       posición y el foco se queda en el lugar, no en el nodo. Por eso el test vale sin que el
       componente llame a `focus()`: lo que fija es la decisión de la `key`. */
    await waitFor(() => expect(item("Ingeniería")).toHaveFocus());
  });

  it("anuncia el movimiento con su posición nueva, que es lo único que lo hace accesible", async () => {
    const { container, user } = renderKapi(<Controlado />);

    await move(user, "Ingeniería", "down");

    const vivo = container.querySelector('[aria-live="polite"]');
    await waitFor(() => expect(vivo).toHaveTextContent(/Ingeniería.*2.*3/));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("un nodo deshabilitado no se mueve", async () => {
    const onReorder = vi.fn();
    const nodes: KapiTreeNode[] = [
      { id: "a", label: "Alfa", disabled: true },
      { id: "b", label: "Beta" }
    ];
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={nodes} onReorder={onReorder} />);

    await move(user, "Alfa", "down");

    expect(onReorder).not.toHaveBeenCalled();
  });

  it("sin `onReorder`, Alt+Flechas no hace nada (es lo que pasaba antes)", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={NODES} defaultExpandedIds={["fac"]} />);

    await move(user, "Ingeniería", "down");

    // Ni reordena ni mueve el foco: el árbol sigue descartando esas teclas si nadie las pidió.
    expect(orden()).toEqual(["fac", "ing", "eco", "sal", "bib"]);
    expect(item("Ingeniería")).toHaveFocus();
  });

  it("no se come Alt+Flechas de la app cuando el árbol no reordena", async () => {
    /* Se mide en un ANCESTRO y ADENTRO del handler, no en la prop `onKeyDown` del árbol.
       Dos motivos, los dos medidos. El `onKeyDown` del árbol corre ANTES de que el árbol decida, así
       que leer su `defaultPrevented` después no dice qué hizo el árbol; y es el lugar donde una app
       pone sus atajos globales, que es justamente lo que esto protege. La versión anterior leía la
       prop del árbol y quedaba VERDE con el componente tirando un `TypeError`. */
    let prevenido: boolean | undefined;
    const enElPadre = vi.fn((event: { defaultPrevented: boolean }) => {
      prevenido = event.defaultPrevented;
    });
    const { user } = renderKapi(
      <div onKeyDown={enElPadre}>
        <KapiTree aria-label="Units" nodes={NODES} />
      </div>
    );

    await move(user, "Facultades", "down");

    /* Sin `onReorder` el evento tiene que llegar entero a la app: `Alt+Flechas` es un atajo que una
       app usa para sus propias cosas, y un árbol que lo consume sin usarlo lo rompe. */
    expect(enElPadre).toHaveBeenCalled();
    expect(prevenido).toBe(false);
  });

  it("las diez teclas del patrón siguen intactas: Alt no cambia lo que hace una flecha sola", async () => {
    const onReorder = vi.fn();
    const { user } = renderKapi(<Controlado onReorder={onReorder} />);

    item("Ingeniería").focus();
    await user.keyboard("{ArrowDown}");

    // Flecha sola: mueve el foco y NO reordena.
    expect(item("Ciencias Económicas")).toHaveFocus();
    expect(onReorder).not.toHaveBeenCalled();
    expect(orden()).toEqual(["fac", "ing", "eco", "sal", "bib"]);
  });
});
