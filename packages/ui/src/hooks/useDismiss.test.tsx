import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { modalStack } from "../components/overlays/modalStack";
import { useDismiss, type KapiDismissReason } from "./useDismiss";

type ProbeProps = {
  active: boolean;
  onDismiss: (reason: KapiDismissReason, event: Event) => void;
  escape?: boolean;
  outside?: boolean;
  testId?: string;
  container?: Element;
};

const Probe = ({ active, onDismiss, escape, outside, testId = "a", container }: ProbeProps) => {
  const zone = useRef<HTMLDivElement>(null);
  const portaled = useRef<HTMLDivElement>(null);
  useDismiss(active, {
    zones: [zone, portaled],
    onDismiss,
    ...(escape === undefined ? {} : { escape }),
    ...(outside === undefined ? {} : { outside })
  });
  const body = (
    <>
      <div ref={zone} data-testid={testId}>
        <span data-testid={`${testId}-child`}>{testId}</span>
      </div>
      {createPortal(<div ref={portaled} data-testid={`${testId}-portal`} />, document.body)}
    </>
  );
  return container ? createPortal(body, container) : body;
};

const escape = (target: Element | Document = document.body) => {
  const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe("useDismiss", () => {
  afterEach(() => vi.restoreAllMocks());

  it("avisa con un pointerdown fuera de todas las zonas, también con touch", () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(
      <>
        <Probe active onDismiss={onDismiss} />
        <div data-testid="out" />
      </>
    );
    fireEvent.pointerDown(getByTestId("out"));
    fireEvent.pointerDown(getByTestId("out"), { pointerType: "touch" });
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(onDismiss.mock.calls[0]?.[0]).toBe("outside");
  });

  it("no avisa dentro de una zona, de un hijo ni de una zona portaleada", () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(<Probe active onDismiss={onDismiss} />);
    fireEvent.pointerDown(getByTestId("a-child"));
    fireEvent.pointerDown(getByTestId("a-portal"));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("escucha en captura: un stopPropagation afuera no evita el cierre; un mousedown suelto no cierra", () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(
      <>
        <Probe active onDismiss={onDismiss} />
        <div data-testid="out" onPointerDown={(e) => e.stopPropagation()} />
      </>
    );
    fireEvent.mouseDown(getByTestId("out"));
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.pointerDown(getByTestId("out"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("outside: false ignora los clics afuera; escape: false ignora Escape", () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(
      <>
        <Probe active onDismiss={onDismiss} outside={false} escape={false} />
        <div data-testid="out" />
      </>
    );
    fireEvent.pointerDown(getByTestId("out"));
    expect(escape().defaultPrevented).toBe(false);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("Escape cierra solo la capa de arriba y consume la tecla", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <>
        <Probe active onDismiss={first} testId="a" />
        <Probe active={false} onDismiss={second} testId="b" />
      </>
    );
    rerender(
      <>
        <Probe active onDismiss={first} testId="a" />
        <Probe active onDismiss={second} testId="b" />
      </>
    );
    expect(escape().defaultPrevented).toBe(true);
    expect(second).toHaveBeenCalledWith("escape", expect.any(KeyboardEvent));
    expect(first).not.toHaveBeenCalled();
    rerender(
      <>
        <Probe active onDismiss={first} testId="a" />
        <Probe active={false} onDismiss={second} testId="b" />
      </>
    );
    escape();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("una capa arriba sin escape deja pasar Escape a la de abajo", () => {
    const first = vi.fn();
    const second = vi.fn();
    render(
      <>
        <Probe active onDismiss={first} testId="a" />
        <Probe active onDismiss={second} testId="b" escape={false} />
      </>
    );
    escape();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it("un Escape ya consumido (preventDefault) no cierra ninguna capa", () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(<Probe active onDismiss={onDismiss} />);
    getByTestId("a").addEventListener("keydown", (e) => e.preventDefault());
    escape(getByTestId("a-child"));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("con un modal nativo arriba, Escape es del modal salvo para las capas dentro de él", () => {
    const dialog = document.createElement("dialog");
    document.body.append(dialog);
    const under = vi.fn();
    const { rerender } = render(<Probe active onDismiss={under} testId="a" />);
    const release = modalStack.push(dialog);
    try {
      expect(escape(dialog).defaultPrevented).toBe(false);
      expect(under).not.toHaveBeenCalled();
      const inside = vi.fn();
      rerender(
        <>
          <Probe active onDismiss={under} testId="a" />
          <Probe active onDismiss={inside} testId="b" container={dialog} />
        </>
      );
      expect(escape(dialog).defaultPrevented).toBe(true);
      expect(inside).toHaveBeenCalledTimes(1);
      expect(under).not.toHaveBeenCalled();
    } finally {
      release();
      dialog.remove();
    }
  });

  it("inactivo no engancha listeners; usa el último callback sin reengancharse", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const first = vi.fn();
    const second = vi.fn();
    const { getByTestId, rerender, unmount } = render(
      <>
        <Probe active={false} onDismiss={first} />
        <div data-testid="out" />
      </>
    );
    const dismissListeners = () =>
      add.mock.calls.filter(([type]) => type === "pointerdown" || type === "keydown");
    expect(dismissListeners()).toHaveLength(0);
    fireEvent.pointerDown(getByTestId("out"));
    expect(first).not.toHaveBeenCalled();

    rerender(
      <>
        <Probe active onDismiss={first} />
        <div data-testid="out" />
      </>
    );
    const attached = dismissListeners().length;
    expect(attached).toBe(2);
    rerender(
      <>
        <Probe active onDismiss={second} />
        <div data-testid="out" />
      </>
    );
    expect(dismissListeners()).toHaveLength(attached);
    fireEvent.pointerDown(getByTestId("out"));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);

    unmount();
    const detached = remove.mock.calls.filter(([type]) => type === "pointerdown" || type === "keydown");
    expect(detached).toHaveLength(2);
  });
});
