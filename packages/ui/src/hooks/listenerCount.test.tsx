import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KapiSegmented } from "../components/inputs/KapiSegmented";
import { KapiTabs } from "../components/navigation/KapiTabs";

const items = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
];

/**
 * Cuenta los listeners que se agregan a `window` mientras corre `run`. En el jsdom de vitest el
 * `window` global y `document.defaultView` son objetos distintos: se espían los dos.
 */
const countWindowListeners = (run: () => void): Record<string, number> => {
  const counts: Record<string, number> = {};
  const targets = new Set<Window>([window, document.defaultView!]);
  const spies = [...targets].map((target) =>
    vi.spyOn(target, "addEventListener").mockImplementation((type: string) => {
      counts[type] = (counts[type] ?? 0) + 1;
    })
  );
  run();
  spies.forEach((spy) => spy.mockRestore());
  return counts;
};

describe("listeners de ventana en reposo (Tabs / Segmented)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("50 KapiTabs + 50 KapiSegmented comparten un solo juego de listeners de scroll y resize", () => {
    const counts = countWindowListeners(() => {
      render(
        <div className="kapi">
          {Array.from({ length: 50 }, (_, i) => (
            <KapiTabs key={`t${i}`} items={items} value="a" onChange={() => {}} aria-label={`Tabs ${i}`} />
          ))}
          {Array.from({ length: 50 }, (_, i) => (
            <KapiSegmented
              key={`s${i}`}
              items={items}
              value="a"
              onChange={() => {}}
              aria-label={`Segmentado ${i}`}
            />
          ))}
        </div>
      );
    });
    // Antes: 50 de scroll y 150 de resize (uno o dos por instancia).
    expect(counts.scroll ?? 0).toBeLessThanOrEqual(1);
    expect(counts.resize ?? 0).toBeLessThanOrEqual(1);
  });

  it("50 KapiSegmented solos no escuchan scroll: el indicador sólo depende del resize", () => {
    const counts = countWindowListeners(() => {
      render(
        <div className="kapi">
          {Array.from({ length: 50 }, (_, i) => (
            <KapiSegmented
              key={i}
              items={items}
              value="a"
              onChange={() => {}}
              aria-label={`Segmentado ${i}`}
            />
          ))}
        </div>
      );
    });
    expect(counts.scroll ?? 0).toBe(0);
    expect(counts.resize ?? 0).toBe(1);
  });
});
