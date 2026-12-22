import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect, type KapiSelectEntry, type KapiSelectOption } from "./KapiSelect";

/*
 * A remote select opened on a saved record: the value is an id whose option is not on the first
 * page the server returns. `selectedOption` carries the label the app already has in the record, so
 * the control shows it without a wrapper and without that option taking the place of the list.
 */
const combo = () => screen.getByRole("combobox", { name: "Persona" });
const optionNames = () => screen.queryAllByRole("option").map((o) => o.textContent);
const hidden = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map((input) => input.value);
const single = (container: HTMLElement) => container.querySelector(".kapisel__single");

const SAVED: KapiSelectOption = { value: "42", label: "Ana Pérez" };
const PAGE_1: KapiSelectOption[] = [
  { value: "1", label: "Bruno Díaz" },
  { value: "2", label: "Carla Gómez" }
];

const manualLoader = () => {
  const calls: { query: string; resolve: (entries: KapiSelectEntry[]) => void }[] = [];
  const loadOptions = vi.fn(
    (query: string) =>
      new Promise<KapiSelectEntry[]>((resolve) => {
        calls.push({ query, resolve });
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

describe("KapiSelect selectedOption", () => {
  it("shows the label of a value that is not among the options", async () => {
    const { container } = renderKapi(
      <KapiSelect aria-label="Persona" name="persona" options={PAGE_1} value="42" selectedOption={SAVED} />
    );
    expect(single(container)).toHaveTextContent("Ana Pérez");
    expect(single(container)).not.toHaveClass("kapisel__unresolved");
    expect(single(container)).toHaveAttribute("title", "Ana Pérez");
    expect(combo()).toHaveAccessibleDescription("Ana Pérez");
    expect(hidden(container)).toEqual(["42"]);
    expect(container.querySelector(".kapisel__placeholder")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("remote: shows the label before any load, still loads the first page, and survives each search", async () => {
    const { calls, loadOptions } = manualLoader();
    const { container, user } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        name="persona"
        loadOptions={loadOptions}
        loadDelay={0}
        defaultValue="42"
        selectedOption={SAVED}
      />,
      fakeTimers()
    );
    expect(single(container)).toHaveTextContent("Ana Pérez");
    expect(loadOptions).not.toHaveBeenCalled();

    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    // The saved option does not stand in for the list: the empty search still asks the server.
    expect(loadOptions).toHaveBeenCalledWith("", expect.anything());
    await act(async () => calls.at(-1)!.resolve(PAGE_1));
    expect(optionNames()).toEqual(["Bruno Díaz", "Carla Gómez"]);
    expect(combo()).toHaveAccessibleDescription("Ana Pérez");

    await user.keyboard("car");
    act(() => vi.advanceTimersByTime(0));
    await act(async () => calls.at(-1)!.resolve([PAGE_1[1]!]));
    expect(optionNames()).toEqual(["Carla Gómez"]);
    expect(combo()).toHaveAccessibleDescription("Ana Pérez");
    expect(hidden(container)).toEqual(["42"]);

    await user.keyboard("{Enter}");
    expect(single(container)).toHaveTextContent("Carla Gómez");
    expect(hidden(container)).toEqual(["2"]);
  });

  it("survives a new `options` list that still does not bring the value", () => {
    const { container, rerender } = renderKapi(
      <KapiSelect aria-label="Persona" options={PAGE_1} value="42" selectedOption={SAVED} />
    );
    rerender(
      <KapiSelect
        aria-label="Persona"
        options={[{ value: "9", label: "Zoe Ruiz" }]}
        value="42"
        selectedOption={SAVED}
      />
    );
    expect(single(container)).toHaveTextContent("Ana Pérez");
  });

  it("an option of the list wins over `selectedOption` for the same value", () => {
    const { container } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        options={[{ value: "42", label: "Ana Pérez Ríos" }]}
        value="42"
        selectedOption={SAVED}
      />
    );
    expect(single(container)).toHaveTextContent("Ana Pérez Ríos");
  });

  it("clearing empties the value and brings the placeholder back", async () => {
    const onChange = vi.fn();
    const { container, user } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        name="persona"
        clearable
        options={PAGE_1}
        defaultValue="42"
        selectedOption={SAVED}
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(onChange).toHaveBeenCalledWith(null);
    expect(single(container)).toBeNull();
    expect(container.querySelector(".kapisel__placeholder")).toHaveTextContent("Seleccionar…");
    expect(hidden(container)).toEqual([""]);
  });

  it("multiple: saved chips carry their label and the picked ones stay when their options leave the list", async () => {
    const Multi = () => {
      const [options, setOptions] = useState(PAGE_1);
      return (
        <>
          <KapiSelect
            aria-label="Persona"
            name="persona"
            multiple
            options={options}
            defaultValue={["42", "77"]}
            selectedOption={[SAVED, { value: "77", label: "Dora Luz" }]}
          />
          <button type="button" onClick={() => setOptions([{ value: "9", label: "Zoe Ruiz" }])}>
            otra página
          </button>
        </>
      );
    };
    const { container, user } = renderKapi(<Multi />);
    expect(screen.getByRole("button", { name: "Quitar Ana Pérez" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Dora Luz" })).toBeInTheDocument();

    await user.click(combo());
    await user.click(screen.getByRole("option", { name: "Bruno Díaz" }));
    expect(hidden(container)).toEqual(["42", "77", "1"]);
    await user.click(screen.getByRole("button", { name: "otra página" }));
    expect(screen.getByRole("button", { name: "Quitar Bruno Díaz" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Ana Pérez" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar Ana Pérez" }));
    expect(hidden(container)).toEqual(["77", "1"]);
    expect(screen.queryByRole("button", { name: "Quitar Ana Pérez" })).toBeNull();
  });

  it("keyboard is unchanged: with the value outside the list, ArrowDown opens on the first option", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Persona"
        options={PAGE_1}
        defaultValue="42"
        selectedOption={SAVED}
        onChange={onChange}
      />
    );
    await user.tab();
    await user.keyboard("{ArrowDown}");
    const options = screen.getAllByRole("option");
    expect(optionNames()).toEqual(["Bruno Díaz", "Carla Gómez"]);
    expect(combo()).toHaveAttribute("aria-activedescendant", options[0]!.id);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("2");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
  });

  it("without `selectedOption` an unknown value keeps the neutral mark (unchanged)", () => {
    const { container } = renderKapi(<KapiSelect aria-label="Persona" options={PAGE_1} value="42" />);
    expect(single(container)).toHaveTextContent("…");
    expect(single(container)).toHaveClass("kapisel__unresolved");
  });

  it("a `selectedOption` for another value is ignored", () => {
    const { container } = renderKapi(
      <KapiSelect aria-label="Persona" options={PAGE_1} value="1" selectedOption={SAVED} />
    );
    expect(single(container)).toHaveTextContent("Bruno Díaz");
  });
});

describe("KapiSelect remote: prompt to type", () => {
  it("an empty search that brings nothing asks to type; a typed one says there are no options", async () => {
    const { calls, loadOptions } = manualLoader();
    const { user } = renderKapi(
      <KapiSelect aria-label="Persona" loadOptions={loadOptions} loadDelay={0} />,
      fakeTimers()
    );
    await user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    await act(async () => calls.at(-1)!.resolve([]));
    expect(screen.getByRole("status")).toHaveTextContent("Escribe para buscar");

    await user.keyboard("zz");
    act(() => vi.advanceTimersByTime(0));
    await act(async () => calls.at(-1)!.resolve([]));
    expect(screen.getByRole("status")).toHaveTextContent("Sin opciones");
  });

  it("`emptyMessage` and `labels.searchPrompt` win over the default prompt", async () => {
    const first = manualLoader();
    const withEmpty = renderKapi(
      <KapiSelect aria-label="Persona" loadOptions={first.loadOptions} loadDelay={0} emptyMessage="Nada" />,
      fakeTimers()
    );
    await withEmpty.user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    await act(async () => first.calls.at(-1)!.resolve([]));
    expect(screen.getByRole("status")).toHaveTextContent("Nada");
    withEmpty.unmount();

    const second = manualLoader();
    const withLabel = renderKapi(
      <KapiSelect
        aria-label="Persona"
        loadOptions={second.loadOptions}
        loadDelay={0}
        labels={{ searchPrompt: "Escribe un apellido" }}
      />,
      fakeTimers()
    );
    await withLabel.user.click(combo());
    act(() => vi.advanceTimersByTime(0));
    await act(async () => second.calls.at(-1)!.resolve([]));
    expect(screen.getByRole("status")).toHaveTextContent("Escribe un apellido");
  });

  it("a local select with no options still says there are none (unchanged)", async () => {
    const { user } = renderKapi(<KapiSelect aria-label="Persona" options={[]} />);
    await user.click(combo());
    expect(screen.getByRole("status")).toHaveTextContent("Sin opciones");
  });
});
