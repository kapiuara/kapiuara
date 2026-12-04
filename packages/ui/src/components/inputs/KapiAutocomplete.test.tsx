import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAutocomplete, type KapiAutocompleteProps } from "./KapiAutocomplete";

const CITIES = ["Paraná", "Concepción del Uruguay", "Concordia", "Gualeguaychú"];

type SyncProps = Partial<
  Omit<KapiAutocompleteProps<string>, "value" | "onChange" | "options" | "loadOptions">
>;

const Sync = ({ onText, ...props }: SyncProps & { onText?: (t: string) => void }) => {
  const [value, setValue] = useState("");
  return (
    <KapiAutocomplete
      label="Ciudad"
      options={CITIES}
      {...props}
      value={value}
      onChange={(t) => {
        onText?.(t);
        setValue(t);
      }}
    />
  );
};

const combo = () => screen.getByRole("combobox", { name: "Ciudad" });
const activeOption = () => {
  const id = combo().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("KapiAutocomplete (DOM)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Dentro de un `<dialog>` abierto el menú tiene que portalear AL dialog: está en la top layer,
  // así que un menú portaleado al `.kapi` hermano quedaría pintado debajo y sin poder clickearse
  // (lo resuelve `resolveKapiRoot`). El z-index no alcanza: la top layer le gana a cualquiera.
  it("dentro de un dialog abierto, el menú se dibuja dentro del dialog", async () => {
    const { user, container } = renderKapi(
      <dialog open data-testid="dlg">
        <Sync />
      </dialog>
    );
    const dialog = screen.getByTestId("dlg");
    await user.click(combo());
    const listbox = screen.getByRole("listbox");
    expect(dialog.contains(listbox)).toBe(true);
    // Y no quedó suelto en la raíz `.kapi`, que es el caso que se veía mal.
    expect(listbox.closest("dialog")).toBe(dialog);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Enter durante una composición de IME no elige la opción activa", async () => {
    const onText = vi.fn();
    const { user } = renderKapi(<Sync onText={onText} />);
    await user.type(combo(), "Con");
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).not.toBeNull();
    onText.mockClear();
    fireEvent.keyDown(combo(), { key: "Enter", isComposing: true });
    expect(onText).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(combo(), { key: "Enter" });
    expect(onText).toHaveBeenCalled();
  });

  it("al enfocar abre el listbox; escribir filtra y resalta el fragmento", async () => {
    const { user } = renderKapi(<Sync />);
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    await user.click(combo());
    expect(combo()).toHaveAttribute("aria-expanded", "true");
    expect(combo()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    await user.keyboard("conc");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Concepción del Uruguay",
      "Concordia"
    ]);
    expect(screen.getAllByRole("option")[0]!.querySelector("mark")).toHaveTextContent("Conc");
  });

  it("flechas mueven la opción activa (aria-activedescendant) y Enter elige y cierra", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<Sync onSelect={onSelect} />);
    await user.click(combo());
    await user.keyboard("conc");
    expect(combo()).not.toHaveAttribute("aria-activedescendant");
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Concepción del Uruguay");
    expect(activeOption()).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Concordia");
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("Concordia");
    expect(combo()).toHaveValue("Concordia");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    expect(combo()).toHaveFocus();
  });

  it("Escape cierra sin borrar; ArrowDown lo vuelve a abrir", async () => {
    const { user } = renderKapi(<Sync />);
    await user.click(combo());
    await user.keyboard("par{Escape}");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    expect(combo()).toHaveValue("par");
    await user.keyboard("{ArrowDown}");
    expect(combo()).toHaveAttribute("aria-expanded", "true");
  });

  it("click en una opción la elige sin perder el foco; fillOnSelect={false} no toca el texto", async () => {
    const onSelect = vi.fn();
    const { user } = renderKapi(<Sync onSelect={onSelect} fillOnSelect={false} />);
    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Paraná" }));
    expect(onSelect).toHaveBeenCalledWith("Paraná");
    expect(combo()).toHaveValue("");
    expect(combo()).toHaveFocus();
  });

  it("sin coincidencias anuncia el estado vacío; minChars demora la apertura", async () => {
    const { user } = renderKapi(<Sync minChars={2} />);
    await user.click(combo());
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("x");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("y");
    expect(screen.getByRole("status")).toHaveTextContent("Sin resultados");
  });

  it("al salir del campo se cierra", async () => {
    const { user } = renderKapi(
      <>
        <Sync />
        <button type="button">Otro</button>
      </>
    );
    await user.click(combo());
    await user.tab();
    expect(combo()).toHaveAttribute("aria-expanded", "false");
  });

  it("async: carga con debounce, muestra 'Buscando…' y aria-busy, y descarta respuestas viejas", async () => {
    vi.useFakeTimers();
    const resolvers: Array<(r: string[]) => void> = [];
    const loadOptions = vi.fn(
      () =>
        new Promise<readonly string[]>((resolve) => {
          resolvers.push(resolve);
        })
    );
    const Async = () => {
      const [value, setValue] = useState("");
      return <KapiAutocomplete label="Ciudad" value={value} onChange={setValue} loadOptions={loadOptions} />;
    };
    const { user } = renderKapi(<Async />, {
      user: { advanceTimers: (ms) => vi.advanceTimersByTime(ms) }
    });
    await user.click(combo());
    await user.keyboard("co");
    expect(screen.getByRole("status")).toHaveTextContent("Buscando…");
    expect(combo()).toHaveAttribute("aria-busy", "true");
    act(() => vi.advanceTimersByTime(250));
    expect(loadOptions).toHaveBeenLastCalledWith("co", { signal: expect.any(AbortSignal) });
    await user.keyboard("n");
    act(() => vi.advanceTimersByTime(250));
    expect(loadOptions).toHaveBeenLastCalledWith("con", { signal: expect.any(AbortSignal) });
    await act(async () => resolvers[1]!(["Concordia"]));
    await act(async () => resolvers[0]!(["Colón"]));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Concordia"]);
    expect(combo()).not.toHaveAttribute("aria-busy");
  });

  describe("async: carrera y cancelación", () => {
    type Call = { query: string; signal: AbortSignal | undefined; resolve: (r: string[]) => void };
    const setupAsync = () => {
      vi.useFakeTimers();
      const calls: Call[] = [];
      const loadOptions = vi.fn(
        (query: string, context?: { signal: AbortSignal }) =>
          new Promise<readonly string[]>((resolve) => {
            calls.push({ query, signal: context?.signal, resolve });
          })
      );
      const Async = () => {
        const [value, setValue] = useState("");
        return (
          <KapiAutocomplete label="Ciudad" value={value} onChange={setValue} loadOptions={loadOptions} />
        );
      };
      const view = renderKapi(<Async />, { user: { advanceTimers: (ms) => vi.advanceTimersByTime(ms) } });
      return { ...view, calls, loadOptions };
    };
    const optionTexts = () => screen.getAllByRole("option").map((o) => o.textContent);

    it("una respuesta lenta de 'ab' que llega después de la de 'abc' no pisa sus resultados", async () => {
      const { user, calls } = setupAsync();
      await user.click(combo());
      await user.keyboard("ab");
      act(() => vi.advanceTimersByTime(250));
      await user.keyboard("c");
      act(() => vi.advanceTimersByTime(250));
      const ab = calls.find((c) => c.query === "ab")!;
      const abc = calls.find((c) => c.query === "abc")!;
      await act(async () => abc.resolve(["Abcde"]));
      await act(async () => ab.resolve(["Abra"]));
      expect(optionTexts()).toEqual(["Abcde"]);
      expect(combo()).not.toHaveAttribute("aria-busy");
    });

    it("pasa un `signal` al loader y lo aborta al empezar otro pedido y al desmontar", async () => {
      const { user, calls, loadOptions, unmount } = setupAsync();
      await user.click(combo());
      await user.keyboard("ab");
      act(() => vi.advanceTimersByTime(250));
      expect(loadOptions).toHaveBeenLastCalledWith("ab", { signal: expect.any(AbortSignal) });
      const ab = calls.find((c) => c.query === "ab")!;
      await user.keyboard("c");
      expect(ab.signal?.aborted).toBe(true);
      act(() => vi.advanceTimersByTime(250));
      const abc = calls.find((c) => c.query === "abc")!;
      expect(abc.signal?.aborted).toBe(false);
      unmount();
      expect(abc.signal?.aborted).toBe(true);
    });

    it("un loader que solo acepta la búsqueda sigue funcionando", async () => {
      vi.useFakeTimers();
      const loadOptions = (query: string) => Promise.resolve([`${query}!`]);
      const Async = () => {
        const [value, setValue] = useState("");
        return (
          <KapiAutocomplete label="Ciudad" value={value} onChange={setValue} loadOptions={loadOptions} />
        );
      };
      const { user } = renderKapi(<Async />, { user: { advanceTimers: (ms) => vi.advanceTimersByTime(ms) } });
      await user.click(combo());
      await user.keyboard("pa");
      await act(async () => vi.advanceTimersByTime(250));
      expect(optionTexts()).toEqual(["pa!"]);
    });
  });

  it("no tiene violaciones de axe (cerrado, abierto y vacío)", async () => {
    const { user, container } = renderKapi(<Sync />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(combo());
    expect(await axe(container)).toHaveNoViolations();
    await user.keyboard("zzz");
    expect(await axe(container)).toHaveNoViolations();
  });
});
