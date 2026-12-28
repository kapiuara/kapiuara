import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiRangeSlider, type KapiRangeSliderProps } from "./KapiRangeSlider";

const from = () => screen.getByRole("slider", { name: "Desde" });
const to = () => screen.getByRole("slider", { name: "Hasta" });
const values = () => [from(), to()].map((el) => Number((el as HTMLInputElement).value));
const track = () => document.querySelector<HTMLElement>(".kapi-slider__range")!;
/** The track is 218px wide: 2px per unit, starting at 9px. */
const measure = () =>
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 218, 44));
const x = (value: number) => ({ clientX: 9 + value * 2, button: 0, pointerId: 1 });
const setup = (props: Partial<KapiRangeSliderProps> = {}) => {
  const onChange = vi.fn();
  const onChangeEnd = vi.fn();
  const view = renderKapi(
    <KapiRangeSlider
      label="Horas"
      step={10}
      defaultValue={[20, 60]}
      onChange={onChange}
      onChangeEnd={onChangeEnd}
      {...props}
    />
  );
  return { ...view, onChange, onChangeEnd };
};

describe("KapiRangeSlider", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is a named group with two sliders, and shows the range", async () => {
    const { container } = setup({ showValue: true, formatValue: (v) => `${v} h`, help: "Por semana" });
    const group = screen.getByRole("group", { name: "Horas" });
    expect(group).toHaveAccessibleDescription("Por semana");
    expect(screen.getByText("20 h a 60 h")).toBeInTheDocument();
    expect(from()).toHaveAttribute("aria-valuetext", "20 h");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("starts with the whole range", () => {
    renderKapi(<KapiRangeSlider aria-label="Horas" min={5} max={30} />);
    expect(values()).toEqual([5, 30]);
  });

  it("takes the name of its KapiField", () => {
    renderKapi(
      <KapiField label="Precio">
        <KapiRangeSlider />
      </KapiField>
    );
    expect(screen.getByRole("group", { name: "Precio" })).toBeInTheDocument();
  });

  it("the keyboard moves one thumb by `step`, up to the other", () => {
    const { onChange, onChangeEnd } = setup();
    fireEvent.change(from(), { target: { value: "30" } });
    expect(onChange).toHaveBeenLastCalledWith([30, 60]);
    expect(onChangeEnd).toHaveBeenLastCalledWith([30, 60]);
    fireEvent.change(from(), { target: { value: "90" } });
    expect(values()).toEqual([60, 60]);
  });

  it("touching the track brings the nearest thumb, and dragging goes on from there", () => {
    measure();
    const { onChange, onChangeEnd } = setup();
    fireEvent.pointerDown(track(), x(50));
    expect(values()).toEqual([20, 50]);
    expect(to()).toHaveFocus();
    fireEvent.pointerMove(track(), x(82));
    expect(onChange).toHaveBeenLastCalledWith([20, 80]);
    expect(onChangeEnd).not.toHaveBeenCalled();
    fireEvent.pointerUp(track(), x(82));
    expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([20, 80]);
    fireEvent.pointerMove(track(), x(10));
    expect(values()).toEqual([20, 80]);
  });

  it("a finger that was scrolling the page leaves the range as it was", () => {
    measure();
    const { onChangeEnd } = setup();
    fireEvent.pointerDown(track(), x(90));
    expect(values()).toEqual([20, 90]);
    fireEvent.pointerCancel(track(), x(90));
    expect(values()).toEqual([20, 60]);
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it("with both thumbs together, the first movement decides which one goes", () => {
    measure();
    setup({ defaultValue: [50, 50] });
    fireEvent.pointerDown(track(), x(50));
    fireEvent.pointerMove(track(), x(30));
    expect(values()).toEqual([30, 50]);
  });

  it("pressing both thumbs together focuses the one with room to move", () => {
    measure();
    setup({ defaultValue: [50, 50] });
    fireEvent.pointerDown(track(), x(50));
    fireEvent.pointerUp(track(), x(50));
    expect(to()).toHaveFocus();
    expect(values()).toEqual([50, 50]);
  });

  it("in RTL it counts from the right", () => {
    measure();
    renderKapi(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <KapiRangeSlider aria-label="Horas" step={10} defaultValue={[20, 60]} />
      </div>
    );
    fireEvent.pointerDown(track(), { ...x(0), clientX: 218 - 9 - 80 * 2 });
    expect(values()).toEqual([20, 80]);
  });

  it.each([{ disabled: true }, { readOnly: true }])("does not move with %o", (props) => {
    measure();
    const { onChange } = setup(props);
    fireEvent.pointerDown(track(), x(90));
    fireEvent.change(from(), { target: { value: "30" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(values()).toEqual([20, 60]);
  });

  it("does not move inside a disabled fieldset", () => {
    measure();
    renderKapi(
      <fieldset disabled>
        <KapiRangeSlider aria-label="Horas" defaultValue={[20, 60]} />
      </fieldset>
    );
    fireEvent.pointerDown(track(), x(90));
    expect(values()).toEqual([20, 60]);
  });

  it("stops if it gets disabled in the middle of a drag", () => {
    measure();
    const slider = (disabled: boolean) => (
      <KapiRangeSlider aria-label="Horas" defaultValue={[20, 60]} disabled={disabled} />
    );
    const { rerender } = renderKapi(slider(false));
    fireEvent.pointerDown(track(), x(80));
    rerender(slider(true));
    fireEvent.pointerMove(track(), x(95));
    expect(values()).toEqual([20, 80]);
  });

  it("a second finger does not take over the drag", () => {
    measure();
    const { onChangeEnd } = setup();
    fireEvent.pointerDown(track(), x(80));
    const second = { ...x(30), pointerId: 2 };
    fireEvent.pointerDown(track(), second);
    fireEvent.pointerMove(track(), second);
    fireEvent.pointerUp(track(), second);
    expect(values()).toEqual([20, 80]);
    expect(onChangeEnd).not.toHaveBeenCalled();
    fireEvent.pointerUp(track(), x(80));
    expect(onChangeEnd).toHaveBeenCalledExactlyOnceWith([20, 80]);
  });

  it("controlled, it only reports", () => {
    const { onChange } = setup({ value: [20, 60] });
    fireEvent.change(to(), { target: { value: "70" } });
    expect(onChange).toHaveBeenCalledWith([20, 70]);
    expect(values()).toEqual([20, 60]);
  });

  it("sends both ends in a native form, and goes back on reset", async () => {
    renderKapi(
      <form aria-label="F">
        <KapiRangeSlider aria-label="Horas" name="horas" defaultValue={[20, 60]} />
      </form>
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    fireEvent.change(to(), { target: { value: "70" } });
    expect([...new FormData(form)]).toEqual([
      ["horas.from", "20"],
      ["horas.to", "70"]
    ]);
    fireEvent.reset(form);
    await waitFor(() => expect(values()).toEqual([20, 60]));
  });

  it("the error marks both thumbs and is announced", () => {
    setup({ error: "Elige menos horas" });
    expect(from()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Elige menos horas");
  });
});
