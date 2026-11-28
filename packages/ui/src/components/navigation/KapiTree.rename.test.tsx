/* Renombrar un nodo en el lugar.
 *
 * El patrón WAI-ARIA Tree View tampoco define esto, así que la tecla sale de la convención de los
 * exploradores de archivos: `F2`. No la usa nada más en la librería.
 *
 * Lo que hace delicada la feature es que mete un campo de texto ADENTRO de un `treeitem`, que es un
 * widget con teclado propio. Si el campo no se queda con sus teclas, escribir «Ar» dispara el
 * type-ahead del árbol, `Home` salta al primer nodo en vez de ir al principio del texto, y las
 * flechas mueven el foco fuera de lo que estás escribiendo. Por eso la mitad de estos tests son
 * sobre teclas que NO tienen que llegar al árbol.
 */

import { useState } from "react";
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
const campo = () => screen.getByRole("textbox");

/** Empieza a editar el nodo: `F2` sobre él. */
const editar = async (user: { keyboard: (text: string) => Promise<void> }, name: string) => {
  item(name).focus();
  await user.keyboard("{F2}");
};

/** Un consumidor que aplica el rename, que es lo que una app escribe. */
const Controlado = ({ onRename }: { onRename?: (node: KapiTreeNode, next: string) => void }) => {
  const [nodes, setNodes] = useState(NODES);
  return (
    <KapiTree
      aria-label="Units"
      nodes={nodes}
      onRename={(node, next) => {
        setNodes((list) => list.map((n) => (n.id === node.id ? { ...n, label: next } : n)));
        onRename?.(node as KapiTreeNode, next);
      }}
    />
  );
};

describe("KapiTree · renombrar en el lugar", () => {
  it("F2 abre el campo con el nombre actual y el foco adentro", async () => {
    const { container, user } = renderKapi(<Controlado />);

    await editar(user, "Ingeniería");

    const input = campo();
    expect(input).toHaveValue("Ingeniería");
    expect(input).toHaveFocus();
    // Tiene nombre accesible propio: un campo sin nombre no se puede usar sin ver la pantalla.
    expect(input).toHaveAccessibleName();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Enter confirma y devuelve el foco al nodo", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(<Controlado onRename={onRename} />);

    await editar(user, "Ingeniería");
    await user.clear(campo());
    await user.type(campo(), "Ingeniería y Ciencias Hídricas");
    await user.keyboard("{Enter}");

    await waitFor(() => expect(item("Ingeniería y Ciencias Hídricas")).toBeInTheDocument());
    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onRename.mock.calls[0]?.[0]).toMatchObject({ id: "ing" });
    expect(onRename.mock.calls[0]?.[1]).toBe("Ingeniería y Ciencias Hídricas");
    // El foco vuelve al árbol: si se quedara en un campo que ya no existe, se va al body.
    await waitFor(() => expect(item("Ingeniería y Ciencias Hídricas")).toHaveFocus());
  });

  it("Escape cancela sin tocar nada", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(<Controlado onRename={onRename} />);

    await editar(user, "Ingeniería");
    await user.clear(campo());
    await user.type(campo(), "Otra cosa");
    await user.keyboard("{Escape}");

    expect(onRename).not.toHaveBeenCalled();
    expect(item("Ingeniería")).toBeInTheDocument();
    await waitFor(() => expect(item("Ingeniería")).toHaveFocus());
  });

  it("el Escape que cancela no se escapa al diálogo que contiene al árbol", async () => {
    const onEscape = vi.fn();
    const { user } = renderKapi(
      <div
        onKeyDown={(event) => {
          if (event.key === "Escape") onEscape();
        }}
      >
        <Controlado />
      </div>
    );

    await editar(user, "Ingeniería");
    await user.keyboard("{Escape}");

    /* Un árbol vive adentro de modales y offcanvas. Si el Escape que cancela la edición sigue
       subiendo, cancelar un rename cierra el diálogo entero y se pierde todo lo demás. */
    expect(onEscape).not.toHaveBeenCalled();
  });

  it("salir del campo confirma: es lo que hace un explorador de archivos", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(<Controlado onRename={onRename} />);

    await editar(user, "Ingeniería");
    await user.clear(campo());
    await user.type(campo(), "Ingeniería Civil");
    await user.tab();

    await waitFor(() => expect(onRename).toHaveBeenCalledWith(expect.anything(), "Ingeniería Civil"));
  });

  it("un nombre vacío no se confirma: borrar el texto no es renombrar", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(<Controlado onRename={onRename} />);

    await editar(user, "Ingeniería");
    await user.clear(campo());
    await user.type(campo(), "   ");
    await user.keyboard("{Enter}");

    expect(onRename).not.toHaveBeenCalled();
    expect(item("Ingeniería")).toBeInTheDocument();
  });

  it("el mismo nombre no dispara un rename", async () => {
    const onRename = vi.fn();
    const { user } = renderKapi(<Controlado onRename={onRename} />);

    await editar(user, "Ingeniería");
    await user.keyboard("{Enter}");

    // Nada cambió, así que no hay nada que persistir ni que avisar.
    expect(onRename).not.toHaveBeenCalled();
  });

  it("escribir en el campo no dispara el type-ahead del árbol", async () => {
    const { user } = renderKapi(<Controlado />);

    await editar(user, "Ingeniería");
    await user.clear(campo());
    await user.type(campo(), "Ciencias");

    /* «Ciencias» es el principio de «Ciencias Económicas»: si el type-ahead del árbol lo viera,
       saltaría el foco a ese nodo y la edición se perdería a mitad de palabra. */
    expect(campo()).toHaveValue("Ciencias");
    expect(campo()).toHaveFocus();
  });

  it("Home, End y las flechas mueven el cursor, no el foco del árbol", async () => {
    const { user } = renderKapi(<Controlado />);

    await editar(user, "Ingeniería");
    await user.keyboard("{Home}");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{End}");

    // Siguen siendo teclas del campo: el árbol no se las lleva.
    expect(campo()).toHaveFocus();
    expect(campo()).toHaveValue("Ingeniería");
  });

  it("un nodo deshabilitado no se puede renombrar", async () => {
    const { user } = renderKapi(<Controlado />);

    await editar(user, "Salud");

    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("sin `onRename`, F2 no hace nada", async () => {
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={NODES} />);

    await editar(user, "Ingeniería");

    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("mientras se edita, el nodo sigue teniendo nombre accesible", async () => {
    const { container, user } = renderKapi(<Controlado />);

    await editar(user, "Ingeniería");

    /* Se mide la RELACIÓN, no el nombre computado.
     *
     * El `aria-labelledby` del treeitem apunta a su etiqueta; si al editar la etiqueta se
     * desmontara, quedaría apuntando a un id que no existe. Pedir el nodo por su nombre no detecta
     * eso: con la referencia colgada, el nombre accesible cae al contenido del elemento, y adentro
     * está el campo con el mismo texto, así que da igual. (Comprobado mutando: desmontar la
     * etiqueta dejaba los 12 tests en verde.) Y axe en jsdom tampoco lo marca. */
    const nodo = screen.getByRole("treeitem", { name: "Ingeniería" });
    const idEtiqueta = nodo.getAttribute("aria-labelledby");
    expect(idEtiqueta).toBeTruthy();
    const etiqueta = container.ownerDocument.getElementById(idEtiqueta!);
    expect(etiqueta).not.toBeNull();
    expect(etiqueta).toHaveTextContent("Ingeniería");
    expect(await axe(container)).toHaveNoViolations();
  });
});
