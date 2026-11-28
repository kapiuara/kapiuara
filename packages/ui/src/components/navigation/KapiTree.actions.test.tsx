/* Menú de acciones por nodo.
 *
 * Sigue el precedente del menú de fila de `KapiTable`: un `<button>` propio con `MoreHorizontal` que
 * abre un `KapiContextMenu` con `KapiMenuItem[]`. La convención del repo dice que `KapiMenuItem` es
 * la única forma de ítem de menú, así que acá no se inventa otra.
 *
 * Lo que NO se copia de la tabla es el orden de tabulación. Una tabla acepta un botón tabulable por
 * fila; un árbol es UNA parada de tabulación por patrón, y con 10.000 nodos eso serían 10.000 Tabs
 * para cruzarlo. El botón sigue al nodo enfocado con el mismo tabindex itinerante que los nodos.
 */

import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

const NODES: KapiTreeNode[] = [
  { id: "ing", label: "Ingeniería" },
  { id: "eco", label: "Ciencias Económicas" },
  { id: "sal", label: "Salud", disabled: true }
];

const item = (name: string) => screen.getByRole("treeitem", { name });
const botones = () => screen.queryAllByRole("button", { name: /acciones/i });

describe("KapiTree · menú por nodo", () => {
  it("dibuja el botón con un nombre accesible que nombra al nodo", async () => {
    const { container } = renderKapi(
      <KapiTree aria-label="Units" nodes={NODES} nodeActions={() => [{ label: "Borrar" }]} />
    );

    /* El nombre tiene que nombrar al NODO. «Más acciones» repetido por fila no le sirve a nadie que
       navegue por lista de botones: son todos el mismo texto. */
    const boton = screen.getByRole("button", { name: /Ingeniería/ });
    expect(boton).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("abre el menú al clickearlo y la acción recibe el nodo", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={NODES}
        nodeActions={(node) => [{ label: "Borrar", onClick: () => onSelect(node) }]}
      />
    );

    await user.click(screen.getByRole("button", { name: /Ingeniería/ }));

    const accion = await screen.findByRole("menuitem", { name: "Borrar" });
    expect(await axe(container)).toHaveNoViolations();
    await user.click(accion);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ id: "ing" });
  });

  it("el botón sigue al nodo enfocado: una sola parada de tabulación", async () => {
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={NODES} nodeActions={() => [{ label: "Borrar" }]} />
    );

    // Hay un botón por nodo accionable, pero sólo el del nodo enfocado entra al Tab.
    const tabulables = () => botones().filter((b) => b.getAttribute("tabindex") !== "-1");
    expect(tabulables()).toHaveLength(1);
    expect(tabulables()[0]).toHaveAccessibleName(/Ingeniería/);

    item("Ingeniería").focus();
    await user.keyboard("{ArrowDown}");

    await waitFor(() => expect(tabulables()[0]).toHaveAccessibleName(/Ciencias Económicas/));
    expect(tabulables()).toHaveLength(1);
  });

  it("se abre con el teclado, y no en la esquina de la pantalla", async () => {
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={NODES} nodeActions={() => [{ label: "Borrar" }]} />
    );

    const boton = screen.getByRole("button", { name: /Ingeniería/ });
    /* Un Enter sobre un botón genera un click SIN coordenadas (`clientX`/`clientY` en 0). Un menú
       que se posiciona con eso aparece pegado a la esquina superior izquierda, lejos del nodo. */
    boton.getBoundingClientRect = () =>
      ({ left: 220, top: 140, right: 244, bottom: 164, width: 24, height: 24 }) as DOMRect;
    boton.focus();
    await user.keyboard("{Enter}");

    /* Se afirma la posición EXACTA y no «distinta de cero»: el menú se clampea al viewport, así que
       un 0,0 puede salir corrido y pasar igual. Comprobado mutando: con «distinto de 0» quitar el
       arreglo del teclado dejaba el test en verde. */
    const menu = await screen.findByRole("menu");
    expect(menu.style.left).toBe("220px");
    // El borde INFERIOR del botón: el menú cuelga de él, no lo tapa.
    expect(menu.style.top).toBe("164px");
  });

  it("clickear el botón no selecciona la fila", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={NODES}
        nodeActions={() => [{ label: "Borrar" }]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );

    await user.click(screen.getByRole("button", { name: /Ingeniería/ }));

    // Abrir el menú de un nodo no es elegir el nodo: la fila entera selecciona al clickearla.
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
  });

  it("no dibuja botón cuando el nodo no tiene acciones", () => {
    renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={NODES}
        nodeActions={(node) => (node.id === "ing" ? [{ label: "Borrar" }] : [])}
      />
    );

    // Un botón que abre un menú vacío es ruido en la fila y una parada de teclado que no hace nada.
    expect(botones()).toHaveLength(1);
  });

  it("un nodo deshabilitado no tiene menú", () => {
    renderKapi(<KapiTree aria-label="Units" nodes={NODES} nodeActions={() => [{ label: "Borrar" }]} />);

    /* Coherente con renombrar y reordenar, que tampoco tocan un nodo deshabilitado: si el nodo no
       es accionable, no se le ofrecen acciones. */
    expect(screen.queryByRole("button", { name: /Salud/ })).toBeNull();
  });

  it("sin `nodeActions` no hay botones, como antes", () => {
    renderKapi(<KapiTree aria-label="Units" nodes={NODES} />);

    expect(botones()).toHaveLength(0);
  });

  it("el menú no se come las teclas del árbol cuando está cerrado", async () => {
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={NODES} nodeActions={() => [{ label: "Borrar" }]} />
    );

    item("Ingeniería").focus();
    await user.keyboard("{ArrowDown}");

    // Sumar el botón a la fila no puede cambiar la navegación del árbol.
    expect(item("Ciencias Económicas")).toHaveFocus();
  });
});
