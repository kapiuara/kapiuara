import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSlidingIndicator, type UseSlidingIndicatorResult } from "./useSlidingIndicator";

/**
 * El indicador DESLIZA cuando cambia el activo y SIGUE al activo cuando sólo se mueve.
 *
 * Pasó en un panel real: al abrir un grupo que está arriba del activo, el ítem activo baja con la
 * animación de alto del grupo y el indicador lo perseguía con su propia transición, así que durante
 * medio segundo quedaba hasta 72px más arriba (medido en Chromium), pintando el fondo de activo
 * sobre otro ítem. Un ítem que se mueve no es una selección nueva: el indicador va pegado a él.
 */
let probe: UseSlidingIndicatorResult<HTMLDivElement> | null = null;

const Probe = ({ active }: { active: "a" | "b" }) => {
  const result = useSlidingIndicator<HTMLDivElement>({
    active,
    findActive: (c) => c.querySelector<HTMLElement>("[data-on]")
  });
  probe = result;
  return (
    <div ref={result.containerRef}>
      <button type="button" data-id="a" {...(active === "a" ? { "data-on": "" } : {})}>
        A
      </button>
      <button type="button" data-id="b" {...(active === "b" ? { "data-on": "" } : {})}>
        B
      </button>
      <span ref={result.indicatorRef} data-testid="indicator" />
    </div>
  );
};

const tops: Record<string, number> = { a: 0, b: 40 };

const stubGeometry = () => {
  vi.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLButtonElement
  ) {
    const top = tops[this.dataset["id"] ?? "a"] ?? 0;
    return { x: 0, y: top, top, left: 0, right: 100, bottom: top + 36, width: 100, height: 36 } as DOMRect;
  });
  vi.spyOn(HTMLDivElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ x: 0, y: 0, top: 0, left: 0, right: 100, bottom: 400, width: 100, height: 400 }) as DOMRect
  );
};

const nextFrame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

afterEach(() => {
  vi.restoreAllMocks();
  tops["a"] = 0;
  tops["b"] = 40;
  probe = null;
});

describe("useSlidingIndicator: deslizar vs. seguir", () => {
  it("si el MISMO activo se movió, el indicador va a la posición nueva sin transición", async () => {
    stubGeometry();
    const { getByTestId } = render(<Probe active="a" />);
    const indicator = getByTestId("indicator");
    await nextFrame();
    expect(indicator.classList.contains("is-ready")).toBe(true);

    // Un grupo de arriba se abre: el activo baja 72px sin cambiar de elemento.
    tops["a"] = 72;
    act(() => probe?.remeasure());

    expect(indicator.style.transform).toBe("translate(0px, 72px)");
    // Sin `is-ready` no hay transición: el cambio se pinta pegado al ítem.
    expect(indicator.classList.contains("is-ready")).toBe(false);

    // Al cuadro siguiente vuelve a estar listo para deslizar ante una selección nueva.
    await nextFrame();
    expect(indicator.classList.contains("is-ready")).toBe(true);
  });

  it("si cambia el activo, desliza (conserva `is-ready`)", async () => {
    stubGeometry();
    const { getByTestId, rerender } = render(<Probe active="a" />);
    const indicator = getByTestId("indicator");
    await nextFrame();

    rerender(<Probe active="b" />);

    expect(indicator.style.transform).toBe("translate(0px, 40px)");
    expect(indicator.classList.contains("is-ready")).toBe(true);
  });

  it("re-medir sin que nada se mueva no apaga la transición", async () => {
    stubGeometry();
    const { getByTestId } = render(<Probe active="a" />);
    const indicator = getByTestId("indicator");
    await nextFrame();

    act(() => probe?.remeasure());

    expect(indicator.classList.contains("is-ready")).toBe(true);
  });
});
