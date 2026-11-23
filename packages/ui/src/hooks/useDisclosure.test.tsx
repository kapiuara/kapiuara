import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useDisclosure } from "./useDisclosure";

describe("useDisclosure", () => {
  it("arranca cerrado y `open` / `close` / `toggle` lo mueven", () => {
    const { result } = renderHook(() => useDisclosure());
    expect(result.current[0]).toBe(false);

    act(() => result.current[1].open());
    expect(result.current[0]).toBe(true);

    act(() => result.current[1].close());
    expect(result.current[0]).toBe(false);

    act(() => result.current[1].toggle());
    expect(result.current[0]).toBe(true);
  });

  it("acepta un estado inicial", () => {
    const { result } = renderHook(() => useDisclosure(true));
    expect(result.current[0]).toBe(true);
  });

  it("avisa `onOpen` y `onClose`, y SOLO cuando el estado cambia de verdad", () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useDisclosure(false, { onOpen, onClose }));

    act(() => result.current[1].open());
    expect(onOpen).toHaveBeenCalledTimes(1);

    // Abrir lo que ya está abierto no es un cambio: avisar igual haría que un consumidor que
    // registra la apertura cuente de más.
    act(() => result.current[1].open());
    expect(onOpen).toHaveBeenCalledTimes(1);

    act(() => result.current[1].close());
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => result.current[1].close());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("abrir y cerrar en el MISMO evento avisa los dos, y avisa sincrónicamente", () => {
    // Las dos cosas se perdieron cuando el aviso se sacó a un efecto que compara con el estado
    // anterior: sin cambio neto no avisaba ninguno, y los avisos llegaban después del paint. Un
    // consumidor que restaura el foco o manda analítica en `onOpen` depende de las dos.
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useDisclosure(false, { onOpen, onClose }));

    act(() => {
      result.current[1].open();
      // Sincrónico: ya avisó, sin esperar al commit.
      expect(onOpen).toHaveBeenCalledTimes(1);
      result.current[1].close();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("abrir dos veces en el mismo evento avisa UNA sola", () => {
    const onOpen = vi.fn();
    const { result } = renderHook(() => useDisclosure(false, { onOpen }));
    act(() => {
      result.current[1].open();
      result.current[1].open();
    });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("bajo StrictMode los avisos no se duplican", () => {
    // React exige que los updaters de `setState` sean puros y los corre DOS veces en desarrollo
    // bajo StrictMode. El demo de esta librería monta con StrictMode (`demo/main.tsx`), así que un
    // aviso disparado adentro del updater llega duplicado en el uso real, no en un caso de borde.
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useDisclosure(false, { onOpen, onClose }), {
      wrapper: StrictMode
    });

    act(() => result.current[1].open());
    expect(onOpen).toHaveBeenCalledTimes(1);

    act(() => result.current[1].close());
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => result.current[1].toggle());
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("`toggle` avisa el callback del lado al que va", () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useDisclosure(false, { onOpen, onClose }));

    act(() => result.current[1].toggle());
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    act(() => result.current[1].toggle());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("los handlers son estables entre renders", () => {
    // Importa: van como prop a componentes memoizados y como dependencia de efectos. Si cambian de
    // identidad en cada render, el efecto del consumidor se vuelve a correr sin motivo.
    const { result, rerender } = renderHook(() => useDisclosure());
    const primeros = result.current[1];
    act(() => result.current[1].open());
    rerender();
    expect(result.current[1]).toBe(primeros);
    expect(result.current[1].open).toBe(primeros.open);
  });

  it("un callback que cambia de identidad no rompe la estabilidad de los handlers", () => {
    const { result, rerender } = renderHook(({ cb }) => useDisclosure(false, { onOpen: cb }), {
      initialProps: { cb: vi.fn() }
    });
    const primeros = result.current[1];
    const segundo = vi.fn();
    rerender({ cb: segundo });
    expect(result.current[1]).toBe(primeros);

    // Y aun así se llama al ÚLTIMO callback, no al que había cuando se creó el handler.
    act(() => result.current[1].open());
    expect(segundo).toHaveBeenCalledTimes(1);
  });
});
