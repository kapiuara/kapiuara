import { act, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { KapiPopoverAnchor } from "../components/overlays/popoverLogic";
import { usePlacement, type UsePlacementResult } from "./usePlacement";

const rect = (top: number, left: number, width = 100, height = 30) =>
  ({ top, left, bottom: top + height, right: left + width, width, height, x: left, y: top }) as DOMRect;

let latest: UsePlacementResult;
let renders = 0;

function Harness({
  open,
  anchorRect,
  size,
  point,
  estimate
}: {
  open: boolean;
  anchorRect?: DOMRect;
  size?: { width: number; height: number };
  point?: () => KapiPopoverAnchor;
  estimate?: { width: number; height: number };
}) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  latest = usePlacement({ open, anchor: point ?? anchorRef, floatingRef, estimate });
  renders++;
  return (
    <>
      <button
        ref={(el) => {
          anchorRef.current = el;
          if (el && anchorRect) el.getBoundingClientRect = () => anchorRect;
        }}
      >
        ancla
      </button>
      {open && (
        <div
          ref={(el) => {
            floatingRef.current = el;
            if (el && size) {
              Object.defineProperty(el, "offsetWidth", { configurable: true, value: size.width });
              Object.defineProperty(el, "offsetHeight", { configurable: true, value: size.height });
            }
          }}
          style={latest.style}
        />
      )}
    </>
  );
}

afterEach(() => {
  renders = 0;
});

describe("usePlacement", () => {
  it("cerrado: sin ubicación y oculto", () => {
    render(<Harness open={false} anchorRect={rect(100, 200)} />);
    expect(latest.placement).toBeNull();
    expect(latest.style.visibility).toBe("hidden");
  });

  it("abierto: mide sincrónicamente ancla y flotante (flip incluido)", () => {
    const h = window.innerHeight;
    render(<Harness open anchorRect={rect(h - 40, 200)} size={{ width: 160, height: 120 }} />);
    expect(latest.placement).toMatchObject({ side: "top", top: h - 40 - 6 - 120, left: 200 });
    expect(latest.style).toMatchObject({ top: h - 166, left: 200, visibility: undefined });
  });

  it("dentro de dir=rtl alinea el inicio al borde derecho del ancla; en LTR al izquierdo", () => {
    const { unmount } = render(
      <Harness open anchorRect={rect(100, 200)} size={{ width: 160, height: 120 }} />
    );
    expect(latest.placement).toMatchObject({ left: 200, align: "start" });
    unmount();
    render(
      <div dir="rtl">
        <Harness open anchorRect={rect(100, 200)} size={{ width: 160, height: 120 }} />
      </div>
    );
    // Ancla de 200 a 300: el popover de 160 termina en 300 (su inicio en RTL).
    expect(latest.placement).toMatchObject({ left: 140, align: "start" });
  });

  it("sin medida usa estimate; ancla punto por función", () => {
    render(<Harness open point={() => ({ x: 50, y: 60 })} estimate={{ width: 10, height: 10 }} />);
    expect(latest.placement).toMatchObject({ top: 66, left: 50 });
  });

  it("guarda de igualdad: update sin cambios conserva la ubicación", () => {
    render(<Harness open anchorRect={rect(100, 200)} size={{ width: 160, height: 120 }} />);
    const before = latest.placement;
    const count = renders;
    act(() => latest.update());
    act(() => latest.update());
    expect(latest.placement).toBe(before);
    // React puede renderizar una vez para descubrir que no hay cambio, pero no entra en loop.
    expect(renders - count).toBeLessThanOrEqual(1);
  });

  it("se reubica con scroll (un frame) y deja de escuchar al cerrar", async () => {
    let anchorRect = rect(100, 200);
    const { rerender } = render(<Harness open point={() => anchorRect} size={{ width: 160, height: 120 }} />);
    anchorRect = rect(300, 200);
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(latest.placement?.top).toBe(336);
    rerender(<Harness open={false} point={() => anchorRect} />);
    expect(latest.placement).toBeNull();
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(latest.placement).toBeNull();
  });
});
