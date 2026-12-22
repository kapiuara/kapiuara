import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiConstantSum } from "./KapiConstantSum";

const AREAS = [
  { id: "rent", label: "Alquiler" },
  { id: "food", label: "Comida" },
  { id: "fun", label: "Ocio" }
];

const footer = (container: HTMLElement) =>
  container.querySelector('[data-slot="constantSum-footer"]') as HTMLElement;

describe("KapiConstantSum", () => {
  it("renders one labelled number input per option inside a named group", async () => {
    const { container } = renderKapi(
      <KapiConstantSum label="Reparte 100 puntos" options={AREAS} total={100} />
    );
    expect(screen.getByRole("group", { name: "Reparte 100 puntos" })).toBeTruthy();
    expect(screen.getAllByRole("textbox")).toHaveLength(3);
    expect((screen.getByLabelText("Alquiler") as HTMLInputElement).value).toBe("");
    expect(footer(container).textContent).toBe("Suma: 0 de 100 · faltan 100");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("updates the value and the footer while typing", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} onChange={onChange} />
    );
    await user.type(screen.getByLabelText("Alquiler"), "50");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 50 });
    await user.type(screen.getByLabelText("Comida"), "30");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 50, food: 30 });
    expect(footer(container).textContent).toBe("Suma: 80 de 100 · faltan 20");
    expect(footer(container).getAttribute("data-state")).toBe("under");
  });

  it("reads under, over and exact in the footer, not only by color", async () => {
    const { user, container } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} defaultValue={{ rent: 60, food: 30 }} />
    );
    const status = footer(container);
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("Suma: 90 de 100 · faltan 10");
    expect(status.querySelector("svg")).toBeNull();

    await user.type(screen.getByLabelText("Ocio"), "10");
    expect(status.textContent).toBe("Suma: 100 de 100 · completo");
    expect(status.getAttribute("data-state")).toBe("exact");
    expect(status.querySelector("svg")).toBeTruthy();

    await user.type(screen.getByLabelText("Ocio"), "0");
    expect(status.textContent).toBe("Suma: 190 de 100 · sobran 90");
    expect(status.getAttribute("data-state")).toBe("over");
    expect(status.querySelector("svg")).toBeTruthy();
  });

  it("uses the singular for a remainder of one", () => {
    const { container } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} defaultValue={{ rent: 99 }} />
    );
    expect(footer(container).textContent).toBe("Suma: 99 de 100 · falta 1");
  });

  it("drops the share when the field is emptied and keeps the value while the text is not a number", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiConstantSum
        label="Reparte"
        options={AREAS}
        total={100}
        defaultValue={{ rent: 40 }}
        onChange={onChange}
      />
    );
    const rent = screen.getByLabelText("Alquiler") as HTMLInputElement;
    await user.clear(rent);
    expect(onChange).toHaveBeenLastCalledWith({});
    onChange.mockClear();
    await user.type(rent, "abc");
    expect(onChange).not.toHaveBeenCalled();
    expect(rent.value).toBe("abc");
    await user.tab();
    // Leaving the field shows the committed value again.
    expect(rent.value).toBe("");
  });

  it("commits integers by default and shows the committed number on blur", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} onChange={onChange} />
    );
    const rent = screen.getByLabelText("Alquiler") as HTMLInputElement;
    await user.type(rent, "2,6");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 3 });
    expect(rent.value).toBe("2,6");
    await user.tab();
    expect(rent.value).toBe("3");
  });

  it("accepts decimals with step and clamps to min", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={10} step={0.5} onChange={onChange} />
    );
    await user.type(screen.getByLabelText("Alquiler"), "2.5");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 2.5 });
    await user.type(screen.getByLabelText("Comida"), "-4");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 2.5, food: 0 });
  });

  it("stays put when controlled and the parent ignores the change, and follows a controlled value", async () => {
    const onChange = vi.fn();
    const { user, container, unmount } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} value={{ rent: 10 }} onChange={onChange} />
    );
    await user.type(screen.getByLabelText("Comida"), "5");
    expect(onChange).toHaveBeenLastCalledWith({ rent: 10, food: 5 });
    expect(footer(container).textContent).toBe("Suma: 10 de 100 · faltan 90");
    unmount();

    const Controlled = () => {
      const [value, setValue] = useState<Partial<Record<string, number>>>({});
      return (
        <KapiConstantSum label="Reparte" options={AREAS} total={100} value={value} onChange={setValue} />
      );
    };
    const second = renderKapi(<Controlled />);
    await second.user.type(screen.getByLabelText("Comida"), "25");
    expect(footer(second.container).textContent).toBe("Suma: 25 de 100 · faltan 75");
  });

  it("submits each input as <name>-<id>", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiConstantSum
          label="Reparte"
          name="budget"
          options={AREAS}
          total={100}
          defaultValue={{ rent: 70 }}
        />
      </form>
    );
    await user.type(screen.getByLabelText("Ocio"), "30");
    const data = new FormData(container.querySelector("form") as HTMLFormElement);
    expect(data.get("budget-rent")).toBe("70");
    expect(data.get("budget-food")).toBe("");
    expect(data.get("budget-fun")).toBe("30");
  });

  it("shows the unit next to each input", () => {
    renderKapi(<KapiConstantSum label="Reparte" options={AREAS} total={100} unit="%" />);
    expect(screen.getAllByText("%")).toHaveLength(3);
  });

  it("disables every input with disabled", () => {
    renderKapi(<KapiConstantSum label="Reparte" options={AREAS} total={100} disabled />);
    expect((screen.getByRole("group") as HTMLFieldSetElement).disabled).toBe(true);
    for (const input of screen.getAllByRole("textbox"))
      expect((input as HTMLInputElement).disabled).toBe(true);
  });

  it("is invalid only through invalid / error, never by itself", async () => {
    const { container, rerender } = renderKapi(
      <KapiConstantSum label="Reparte" options={AREAS} total={100} defaultValue={{ rent: 150 }} required />
    );
    for (const input of screen.getAllByRole("textbox")) expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(container.querySelector("legend")?.textContent).toContain("*");
    rerender(
      <KapiConstantSum
        label="Reparte"
        options={AREAS}
        total={100}
        defaultValue={{ rent: 150 }}
        help="Ayuda"
        error="La suma tiene que dar 100"
      />
    );
    for (const input of screen.getAllByRole("textbox"))
      expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toContain("La suma tiene que dar 100");
    expect(screen.getByRole("group").getAttribute("aria-describedby")).toContain(
      screen.getByRole("alert").id
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("takes the footer copy from labels", () => {
    const { container } = renderKapi(
      <KapiConstantSum
        label="Reparte"
        options={AREAS}
        total={100}
        labels={{ sum: (sum, total) => `${sum}/${total}`, under: (left) => `quedan ${left}` }}
      />
    );
    expect(footer(container).textContent).toBe("0/100 · quedan 100");
  });

  it("goes back to the initial value on a native form reset", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiConstantSum label="Reparte" options={AREAS} total={100} defaultValue={{ rent: 20 }} />
        <button type="reset">Limpiar</button>
      </form>
    );
    await user.type(screen.getByLabelText("Comida"), "30");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    await vi.waitFor(() => expect(footer(container).textContent).toBe("Suma: 20 de 100 · faltan 80"));
    expect((screen.getByLabelText("Comida") as HTMLInputElement).value).toBe("");
  });
});
