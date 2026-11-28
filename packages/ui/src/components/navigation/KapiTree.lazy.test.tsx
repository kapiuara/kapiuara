/* `loadChildren`: the tree owns the lazy-loading lifecycle instead of the consumer.
 *
 * `onExpand` already existed, but it hands the whole lifecycle back: the consumer has to set
 * `loading: true` on the node, merge the children into its own `nodes`, and — per `onExpand`'s own
 * doc — "put `loading: false` back (without `children`)" when the load fails, because there is no
 * error state at all. A failed subtree just sits there looking empty.
 *
 * So these tests are about the three things the consumer could not express before: a per-node error
 * with a retry, a load that is aborted when nobody is waiting for it any more, and not asking twice
 * for children that already arrived.
 */

import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTree } from "./KapiTree";
import type { KapiTreeNode } from "./treeLogic";

/** A deferred node: expandable, with no children in hand. */
const DEFERRED: KapiTreeNode[] = [
  { id: "fac", label: "Facultades", hasChildren: true },
  { id: "bib", label: "Biblioteca" }
];

const CHILDREN: KapiTreeNode[] = [
  { id: "ing", label: "Ingeniería" },
  { id: "eco", label: "Ciencias Económicas" }
];

const item = (name: string) => screen.getByRole("treeitem", { name });

/* Expandir con el teclado y no con el chevron, por dos motivos.
 *
 * Clickear el nodo SELECCIONA; expandir es el chevron, que lleva `aria-hidden="true"` —correcto,
 * porque `aria-expanded` del propio treeitem ya lo anuncia— y entonces hay que alcanzarlo por su
 * clase. Un test que apunta a `.kapi-tree__toggle` se rompe si la clase se renombra, sin que el
 * comportamiento haya cambiado.
 *
 * Y `ArrowRight` sobre un nodo cerrado es lo que el APG especifica para abrirlo, así que el camino
 * que se prueba es el que una persona usa de verdad. */
const expand = async (user: { keyboard: (text: string) => Promise<void> }, name: string) => {
  item(name).focus();
  await user.keyboard("{ArrowRight}");
};

/* Cerrar es `ArrowLeft` sobre el nodo abierto, lo que el APG especifica. Y no `ArrowRight` de nuevo:
   sobre un nodo YA abierto esa tecla baja al primer hijo, así que un test que la repitiera para
   cerrar no cerraría nada y pasaría o fallaría por el motivo equivocado. */
const collapse = async (user: { keyboard: (text: string) => Promise<void> }, name: string) => {
  item(name).focus();
  await user.keyboard("{ArrowLeft}");
};

/** A promise plus the handles to settle it from the test. */
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("KapiTree · loadChildren", () => {
  it("asks for the children of a deferred node, shows them, and keeps the tree valid", async () => {
    // Con la firma declarada: `mock.calls[0][0]` no existe para el tipo si el mock no toma argumentos.
    const loadChildren = vi.fn(async (_node: KapiTreeNode) => CHILDREN);
    const { container, user } = renderKapi(
      <KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} />
    );

    await expand(user, "Facultades");

    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
    expect(loadChildren).toHaveBeenCalledTimes(1);
    // The node it passes is the node, not its id: the consumer needs `data` to build the request.
    expect(loadChildren.mock.calls[0]?.[0]).toMatchObject({ id: "fac" });
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(item("Ingeniería")).toHaveAttribute("aria-level", "2");
    expect(item("Ingeniería")).toHaveAttribute("aria-posinset", "1");
    expect(item("Ingeniería")).toHaveAttribute("aria-setsize", "2");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("marks the node busy while it loads and stops when the children arrive", async () => {
    const { promise, resolve } = deferred<KapiTreeNode[]>();
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={() => promise} />
    );

    await expand(user, "Facultades");
    await waitFor(() => expect(item("Facultades")).toHaveAttribute("aria-busy", "true"));

    resolve(CHILDREN);
    await waitFor(() => expect(item("Facultades")).not.toHaveAttribute("aria-busy"));
  });

  it("shows a per-node error with a retry that actually retries", async () => {
    const loadChildren = vi
      .fn<(node: KapiTreeNode) => Promise<KapiTreeNode[]>>()
      .mockRejectedValueOnce(new Error("502"))
      .mockResolvedValueOnce(CHILDREN);
    const { container, user } = renderKapi(
      <KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} />
    );

    await expand(user, "Facultades");

    const retry = await screen.findByRole("button", { name: /reintentar|retry/i });
    // The error belongs to the node that failed, and says so to a screen reader.
    expect(item("Facultades")).toHaveAccessibleDescription(/no se pudieron cargar|could not load/i);
    expect(item("Facultades")).not.toHaveAttribute("aria-busy");
    // An error is not a loaded-and-empty subtree: the node stays expandable so it can be retried.
    expect(item("Facultades")).toHaveAttribute("aria-expanded", "true");
    expect(await axe(container)).toHaveNoViolations();

    await user.click(retry);

    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
    expect(loadChildren).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("button", { name: /reintentar|retry/i })).toBeNull();
  });

  it("the retry is reachable by keyboard, which is the only way it is a real affordance", async () => {
    const loadChildren = vi
      .fn<(node: KapiTreeNode) => Promise<KapiTreeNode[]>>()
      .mockRejectedValueOnce(new Error("502"))
      .mockResolvedValueOnce(CHILDREN);
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} />);

    await expand(user, "Facultades");
    const retry = await screen.findByRole("button", { name: /reintentar|retry/i });

    retry.focus();
    expect(retry).toHaveFocus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
  });

  it("aborts the load when the node is collapsed again: nobody is waiting for it", async () => {
    let seen: AbortSignal | undefined;
    const { promise } = deferred<KapiTreeNode[]>();
    const { user } = renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={DEFERRED}
        loadChildren={(_node, { signal }) => {
          seen = signal;
          return promise;
        }}
      />
    );

    await expand(user, "Facultades");
    await waitFor(() => expect(seen).toBeDefined());
    expect(seen?.aborted).toBe(false);

    await collapse(user, "Facultades");

    await waitFor(() => expect(seen?.aborted).toBe(true));
  });

  it("aborts the load when the tree unmounts", async () => {
    let seen: AbortSignal | undefined;
    const { promise } = deferred<KapiTreeNode[]>();
    const { user, unmount } = renderKapi(
      <KapiTree
        aria-label="Units"
        nodes={DEFERRED}
        loadChildren={(_node, { signal }) => {
          seen = signal;
          return promise;
        }}
      />
    );

    await expand(user, "Facultades");
    await waitFor(() => expect(seen).toBeDefined());

    unmount();

    expect(seen?.aborted).toBe(true);
  });

  it("an aborted load leaves no error behind: it was not a failure, it was a cancellation", async () => {
    const loadChildren = vi.fn(
      (_node: KapiTreeNode, { signal }: { signal: AbortSignal }) =>
        new Promise<KapiTreeNode[]>((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        })
    );
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} />);

    await expand(user, "Facultades");
    await waitFor(() => expect(loadChildren).toHaveBeenCalled());
    await collapse(user, "Facultades");

    /* Acá es donde se mide, y no después de volver a expandir.
     *
     * La promesa rechaza al abortar, así que la pregunta es si ese rechazo se escribe como error. Si
     * se asertara más tarde, el `startLoad` de la re-expansión ya habría sobrescrito ese error con
     * `loading`, y el test pasaría con o sin el guard. (Comprobado mutando: sin el guard, asertar al
     * final da verde.) El nodo cerrado sigue en el árbol y su fila mostraría el «Reintentar». */
    await waitFor(() => expect(loadChildren.mock.results[0]?.value).rejects.toThrow());
    expect(screen.queryByRole("button", { name: /reintentar|retry/i })).toBeNull();

    await expand(user, "Facultades");

    // Y volver a expandir vuelve a pedir, porque el aborto se olvidó en lugar de quedar como error.
    await waitFor(() => expect(loadChildren).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("button", { name: /reintentar|retry/i })).toBeNull();
  });

  it("does not ask twice for children that already arrived", async () => {
    const loadChildren = vi.fn(async () => CHILDREN);
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} />);

    await expand(user, "Facultades");
    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
    await expand(user, "Facultades");
    await expand(user, "Facultades");

    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("does not ask for a node that came with its children already in `nodes`", async () => {
    const loadChildren = vi.fn(async () => CHILDREN);
    const nodes: KapiTreeNode[] = [{ id: "fac", label: "Facultades", children: CHILDREN }];
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={nodes} loadChildren={loadChildren} />);

    await expand(user, "Facultades");

    await waitFor(() => expect(item("Ingeniería")).toBeInTheDocument());
    expect(loadChildren).not.toHaveBeenCalled();
  });

  it("wins over `onExpand`, so a consumer migrating does not fire two loads", async () => {
    const loadChildren = vi.fn(async () => CHILDREN);
    const onExpand = vi.fn();
    const { user } = renderKapi(
      <KapiTree aria-label="Units" nodes={DEFERRED} loadChildren={loadChildren} onExpand={onExpand} />
    );

    await expand(user, "Facultades");

    await waitFor(() => expect(loadChildren).toHaveBeenCalledTimes(1));
    expect(onExpand).not.toHaveBeenCalled();
  });

  it("without `loadChildren`, `onExpand` keeps working exactly as before", async () => {
    const onExpand = vi.fn();
    const { user } = renderKapi(<KapiTree aria-label="Units" nodes={DEFERRED} onExpand={onExpand} />);

    await expand(user, "Facultades");

    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(onExpand.mock.calls[0]?.[0]).toMatchObject({ id: "fac" });
  });
});
