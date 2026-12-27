import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { maskInput, parseText, type KapiDatePickerMode } from "./datePickerLogic";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

/** What the field shows after each key. */
const typed = (keys: string, mode: KapiDatePickerMode = "time") =>
  Array.from(keys).reduce((text, key) => maskInput(text + key, mode), "");

describe("typing a time", () => {
  it.each([
    ["9:00", "09:00"],
    ["9:30", "09:30"],
    ["930", "09:30"],
    ["9.30", "09:30"],
    ["0900", "09:00"],
    ["09:00", "09:00"],
    ["1830", "18:30"],
    ["18:30", "18:30"],
    ["0:15", "00:15"]
  ])("%s, key by key, is %s", (keys, shown) => expect(typed(keys)).toBe(shown));

  it("the same after a date", () => {
    expect(typed("14102026930", "datetime")).toBe("14/10/2026 09:30");
    expect(typed("14/10/2026 9:30", "datetime")).toBe("14/10/2026 09:30");
  });

  it("pasted without the zero, it is a valid time", () => {
    expect(maskInput("930", "time")).toBe("09:30");
    const pasted = parseText(maskInput("9:30", "time"), "time")!;
    expect([pasted.getHours(), pasted.getMinutes()]).toEqual([9, 30]);
  });

  it("deleting inside a written time does not move the digits across the colon", () => {
    expect(maskInput("9:30", "time")).toBe("9:30");
    expect(maskInput(":30", "time")).toBe(":30");
    expect(maskInput("1:30", "time")).toBe("1:30");
    expect(maskInput("18:30", "time")).toBe("18:30");
    expect(maskInput("09", "time")).toBe("09");
  });

  it("letters alone leave nothing", () => expect(maskInput("abc", "time")).toBe(""));
});

const Controlled = ({ onChange }: { onChange: (d: Date | null) => void }) => {
  const [value, setValue] = useState<Date | null>(null);
  return (
    <KapiDatePicker
      mode="time"
      aria-label="Hora"
      value={value}
      onChange={(d) => {
        setValue(d);
        onChange(d);
      }}
    />
  );
};

describe("KapiDatePicker: what is typed is not lost", () => {
  it.each(["9:00", "900"])("%s arrives as 09:00", async (keys) => {
    const onChange = vi.fn<(d: Date | null) => void>();
    render(<Controlled onChange={onChange} />);
    const field = screen.getByRole("textbox", { name: "Hora" });
    await userEvent.type(field, keys);
    await userEvent.tab();
    expect(field).toHaveValue("09:00");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall![0]!.getHours()).toBe(9);
  });

  it("a text that is not a time stays in view, marked, until it is fixed", async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const field = screen.getByRole("textbox", { name: "Hora" });
    await userEvent.type(field, "2575");
    await userEvent.tab();
    expect(field).toHaveValue("25:75");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "0915" } });
    expect(field).not.toHaveAttribute("aria-invalid", "true");
    fireEvent.blur(field);
    expect(field).toHaveValue("09:15");
  });

  it("with a previous value it goes back to it, as before", () => {
    render(<KapiDatePicker mode="time" aria-label="Hora" defaultValue={new Date(2026, 0, 1, 8, 0)} />);
    const field = screen.getByRole("textbox", { name: "Hora" });
    fireEvent.change(field, { target: { value: "2575" } });
    fireEvent.blur(field);
    expect(field).toHaveValue("08:00");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });

  it("`onInputReject` is told once for the same text, and a form reset empties it", async () => {
    const onInputReject = vi.fn();
    render(
      <form data-testid="form">
        <KapiDatePicker mode="time" name="t" aria-label="Hora" onInputReject={onInputReject} />
      </form>
    );
    const field = screen.getByRole("textbox", { name: "Hora" });
    fireEvent.change(field, { target: { value: "2575" } });
    fireEvent.blur(field);
    fireEvent.blur(field);
    expect(onInputReject).toHaveBeenCalledTimes(1);
    await act(async () => void fireEvent.reset(screen.getByTestId("form")));
    expect(field).toHaveValue("");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    ["KapiDatePicker", "25/10/2026"],
    ["KapiDateRangePicker", "12/10/2026 – 25/10/2026"]
  ])("%s takes a kept text once `max` allows it", (name, text) => {
    const onChange = vi.fn();
    const at = (day: number) => {
      const props = { "aria-label": "Fecha", max: new Date(2026, 9, day), onChange };
      return name === "KapiDatePicker" ? <KapiDatePicker {...props} /> : <KapiDateRangePicker {...props} />;
    };
    const { rerender } = render(at(20));
    const field = screen.getByRole("textbox", { name: "Fecha" });
    fireEvent.change(field, { target: { value: text } });
    fireEvent.blur(field);
    expect(field).toHaveAttribute("aria-invalid", "true");
    rerender(at(30));
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });

  it("KapiDateRangePicker keeps it too", () => {
    render(<KapiDateRangePicker aria-label="Período" />);
    const field = screen.getByRole("textbox", { name: "Período" });
    fireEvent.change(field, { target: { value: "45/13" } });
    fireEvent.blur(field);
    expect(field).toHaveValue("45/13");
    expect(field).toHaveAttribute("aria-invalid", "true");
  });
});
