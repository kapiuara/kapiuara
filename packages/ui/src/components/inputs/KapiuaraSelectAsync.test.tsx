import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { axe } from "../../test/axe";
import { KapiuaraSelect, type KapiuaraSelectEntry, type KapiuaraSelectOption } from "./KapiuaraSelect";

const combo = () => screen.getByRole("combobox", { name: "Ciudad" });
const optionNames = () => screen.queryAllByRole("option").map((o) => o.textContent);

type Pending = {
  query: string;
  signal: AbortSignal;
  resolve: (entries: KapiuaraSelectEntry[]) => void;
  reject: (error: unknown) => void;
};

/** `loadOptions` manual: cada llamada queda pendiente hasta resolverla desde el test. */
const manualLoader = () => {
  const calls: Pending[] = [];
  const loadOptions = vi.fn(
    (query: string, { signal }: { signal: AbortSignal }) =>
      new Promise<KapiuaraSelectEntry[]>((resolve, reject) => {
        calls.push({ query, signal, resolve, reject });
      })
  );
  return { calls, loadOptions };
};

const fakeTimers = () => {
  vi.useFakeTimers();
  return { user: { advanceTimers: (ms: number) => vi.advanceTimersByTime(ms) } };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("KapiuaraSelect async (loadOptions)", () => {
  it("carga tras el debounce con lo tipeado, muestra el spinner y luego las opciones", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("sal");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(combo()).toHaveAttribute("aria-busy", "true");
    act(() => vi.advanceTimersByTime(299));
    expect(loadOptions).not.toHaveBeenCalledWith("sal", expect.anything());
    act(() => vi.advanceTimersByTime(1));
    expect(loadOptions).toHaveBeenLastCalledWith("sal", { signal: expect.any(AbortSignal) });
    await act(async () => calls.at(-1)!.resolve([{ value: "slt", label: "Salto" }]));
    expect(optionNames()).toEqual(["Salto"]);
    expect(combo()).not.toHaveAttribute("aria-busy");
  });

  it('abrir con búsqueda vacía y sin options carga para ""', async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} loadDelay={0} />,
      fakeTimers()
    );
    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    expect(loadOptions).toHaveBeenCalledWith("", expect.anything());
    await act(async () => calls[0]!.resolve([{ value: "a", label: "Artigas" }]));
    expect(optionNames()).toEqual(["Artigas"]);
  });

  it("abrir con búsqueda vacía y con options las muestra sin cargar", async () => {
    const { loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        loadOptions={loadOptions}
        options={[{ value: "p", label: "Paysandú" }]}
      />,
      fakeTimers()
    );
    await user.click(combo());
    act(() => vi.advanceTimersByTime(1000));
    expect(loadOptions).not.toHaveBeenCalled();
    expect(optionNames()).toEqual(["Paysandú"]);
  });

  it("un error de carga no queda guardado: al cerrar y reabrir se vuelve a cargar", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} loadDelay={0} />,
      fakeTimers()
    );
    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    await act(async () => calls[0]!.reject(new Error("500")));
    expect(screen.getByRole("status")).toHaveTextContent("No se pudieron cargar las opciones");
    await user.keyboard("{Escape}");
    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    expect(calls).toHaveLength(2);
    await act(async () => calls[1]!.resolve([{ value: "a", label: "Artigas" }]));
    expect(optionNames()).toEqual(["Artigas"]);
  });

  it("un throw sincrónico de loadOptions va al estado de error (no escapa del timer)", async () => {
    const loadOptions = vi.fn((): Promise<KapiuaraSelectEntry[]> => {
      throw new Error("boom");
    });
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} loadDelay={0} />,
      fakeTimers()
    );
    await user.click(combo());
    await act(async () => vi.advanceTimersByTime(0));
    expect(loadOptions).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("No se pudieron cargar las opciones");
  });

  it("una respuesta vieja que llega tarde no pisa la nueva y el pedido viejo se aborta", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        loadOptions={loadOptions}
        options={[{ value: "x", label: "Xx" }]}
      />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("co");
    act(() => vi.advanceTimersByTime(300));
    await user.keyboard("n");
    act(() => vi.advanceTimersByTime(300));
    expect(calls.map((c) => c.query)).toEqual(["co", "con"]);
    expect(calls[0]!.signal.aborted).toBe(true);
    await act(async () => calls[1]!.resolve([{ value: "cdia", label: "Concordia" }]));
    await act(async () => calls[0]!.resolve([{ value: "col", label: "Colón" }]));
    expect(optionNames()).toEqual(["Concordia"]);
  });

  it("si la carga falla muestra loadError en la región de estado", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        loadOptions={loadOptions}
        options={[{ value: "x", label: "Xx" }]}
      />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("z");
    act(() => vi.advanceTimersByTime(300));
    await act(async () => calls[0]!.reject(new Error("500")));
    expect(screen.getByRole("status")).toHaveTextContent("No se pudieron cargar las opciones");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("al desmontar aborta el pedido en curso", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user, unmount } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} loadDelay={0} />,
      fakeTimers()
    );
    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    unmount();
    expect(calls[0]!.signal.aborted).toBe(true);
  });

  it("el label del seleccionado sobrevive cuando cambian las opciones cargadas o las options", async () => {
    const { calls, loadOptions } = manualLoader();
    const Multi = () => {
      const [value, setValue] = useState<string[]>([]);
      return (
        <KapiuaraSelect
          aria-label="Ciudad"
          multiple
          name="c"
          loadOptions={loadOptions}
          value={value}
          onChange={setValue}
        />
      );
    };
    const { user } = renderKapiuara(<Multi />, fakeTimers());
    await user.click(combo());
    await user.keyboard("sa");
    act(() => vi.advanceTimersByTime(300));
    await act(async () => calls.at(-1)!.resolve([{ value: "slt", label: "Salto" }]));
    await user.keyboard("{Enter}");
    await user.keyboard("pa");
    act(() => vi.advanceTimersByTime(300));
    await act(async () => calls.at(-1)!.resolve([{ value: "pay", label: "Paysandú" }]));
    expect(optionNames()).toEqual(["Paysandú"]);
    expect(screen.getByRole("button", { name: "Quitar Salto" })).toBeInTheDocument();
    expect(document.querySelector('input[type="hidden"][name="c"]')).toHaveValue("slt");
  });

  it("controlado: el label se conserva aunque el valor salga de options", () => {
    const loadOptions = vi.fn(() => new Promise<KapiuaraSelectEntry[]>(() => {}));
    const { rerender } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        loadOptions={loadOptions}
        options={[{ value: "slt", label: "Salto" }]}
        value="slt"
      />
    );
    expect(combo()).toHaveAccessibleDescription("Salto");
    rerender(<KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} options={[]} value="slt" />);
    expect(combo()).toHaveAccessibleDescription("Salto");
  });

  it("la prop loading externa sigue funcionando junto a loadOptions", async () => {
    const loadOptions = vi.fn(() => Promise.resolve([]));
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        loading
        loadOptions={loadOptions}
        options={[{ value: "a", label: "A" }]}
      />
    );
    expect(combo()).toHaveAttribute("aria-busy", "true");
    await user.click(combo());
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
  });
});

describe("KapiuaraSelect creatable (onCreate)", () => {
  const options = [
    { value: "a", label: "Alfa" },
    { value: "b", label: "Beta" }
  ];

  it("ofrece Crear “texto” sin coincidencia exacta; Enter llama onCreate y elige la opción devuelta", async () => {
    const onCreate = vi.fn((text: string): KapiuaraSelectOption => ({
      value: text.toLowerCase(),
      label: text
    }));
    const onChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" options={options} onCreate={onCreate} onChange={onChange} />
    );
    await user.click(combo());
    await user.keyboard("  Gamma ");
    const create = screen.getByRole("option", { name: "Crear “Gamma”" });
    expect(combo()).toHaveAttribute("aria-activedescendant", create.id);
    await user.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledWith("Gamma");
    expect(onChange).toHaveBeenCalledWith("gamma");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    expect(combo()).toHaveAccessibleDescription("Gamma");
  });

  it("múltiple con onCreate async: la opción resuelta se agrega como chip", async () => {
    const onCreate = vi.fn(async (text: string) => ({ value: `new-${text}`, label: text }));
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        multiple
        options={options}
        defaultValue={["a"]}
        onCreate={onCreate}
      />
    );
    await user.click(combo());
    await user.keyboard("Delta");
    await user.click(screen.getByRole("option", { name: "Crear “Delta”" }));
    expect(await screen.findByRole("button", { name: "Quitar Delta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Alfa" })).toBeInTheDocument();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("onCreate sin retorno: no cambia el valor (el consumidor actualiza options/value)", async () => {
    const onCreate = vi.fn(() => undefined);
    const onChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" options={options} onCreate={onCreate} onChange={onChange} />
    );
    await user.click(combo());
    await user.keyboard("Zeta{Enter}");
    expect(onCreate).toHaveBeenCalledWith("Zeta");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("con coincidencia exacta (sin acentos ni mayúsculas) no ofrece crear; con parcial va al final", async () => {
    const { user } = renderKapiuara(
      <KapiuaraSelect
        aria-label="Ciudad"
        options={[{ value: "j", label: "José" }]}
        onCreate={() => undefined}
      />
    );
    await user.click(combo());
    await user.keyboard("JOSE");
    expect(optionNames()).toEqual(["José"]);
    await user.keyboard("{Backspace}");
    expect(optionNames()).toEqual(["José", "Crear “JOS”"]);
    expect(combo()).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "José" }).id);
  });

  it("no ofrece crear mientras carga", async () => {
    const { loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} onCreate={() => undefined} />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("nuevo");
    expect(screen.queryByRole("option", { name: /Crear/ })).not.toBeInTheDocument();
  });

  it("sin violaciones de axe con la opción de crear visible", async () => {
    const { user, container } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" options={options} onCreate={() => undefined} />
    );
    await user.click(combo());
    await user.keyboard("Omega");
    expect(screen.getByRole("option", { name: "Crear “Omega”" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("async + creatable: sin resultados, Crear queda activa y Enter llama onCreate", async () => {
    const { calls, loadOptions } = manualLoader();
    const onCreate = vi.fn(() => undefined);
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} onCreate={onCreate} />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("nueva");
    act(() => vi.advanceTimersByTime(300));
    await act(async () => calls.at(-1)!.resolve([]));
    const create = screen.getByRole("option", { name: "Crear “nueva”" });
    expect(combo()).toHaveAttribute("aria-activedescendant", create.id);
    await user.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledWith("nueva");
  });

  it("async + creatable: con resultados parciales la activa es la primera opción, no Crear", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" loadOptions={loadOptions} onCreate={() => undefined} />,
      fakeTimers()
    );
    await user.click(combo());
    await user.keyboard("sal");
    act(() => vi.advanceTimersByTime(300));
    await act(async () => calls.at(-1)!.resolve([{ value: "slt", label: "Salto" }]));
    expect(optionNames()).toEqual(["Salto", "Crear “sal”"]);
    expect(combo()).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Salto" }).id
    );
  });

  it("onCreate async que falla: muestra createError, conserva lo tipeado y no deja rechazos sin manejar", async () => {
    const error = new Error("409");
    const onCreate = vi.fn(() => Promise.reject(error));
    const onChange = vi.fn();
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { user } = renderKapiuara(
        <KapiuaraSelect aria-label="Ciudad" options={options} onCreate={onCreate} onChange={onChange} />
      );
      await user.click(combo());
      await user.keyboard("Delta{Enter}");
      expect(await screen.findByRole("status")).toHaveTextContent("No se pudo crear la opción");
      expect(combo()).toHaveValue("Delta");
      expect(onChange).not.toHaveBeenCalled();
      // El motivo queda observable en la consola.
      expect(logged).toHaveBeenCalledWith(error);
      // Reintentar: la fila Crear sigue disponible.
      await user.keyboard("{Enter}");
      expect(onCreate).toHaveBeenCalledTimes(2);
    } finally {
      logged.mockRestore();
    }
  });

  it("mientras onCreate async corre: no se reentra, aria-busy y lo tipeado después se conserva", async () => {
    let resolveCreate: (o: KapiuaraSelectOption) => void = () => {};
    const onCreate = vi.fn(
      () =>
        new Promise<KapiuaraSelectOption>((resolve) => {
          resolveCreate = resolve;
        })
    );
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" multiple options={options} onCreate={onCreate} />
    );
    await user.click(combo());
    await user.keyboard("Delta");
    const create = screen.getByRole("option", { name: "Crear “Delta”" });
    // Dos clicks en el mismo render (antes de que se oculte la fila) y luego Enter: una sola llamada.
    act(() => {
      create.click();
      create.click();
    });
    await user.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(combo()).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("option", { name: /Crear/ })).not.toBeInTheDocument();
    await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}Eps");
    await act(async () => resolveCreate({ value: "delta", label: "Delta" }));
    expect(screen.getByRole("button", { name: "Quitar Delta" })).toBeInTheDocument();
    expect(combo()).toHaveValue("Eps");
    expect(combo()).not.toHaveAttribute("aria-busy");
  });

  it("si lo tipeado sigue igual al creado, se limpia la búsqueda al resolver", async () => {
    const onCreate = vi.fn(async (text: string) => ({ value: text, label: text }));
    const { user } = renderKapiuara(
      <KapiuaraSelect aria-label="Ciudad" multiple options={options} onCreate={onCreate} />
    );
    await user.click(combo());
    await user.keyboard("Delta{Enter}");
    expect(await screen.findByRole("button", { name: "Quitar Delta" })).toBeInTheDocument();
    expect(combo()).toHaveValue("");
  });
});
