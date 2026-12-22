import { fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiField } from "./KapiField";
import { KapiNumberInput } from "./KapiNumberInput";

const field = (name = "Monto") => screen.getByRole<HTMLInputElement>("textbox", { name });

describe("KapiNumberInput (DOM)", () => {
  it("replaces the value when the field is entered with Tab and typed over (1000 → 1234,56, not 10001234,56)", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" defaultValue={1000} onChange={onChange} />);
    const input = field();
    expect(input).toHaveValue("1.000,00");
    await user.tab();
    expect(input).toHaveFocus();
    await user.keyboard("1234,56");
    expect(input).toHaveValue("1234,56");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(1234.56);
    expect(input).toHaveValue("1.234,56");
  });

  it("shows the raw text with everything selected on focus, by Tab and by click", async () => {
    const { user } = renderKapi(
      <>
        <KapiNumberInput label="Monto" defaultValue={1234.5} />
        <KapiNumberInput label="Otro" defaultValue={2000} />
      </>
    );
    await user.tab();
    const first = field();
    expect(first).toHaveValue("1234,5");
    expect([first.selectionStart, first.selectionEnd]).toEqual([0, 6]);
    const second = field("Otro");
    await user.click(second);
    expect(first).toHaveValue("1.234,50");
    expect(second).toHaveFocus();
    expect(second).toHaveValue("2000");
    expect([second.selectionStart, second.selectionEnd]).toEqual([0, 4]);
  });

  it("accepts a decimal comma and a decimal point, and formats thousands on blur", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" onChange={onChange} />);
    const input = field();
    await user.type(input, "1500,5");
    expect(onChange).toHaveBeenLastCalledWith(1500.5);
    await user.tab();
    expect(input).toHaveValue("1.500,50");
    await user.clear(input);
    await user.type(input, "2500.75");
    expect(onChange).toHaveBeenLastCalledWith(2500.75);
    await user.tab();
    expect(input).toHaveValue("2.500,75");
  });

  it("ignores pasted thousands separators and drops what is not part of a number", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" onChange={onChange} />);
    const input = field();
    await user.click(input);
    await user.paste("$ 1.234.567,89");
    expect(input).toHaveValue("1.234.567,89");
    expect(onChange).toHaveBeenLastCalledWith(1234567.89);
    await user.tab();
    expect(input).toHaveValue("1.234.567,89");
  });

  it("emits null when emptied and nothing for text that is not a number yet", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiNumberInput label="Monto" defaultValue={5} allowNegative onChange={onChange} />
    );
    const input = field();
    await user.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
    onChange.mockClear();
    await user.type(input, "-");
    await user.type(input, ",");
    expect(onChange).not.toHaveBeenCalled();
    await user.type(input, "5");
    expect(onChange).toHaveBeenLastCalledWith(-0.5);
    await user.clear(input);
    await user.tab();
    expect(input).toHaveValue("");
  });

  it("clamps to min and max on blur, not while typing", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" min={10} max={100} onChange={onChange} />);
    const input = field();
    await user.type(input, "500");
    expect(onChange).toHaveBeenLastCalledWith(500);
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(100);
    expect(input).toHaveValue("100,00");
    await user.clear(input);
    await user.type(input, "3");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(10);
    expect(input).toHaveValue("10,00");
  });

  it("does not change an out-of-range value just by passing through the field", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiNumberInput label="Monto" defaultValue={500} max={100} onChange={onChange} />
    );
    await user.tab();
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("500,00");
  });

  it("drops the minus sign unless allowNegative", async () => {
    const onChange = vi.fn();
    const { user, unmount } = renderKapi(<KapiNumberInput label="Monto" onChange={onChange} />);
    await user.type(field(), "-25");
    expect(field()).toHaveValue("25");
    expect(onChange).toHaveBeenLastCalledWith(25);
    unmount();

    const { user: user2 } = renderKapi(<KapiNumberInput label="Monto" allowNegative onChange={onChange} />);
    await user2.type(field(), "-25");
    expect(onChange).toHaveBeenLastCalledWith(-25);
    await user2.tab();
    expect(field()).toHaveValue("-25,00");
  });

  it("honors decimals, with 0 for integers", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Cantidad" decimals={0} onChange={onChange} />);
    const input = field("Cantidad");
    expect(input).toHaveAttribute("inputmode", "numeric");
    await user.type(input, "12500");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(12500);
    expect(input).toHaveValue("12.500");
  });

  it('decimals "auto" keeps the decimals as typed: no padding zeros and no rounding', async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <form>
        <KapiNumberInput label="Valor" name="value" decimals="auto" defaultValue={30} onChange={onChange} />
      </form>
    );
    const input = field("Valor");
    expect(input).toHaveValue("30");
    expect(input).toHaveAttribute("inputmode", "decimal");
    await user.clear(input);
    await user.type(input, "3,14159");
    expect(onChange).toHaveBeenLastCalledWith(3.14159);
    await user.tab();
    expect(input).toHaveValue("3,14159");
    expect(new FormData(container.querySelector("form")!).get("value")).toBe("3.14159");
    await user.clear(input);
    await user.type(input, "1234,50");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(1234.5);
    expect(input).toHaveValue("1.234,5");
  });

  it("clamp false leaves an out-of-range number as typed on blur and on Enter", async () => {
    const onChange = vi.fn();
    const { user, container } = renderKapi(
      <form onSubmit={(e) => e.preventDefault()}>
        <KapiNumberInput label="Monto" name="amount" min={10} max={100} clamp={false} onChange={onChange} />
      </form>
    );
    const input = field();
    await user.type(input, "500");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(500);
    expect(input).toHaveValue("500,00");
    expect(new FormData(container.querySelector("form")!).get("amount")).toBe("500");
    await user.clear(input);
    await user.type(input, "3{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(input).toHaveValue("3");
    await user.tab();
    expect(input).toHaveValue("3,00");
  });

  it("is a text field without spinner, and the wheel never changes the value", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" defaultValue={10} onChange={onChange} />);
    const input = field();
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("inputmode", "decimal");
    await user.click(input);
    fireEvent.wheel(input, { deltaY: -100 });
    fireEvent.wheel(input, { deltaY: 100 });
    await user.keyboard("{ArrowUp}{ArrowDown}");
    expect(input).toHaveValue("10");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("submits the plain number with a dot decimal through a hidden input", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiNumberInput label="Monto" name="amount" defaultValue={1234.5} />
      </form>
    );
    const form = container.querySelector("form")!;
    expect(field()).not.toHaveAttribute("name");
    expect(new FormData(form).get("amount")).toBe("1234.5");
    await user.clear(field());
    expect(new FormData(form).get("amount")).toBe("");
    await user.type(field(), "99,9");
    expect(new FormData(form).get("amount")).toBe("99.9");
  });

  it("clamps on Enter so an implicit submit sends the clamped number", async () => {
    const { user, container } = renderKapi(
      <form onSubmit={(e) => e.preventDefault()}>
        <KapiNumberInput label="Monto" name="amount" max={100} />
      </form>
    );
    await user.type(field(), "250{Enter}");
    expect(new FormData(container.querySelector("form")!).get("amount")).toBe("100");
    expect(field()).toHaveValue("100");
  });

  it("goes back to its initial value when the form is reset", async () => {
    const { user, container } = renderKapi(
      <form>
        <KapiNumberInput label="Monto" name="amount" defaultValue={10} />
        <button type="reset">Restablecer</button>
      </form>
    );
    await user.type(field(), "5");
    await user.click(screen.getByRole("button", { name: "Restablecer" }));
    await vi.waitFor(() => expect(field()).toHaveValue("10,00"));
    expect(new FormData(container.querySelector("form")!).get("amount")).toBe("10");
  });

  it("follows a controlled value and leaves the decision to the owner", async () => {
    const onChange = vi.fn();
    const Controlled = () => {
      const [value, setValue] = useState<number | null>(1000);
      return (
        <>
          <KapiNumberInput
            label="Monto"
            value={value}
            onChange={(next) => {
              onChange(next);
              setValue(next);
            }}
          />
          <button type="button" onClick={() => setValue(42)}>
            Fijar
          </button>
        </>
      );
    };
    const { user } = renderKapi(<Controlled />);
    const input = field();
    await user.type(input, "250");
    expect(input).toHaveValue("250");
    expect(onChange).toHaveBeenLastCalledWith(250);
    await user.click(screen.getByRole("button", { name: "Fijar" }));
    expect(input).toHaveValue("42,00");
  });

  it("keeps showing the owner's value when a controlled owner ignores the change", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" value={7} onChange={onChange} />);
    await user.type(field(), "99");
    expect(onChange).toHaveBeenLastCalledWith(99);
    await user.tab();
    expect(field()).toHaveValue("7,00");
  });

  it("does not edit when disabled or readOnly", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiNumberInput label="Bloqueado" defaultValue={1500} disabled name="blocked" onChange={onChange} />
        <KapiNumberInput label="Lectura" defaultValue={2500} readOnly onChange={onChange} />
      </>
    );
    expect(field("Bloqueado")).toBeDisabled();
    expect(document.querySelector('input[type="hidden"][name="blocked"]')).toBeDisabled();
    const readOnly = field("Lectura");
    await user.click(readOnly);
    await user.keyboard("9");
    expect(readOnly).toHaveValue("2.500,00");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("draws prefix and suffix in the library input box, read with the field", () => {
    const { container } = renderKapi(
      <KapiNumberInput label="Precio" prefix="$" suffix="ARS" defaultValue={10} />
    );
    const input = field("Precio");
    expect(container.querySelector(".kapi-inputbox")).toHaveClass("kapi-numberinput");
    const described = (input.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    const texts = described.map((id) => container.querySelector(`[id="${id}"]`)?.textContent);
    expect(texts).toEqual(expect.arrayContaining(["$", "ARS"]));
  });

  it("forwards ref, onBlur, invalid, required, placeholder and aria-* to the input", async () => {
    const ref = createRef<HTMLInputElement>();
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <KapiNumberInput
        ref={ref}
        aria-label="Monto"
        invalid
        required
        placeholder="0,00"
        size="lg"
        onBlur={onBlur}
      />
    );
    const input = field();
    expect(ref.current).toBe(input);
    expect(input).toBeInvalid();
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("placeholder", "0,00");
    expect(input).toHaveClass("kapi-numberinput", "kapi-input--lg");
    await user.click(input);
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("takes the separators from the locale provider", async () => {
    const { user } = renderKapi(
      <KapiLocaleProvider locale="en-US">
        <KapiNumberInput label="Amount" defaultValue={1234.5} />
      </KapiLocaleProvider>
    );
    expect(field("Amount")).toHaveValue("1,234.50");
    await user.tab();
    expect(field("Amount")).toHaveValue("1234.5");
  });

  it("works inside KapiField, linked to its label, without a11y violations", async () => {
    const { container } = renderKapi(
      <KapiField label="Importe" help="Sin impuestos" required>
        <KapiNumberInput defaultValue={1000} prefix="$" />
      </KapiField>
    );
    const input = screen.getByLabelText(/Importe/);
    expect(input).toHaveValue("1.000,00");
    expect(input).toHaveAccessibleDescription(expect.stringContaining("Sin impuestos"));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiNumberInput · a bouncing separator key", () => {
  it("never turns 1234,,50 into 123450: the amount stays at what was readable", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiNumberInput label="Monto" min={0} clamp={false} onChange={onChange} />);
    const input = field();
    await user.click(input);
    await user.keyboard("1234,,50");
    await user.tab();
    const values = onChange.mock.calls.map(([value]) => value as number | null);
    expect(values.every((value) => value === null || value <= 1234)).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(1234);
    expect(input).toHaveValue("1.234,00");
  });
});

describe('KapiNumberInput · decimals "auto" and thousands', () => {
  it("keeps 15.000 as fifteen thousand, typed key by key", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiNumberInput label="Monto" decimals="auto" clamp={false} onChange={onChange} />
    );
    const input = field();
    await user.click(input);
    await user.keyboard("15.000");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(15000);
    expect(input).toHaveValue("15.000");
  });
});
