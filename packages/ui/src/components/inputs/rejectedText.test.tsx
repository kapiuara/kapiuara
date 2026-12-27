import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KapiModal } from "../overlays/KapiModal";
import { KapiWizard } from "../navigation/KapiWizard";
import { KapiField } from "./KapiField";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

type Events = {
  onChange?: () => void;
  onInvalidChange?: (invalid: boolean, why?: "unmounted") => void;
  name?: string;
};

const CASES = [
  {
    kind: "time",
    draw: (p: Events) => (
      <KapiDatePicker mode="time" aria-label="F" defaultValue={new Date(2026, 0, 1, 8, 0)} {...p} />
    ),
    was: "08:00",
    bad: "25",
    good: "09:30"
  },
  {
    kind: "datetime",
    draw: (p: Events) => (
      <KapiDatePicker mode="datetime" aria-label="F" defaultValue={new Date(2026, 9, 14, 8, 0)} {...p} />
    ),
    was: "14/10/2026 08:00",
    bad: "14/10/2026 25",
    good: "14/10/2026 09:30"
  },
  {
    kind: "range",
    draw: (p: Events) => (
      <KapiDateRangePicker
        aria-label="F"
        defaultValue={{ from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) }}
        {...p}
      />
    ),
    was: "01/10/2026 – 05/10/2026",
    bad: "45/13",
    good: "02/10/2026 – 06/10/2026"
  }
];

const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "F" });
const write = (value: string) => {
  field().focus();
  fireEvent.change(field(), { target: { value } });
};

describe.each(CASES)("a rejected text over a previous value ($kind)", ({ draw, was, bad, good }) => {
  it("stays in view, marked, without changing the value, and tells the app", () => {
    const onChange = vi.fn();
    const onInvalidChange = vi.fn();
    const { unmount } = render(draw({ onChange, onInvalidChange }));
    expect(field()).toHaveValue(was);
    write(bad);
    fireEvent.blur(field());
    expect(field()).toHaveValue(bad);
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(onChange).not.toHaveBeenCalled();
    expect(onInvalidChange.mock.calls).toEqual([[true]]);
    write(good);
    fireEvent.blur(field());
    expect(field()).not.toHaveAttribute("aria-invalid", "true");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onInvalidChange.mock.calls).toEqual([[true], [false]]);
    write(bad);
    fireEvent.blur(field());
    unmount();
    expect(onInvalidChange.mock.lastCall).toEqual([false, "unmounted"]);
  });

  it("says why under a field without its own label, without mounting it again", () => {
    render(draw({}));
    const before = field();
    write(bad);
    fireEvent.blur(field());
    expect(field()).toBe(before);
    expect(screen.getByRole("alert")).toHaveTextContent("no es un valor válido");
    expect(field()).toHaveAccessibleDescription(/no es un valor válido/);
    write(good);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Escape brings the value back", async () => {
    const onInvalidChange = vi.fn();
    render(draw({ onInvalidChange }));
    write(bad);
    fireEvent.blur(field());
    await userEvent.click(field());
    await userEvent.keyboard("{Escape}");
    expect(field()).toHaveValue(was);
    expect(field()).not.toHaveAttribute("aria-invalid", "true");
    expect(field().validity.valid).toBe(true);
    expect(onInvalidChange.mock.lastCall).toEqual([false]);
  });

  it("writing the same value again accepts it without telling `onChange`", () => {
    const onChange = vi.fn();
    render(draw({ onChange }));
    write(bad);
    fireEvent.blur(field());
    write(was);
    fireEvent.blur(field());
    expect(field()).not.toHaveAttribute("aria-invalid", "true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a native form is not sent, by click or by Enter", async () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        {draw({ name: "f" })}
        <button type="submit">Guardar</button>
      </form>
    );
    write(bad);
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(field().validity.customError).toBe(true);
    expect(field().validationMessage).not.toBe("");
    await userEvent.type(field(), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    write(good);
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

it("Enter sends what was just written, not the previous value", async () => {
  const sent: unknown[] = [];
  render(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sent.push(new FormData(e.currentTarget).get("f"));
      }}
    >
      {CASES[0]!.draw({ name: "f" })}
      <button type="submit">Guardar</button>
    </form>
  );
  await userEvent.clear(field());
  await userEvent.type(field(), "930{Enter}");
  expect(sent).toEqual(["09:30"]);
});

it("Escape drops the text without closing the modal", async () => {
  const onClose = vi.fn();
  render(
    <KapiModal open onClose={onClose} title="Horario">
      {CASES[0]!.draw({})}
    </KapiModal>
  );
  write("25");
  fireEvent.blur(field());
  field().focus();
  await userEvent.keyboard("{Escape}");
  expect(field()).toHaveValue("08:00");
  expect(onClose).not.toHaveBeenCalled();
});

it("a stored value outside `min` is not an error of whoever tabs through it", async () => {
  const onInputReject = vi.fn();
  const props = { "aria-label": "F", min: new Date(2026, 9, 10), onInputReject };
  const { rerender } = render(<KapiDatePicker {...props} defaultValue={new Date(2026, 8, 1)} />);
  await userEvent.click(field());
  await userEvent.tab();
  expect(field()).not.toHaveAttribute("aria-invalid", "true");
  rerender(<KapiDateRangePicker {...props} defaultValue={{ from: new Date(2026, 8, 1), to: null }} />);
  await userEvent.click(field());
  await userEvent.tab();
  expect(field()).not.toHaveAttribute("aria-invalid", "true");
  expect(onInputReject).not.toHaveBeenCalled();
});

it.each([true, false])("KapiWizard does not move on over a rejected text (asForm: %s)", async (asForm) => {
  const validate = vi.fn(() => true);
  render(
    <KapiWizard
      asForm={asForm}
      steps={[
        { title: "Uno", content: CASES[0]!.draw({}), validate },
        { title: "Dos", content: "Segundo paso" }
      ]}
    />
  );
  write("25");
  await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(validate).not.toHaveBeenCalled();
  expect(field()).toHaveFocus();
  write("0930");
  await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
  expect(screen.getByText("Segundo paso")).toBeInTheDocument();
});

it("the reason is written once: not over the app's error, nor with `onInputReject`", () => {
  const reject = () => {
    write("25");
    fireEvent.blur(field());
  };
  const picker = (p: { onInputReject?: () => void }) => <KapiDatePicker mode="time" aria-label="F" {...p} />;
  const { unmount } = render(<KapiField error="Falta la hora">{picker({})}</KapiField>);
  reject();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  unmount();
  const second = render(picker({ onInputReject: () => {} }));
  reject();
  expect(screen.queryByRole("alert")).toBeNull();
  second.unmount();
  render(<KapiDatePicker mode="time" label="F" />);
  reject();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
});

it.each(CASES)("leaving with Tab closes the calendar only if the text is rejected ($kind)", async (c) => {
  const { container } = render(c.draw({}));
  const calendar = () => document.querySelector(".kapi-dp__pop");
  const toggle = container.querySelector(".kapi-dp__toggle");
  await userEvent.click(field());
  write(c.good);
  await userEvent.tab();
  expect(toggle).toHaveFocus();
  expect(calendar()).not.toBeNull();
  write(c.bad);
  await userEvent.tab();
  expect(toggle).toHaveFocus();
  expect(field()).toHaveValue(c.bad);
  expect(calendar()).toBeNull();
  // Se puede volver a abrir desde ahí mismo.
  await userEvent.keyboard("{Enter}");
  expect(calendar()).not.toBeNull();
});

it("Tab reports a rejected text once", async () => {
  const onInputReject = vi.fn();
  render(<KapiDatePicker aria-label="F" onInputReject={onInputReject} />);
  await userEvent.click(field());
  await userEvent.keyboard("4513");
  await userEvent.tab();
  expect(onInputReject).toHaveBeenCalledTimes(1);
});
