import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useWheelZoom, type UseWheelZoomOptions } from "./useWheelZoom";

const Zoomable = (props: Partial<UseWheelZoomOptions> & { onChange: (v: number) => void }) => {
  const ref = useWheelZoom<HTMLDivElement>({ value: 100, min: 50, max: 300, step: 25, ...props });
  return <div data-testid="area" ref={ref} />;
};

/** `fireEvent` devuelve `false` si alguien llamó a `preventDefault` sobre un evento cancelable. */
const wheel = (el: Element, init: WheelEventInit) => !fireEvent.wheel(el, { cancelable: true, ...init });

describe("useWheelZoom", () => {
  it("con Ctrl cambia el valor y previene el zoom de la página", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(<Zoomable onChange={onChange} />);
    expect(wheel(getByTestId("area"), { deltaY: -100, ctrlKey: true })).toBe(true);
    expect(onChange).toHaveBeenCalledWith(125);
    expect(wheel(getByTestId("area"), { deltaY: 100, metaKey: true })).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(75);
  });

  it("sin Ctrl no hace nada y no previene el scroll", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(<Zoomable onChange={onChange} />);
    expect(wheel(getByTestId("area"), { deltaY: -100 })).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("con requireModifier=false actúa sin Ctrl", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(<Zoomable onChange={onChange} requireModifier={false} />);
    wheel(getByTestId("area"), { deltaY: -100 });
    expect(onChange).toHaveBeenCalledWith(125);
  });

  it("en el tope previene igual pero no llama a onChange", () => {
    const onChange = vi.fn();
    const { getByTestId } = render(<Zoomable onChange={onChange} value={300} />);
    expect(wheel(getByTestId("area"), { deltaY: -100, ctrlKey: true })).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("usa el value del último render sin reatar el listener", () => {
    const onChange = vi.fn();
    const { getByTestId, rerender } = render(<Zoomable onChange={onChange} value={100} />);
    rerender(<Zoomable onChange={onChange} value={200} />);
    wheel(getByTestId("area"), { deltaY: -100, ctrlKey: true });
    expect(onChange).toHaveBeenCalledWith(225);
  });

  it("respeta enabled", () => {
    const onChange = vi.fn();
    const { getByTestId, rerender } = render(<Zoomable onChange={onChange} enabled={false} />);
    expect(wheel(getByTestId("area"), { deltaY: -100, ctrlKey: true })).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    rerender(<Zoomable onChange={onChange} enabled />);
    wheel(getByTestId("area"), { deltaY: -100, ctrlKey: true });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("ata el listener como no pasivo y lo limpia al desmontar", () => {
    const add = vi.spyOn(HTMLElement.prototype, "addEventListener");
    const remove = vi.spyOn(HTMLElement.prototype, "removeEventListener");
    const { unmount } = render(<Zoomable onChange={() => undefined} />);
    // React también ata su `wheel` (pasivo) en el contenedor: se busca el del hook, el no pasivo.
    const call = add.mock.calls.find(
      ([type, , opts]) => type === "wheel" && (opts as AddEventListenerOptions).passive === false
    );
    expect(call).toBeDefined();
    unmount();
    expect(remove.mock.calls.some(([type, fn]) => type === "wheel" && fn === call?.[1])).toBe(true);
    add.mockRestore();
    remove.mockRestore();
  });
});
