import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useOutsidePress } from "./useOutsidePress";

const Probe = ({ active, onOutside }: { active: boolean; onOutside: (event: MouseEvent) => void }) => {
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);
  useOutsidePress(active, [a, b], onOutside);
  return (
    <>
      <div ref={a} data-testid="a">
        <span data-testid="inside-a">a</span>
      </div>
      <div ref={b} data-testid="b" />
      <div data-testid="out" />
    </>
  );
};

describe("useOutsidePress", () => {
  it("avisa con un mousedown fuera de todas las zonas", () => {
    const onOutside = vi.fn();
    const { getByTestId } = render(<Probe active onOutside={onOutside} />);
    fireEvent.mouseDown(getByTestId("out"));
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("no avisa dentro de cualquiera de las zonas (también en un hijo)", () => {
    const onOutside = vi.fn();
    const { getByTestId } = render(<Probe active onOutside={onOutside} />);
    fireEvent.mouseDown(getByTestId("inside-a"));
    fireEvent.mouseDown(getByTestId("b"));
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("inactivo no escucha, y usa siempre el último callback", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { getByTestId, rerender } = render(<Probe active={false} onOutside={first} />);
    fireEvent.mouseDown(getByTestId("out"));
    expect(first).not.toHaveBeenCalled();
    rerender(<Probe active onOutside={first} />);
    rerender(<Probe active onOutside={second} />);
    fireEvent.mouseDown(getByTestId("out"));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
