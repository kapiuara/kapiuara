import { screen, waitFor } from "@testing-library/react";
import { useState, type ComponentProps, type ComponentType } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker, type KapiDatePickerProps } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

const field = () => screen.getByRole("textbox");

describe('valueType="iso"', () => {
  it("shows, emits and clears text, and works with a string state", async () => {
    const seen = vi.fn();
    const Host = () => {
      const [value, setValue] = useState("2026-07-31");
      seen(value);
      return <KapiDatePicker valueType="iso" name="f" label="Fecha" value={value} onChange={setValue} />;
    };
    const { user, container } = renderKapi(<Host />);
    expect(field()).toHaveValue("31/07/2026");
    await user.clear(field());
    await user.type(field(), "01082026");
    await user.tab();
    expect(seen).toHaveBeenLastCalledWith("2026-08-01");
    expect(container.querySelector("input[name=f]")).toHaveValue("2026-08-01");
    await user.clear(field());
    await user.tab();
    expect(seen).toHaveBeenLastCalledWith("");
  });

  it("time and datetime", async () => {
    const onChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiDatePicker
        valueType="iso"
        mode="time"
        aria-label="Hora"
        defaultValue="08:05:00"
        onChange={onChange}
      />
    );
    expect(field()).toHaveValue("08:05");
    await user.clear(field());
    await user.type(field(), "0930");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith("09:30");
    rerender(
      <KapiDatePicker valueType="iso" key="b" mode="datetime" aria-label="Hora" value="2026-07-31T08:05" />
    );
    expect(field()).toHaveValue("31/07/2026 08:05");
  });

  it("null and an empty text are an empty controlled field", () => {
    renderKapi(
      <KapiDatePicker valueType="iso" aria-label="Fecha" value={null} min="" max={null} onChange={() => {}} />
    );
    expect(field()).toHaveValue("");
  });

  it("range: each end is text, and an open one is empty", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDateRangePicker
        valueType="iso"
        label="Período"
        defaultValue={{ from: "2026-07-01", to: null }}
        onChange={onChange}
      />
    );
    expect(field()).toHaveValue("01/07/2026 –");
    await user.clear(field());
    await user.type(field(), "01/07/2026 – 05/07/2026");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith({ from: "2026-07-01", to: "2026-07-05" });
  });

  it("a time with seconds does not change by entering and leaving the field", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker
        valueType="iso"
        mode="datetime"
        label="Inicio"
        value="2026-07-31T11:05:30.250Z"
        onChange={onChange}
      />
    );
    await user.click(field());
    await user.tab();
    expect(field()).not.toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("types: `Date` stays the default", () => {
    <KapiDatePicker onChange={(d) => expectTypeOf(d).toEqualTypeOf<Date | null>()} />;
    <KapiDatePicker valueType="iso" onChange={(d) => expectTypeOf(d).toEqualTypeOf<string>()} />;
    // @ts-expect-error without `valueType` a text is not a value
    <KapiDatePicker value="2026-07-31" />;
    expectTypeOf<ComponentProps<typeof KapiDatePicker>>().toEqualTypeOf<KapiDatePickerProps>();
  });
});

describe("a typed date that is not accepted says why", () => {
  const typeAndLeave = async (user: ReturnType<typeof renderKapi>["user"], text: string) => {
    await user.clear(field());
    await user.type(field(), text);
    await user.tab();
  };

  it("out of range, until the next change", async () => {
    const { user } = renderKapi(
      <KapiDatePicker
        valueType="iso"
        label="Fecha"
        defaultValue="2026-07-10"
        min="2026-07-01"
        max="2026-07-31"
      />
    );
    await typeAndLeave(user, "05082026");
    expect(field()).toHaveValue("05/08/2026");
    expect(screen.getByRole("alert")).toHaveTextContent("Elige una fecha del 01/07/2026 al 31/07/2026.");
    expect(field()).toBeInvalid();
    await typeAndLeave(user, "11072026");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field()).toBeValid();
  });

  it("not a date, also in the range picker", async () => {
    const { user } = renderKapi(<KapiDateRangePicker label="Período" />);
    await typeAndLeave(user, "99/99/2026");
    expect(screen.getByRole("alert")).toHaveTextContent("no es un valor válido");
  });

  it.each([
    ["date", KapiDatePicker],
    ["range", KapiDateRangePicker]
  ] as [string, ComponentType<{ label: string }>][])(
    "stays after leaving again without typing, and goes away on typing (%s)",
    async (_name, Picker) => {
      const { user } = renderKapi(<Picker label="Fecha" />);
      await typeAndLeave(user, "99999999");
      await user.click(field());
      await user.tab();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      await user.type(field(), "1");
      expect(screen.queryByRole("alert")).toBeNull();
    }
  );

  it("goes away when the value changes from outside or the form is reset", async () => {
    const { user, rerender } = renderKapi(
      <KapiDatePicker valueType="iso" label="Fecha" value="2026-07-10" />
    );
    await typeAndLeave(user, "99999999");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    rerender(<KapiDatePicker valueType="iso" label="Fecha" value="2026-07-20" />);
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(
      <form>
        <KapiDateRangePicker label="Fecha" />
        <button type="reset">Vaciar</button>
      </form>
    );
    await typeAndLeave(user, "99999999");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Vaciar" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("the app's error wins, and `onInputReject` leaves it to the app", async () => {
    const onInputReject = vi.fn();
    const { user, rerender } = renderKapi(<KapiDatePicker label="Fecha" error="Falta la fecha" />);
    await typeAndLeave(user, "99999999");
    expect(screen.getByRole("alert")).toHaveTextContent("Falta la fecha");
    rerender(<KapiDatePicker key="b" label="Fecha" onInputReject={onInputReject} />);
    await typeAndLeave(user, "99999999");
    expect(onInputReject).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
