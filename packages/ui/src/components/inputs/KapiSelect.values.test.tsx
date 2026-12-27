import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiSelect } from "./KapiSelect";

const COUNT = [
  { value: 0, label: "Ninguno" },
  { value: 1, label: "Uno" },
  { value: 2, label: "Dos" }
];
const ACTIVE = [
  { value: true, label: "Activo" },
  { value: false, label: "Inactivo" }
];
const pick = async (user: ReturnType<typeof renderKapi>["user"], name: string) => {
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name }));
};
const sent = (form: HTMLElement) => new FormData(form as HTMLFormElement).getAll("campo");

describe("KapiSelect with values that are not text", () => {
  it("gives back the number, and `0` is a value", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <form>
        <KapiSelect aria-label="Cantidad" name="campo" options={COUNT} defaultValue={2} onChange={onChange} />
      </form>
    );
    const form = container.querySelector("form")!;
    expect(sent(form)).toEqual(["2"]);
    await pick(user, "Ninguno");
    expect(onChange).toHaveBeenCalledExactlyOnceWith(0);
    expect(screen.getByRole("combobox")).toHaveAccessibleDescription("Ninguno");
    expect(sent(form)).toEqual(["0"]);
    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: "Ninguno" })).toHaveAttribute("aria-selected", "true");
  });

  it("`false` is a value, and it can be cleared", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <form>
        <KapiSelect
          aria-label="Estado"
          name="campo"
          options={ACTIVE}
          defaultValue={false}
          clearable
          onChange={onChange}
        />
      </form>
    );
    expect(screen.getByRole("combobox")).toHaveAccessibleDescription("Inactivo");
    expect(sent(container.querySelector("form")!)).toEqual(["false"]);
    await user.click(screen.getByRole("button", { name: /limpiar/i }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(sent(container.querySelector("form")!)).toEqual([""]);
  });

  it("`multiple` keeps the numbers, in order, and Backspace takes the last", async () => {
    const onChange = vi.fn();
    const Host = () => {
      const [value, setValue] = useState([2]);
      return (
        <KapiSelect
          aria-label="Cantidad"
          multiple
          options={COUNT}
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    };
    const { user } = renderKapi(<Host />);
    await pick(user, "Ninguno");
    expect(onChange).toHaveBeenLastCalledWith([2, 0]);
    await user.keyboard("{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith([2]);
  });

  it("`allOption` gives `null`", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect aria-label="Cantidad" allOption options={COUNT} defaultValue={1} onChange={onChange} />
    );
    await pick(user, "Todas");
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('`1` and `"1"` are two values', async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect
        aria-label="Mixto"
        multiple
        virtual
        options={[
          { value: 1, label: "Número" },
          // Mixed values are out of the types, but data from a server can bring them.
          { value: "1" as unknown as number, label: "Texto" }
        ]}
        defaultValue={[1]}
        onChange={onChange}
      />
    );
    await pick(user, "Texto");
    expect(onChange).toHaveBeenLastCalledWith([1, "1"]);
  });

  it("a saved number comes with `selectedOption` while the list is remote", async () => {
    renderKapi(
      <KapiSelect
        aria-label="Persona"
        value={7}
        onChange={() => {}}
        selectedOption={{ value: 7, label: "Ana" }}
        loadOptions={() => Promise.resolve([{ value: 8, label: "Luis" }])}
      />
    );
    expect(screen.getByRole("combobox")).toHaveAccessibleDescription("Ana");
  });
});
