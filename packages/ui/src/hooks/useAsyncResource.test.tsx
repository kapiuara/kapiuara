import { describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { useAsyncResource } from "./useAsyncResource";

/** Una promesa que se resuelve cuando el test quiere, para ordenar a mano quién llega primero. */
const diferida = <T,>() => {
  let resolver: (v: T) => void = () => undefined;
  let rechazar: (e: unknown) => void = () => undefined;
  const promesa = new Promise<T>((res, rej) => {
    resolver = res;
    rechazar = rej;
  });
  return { promesa, resolver, rechazar };
};

const Sonda = ({
  id,
  fetcher,
  onRender,
  keepPreviousData
}: {
  id: string;
  fetcher: (c: { signal: AbortSignal }) => Promise<string>;
  onRender: (r: ReturnType<typeof useAsyncResource<string>>) => void;
  keepPreviousData?: boolean;
}) => {
  const r = useAsyncResource<string>(fetcher, [id], { keepPreviousData: keepPreviousData === true });
  onRender(r);
  return <span data-testid="data">{r.data ?? ""}</span>;
};

describe("useAsyncResource", () => {
  it("carga y entrega el dato", async () => {
    const onRender = vi.fn();
    render(<Sonda id="1" fetcher={() => Promise.resolve("uno")} onRender={onRender} />);
    await waitFor(() => expect(onRender).toHaveBeenLastCalledWith(expect.objectContaining({ data: "uno" })));
  });

  it("UNA RESPUESTA VIEJA QUE LLEGA TARDE NO PISA A LA NUEVA", async () => {
    /* Es la razón de ser de este hook. Al cambiar de id, si la respuesta del id ANTERIOR llega
       DESPUÉS que la del nuevo, un `useEffect` escrito a mano deja el dato equivocado en pantalla.
       Acá se fuerza ese orden exacto: se resuelve primero la segunda y después la primera. */
    const a = diferida<string>();
    const b = diferida<string>();
    const onRender = vi.fn();
    const fetcher = vi.fn((_c: { signal: AbortSignal }) =>
      fetcher.mock.calls.length === 1 ? a.promesa : b.promesa
    );
    const { rerender, getByTestId } = render(<Sonda id="1" fetcher={fetcher} onRender={onRender} />);
    // Esperar a que el PRIMER pedido arranque: con `delay: 0` igual hay un timer, y cambiar el id
    // antes lo cancela, con lo que el test probaría otra cosa.
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    rerender(<Sonda id="2" fetcher={fetcher} onRender={onRender} />);
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));

    await act(async () => {
      b.resolver("dos");
      await b.promesa;
    });
    expect(getByTestId("data").textContent).toBe("dos");

    // Y ahora llega la vieja, tarde.
    await act(async () => {
      a.resolver("uno");
      await a.promesa;
    });
    expect(getByTestId("data").textContent).toBe("dos");
  });

  it("aborta la señal del pedido que quedó viejo", async () => {
    const señales: AbortSignal[] = [];
    const fetcher = vi.fn(({ signal }: { signal: AbortSignal }) => {
      señales.push(signal);
      return new Promise<string>(() => undefined);
    });
    const { rerender } = render(<Sonda id="1" fetcher={fetcher} onRender={() => undefined} />);
    await waitFor(() => expect(señales).toHaveLength(1));
    rerender(<Sonda id="2" fetcher={fetcher} onRender={() => undefined} />);
    await waitFor(() => expect(señales).toHaveLength(2));
    expect(señales[0]?.aborted).toBe(true);
    expect(señales[1]?.aborted).toBe(false);
  });

  it("un rechazo queda como error, sin dato", async () => {
    const onRender = vi.fn();
    render(<Sonda id="1" fetcher={() => Promise.reject(new Error("no"))} onRender={onRender} />);
    await waitFor(() =>
      expect(onRender).toHaveBeenLastCalledWith(expect.objectContaining({ error: true, data: undefined }))
    );
  });

  it("con `keepPreviousData` muestra lo anterior mientras llega lo nuevo", async () => {
    // Sin esto, cambiar de página parpadea a blanco.
    const b = diferida<string>();
    let n = 0;
    const fetcher = () => (n++ === 0 ? Promise.resolve("uno") : b.promesa);
    const { rerender, getByTestId } = render(
      <Sonda id="1" fetcher={fetcher} onRender={() => undefined} keepPreviousData />
    );
    await waitFor(() => expect(getByTestId("data").textContent).toBe("uno"));
    rerender(<Sonda id="2" fetcher={fetcher} onRender={() => undefined} keepPreviousData />);
    await waitFor(() => expect(n).toBe(2));
    // La segunda arrancó pero no llegó: se sigue viendo la primera, sin parpadeo a blanco.
    expect(getByTestId("data").textContent).toBe("uno");
    await act(async () => {
      b.resolver("dos");
      await b.promesa;
    });
    expect(getByTestId("data").textContent).toBe("dos");
  });

  it("un `fetcher` inline no re-dispara la carga en cada render", async () => {
    /* `fetcher` NO participa de las dependencias a propósito: si participara, habría que envolverlo
       en `useCallback` siempre, y olvidarse sería un bucle de pedidos. */
    const llamadas = vi.fn();
    const onRender = vi.fn();
    const Padre = ({ id }: { id: string }) => (
      <Sonda
        id={id}
        fetcher={() => {
          llamadas();
          return Promise.resolve(id);
        }}
        onRender={onRender}
      />
    );
    const { rerender } = render(<Padre id="1" />);
    await waitFor(() => expect(llamadas).toHaveBeenCalledTimes(1));
    rerender(<Padre id="1" />);
    rerender(<Padre id="1" />);
    expect(llamadas).toHaveBeenCalledTimes(1);
  });
});
