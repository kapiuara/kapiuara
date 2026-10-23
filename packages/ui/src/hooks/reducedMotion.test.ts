import { afterEach, describe, expect, it } from "vitest";
import { REDUCED_MOTION_QUERY, prefersReducedMotion } from "./reducedMotion";

/** matchMedia falso: solo responde `matches` para la query de movimiento reducido. */
const fakeMatchMedia = (reduced: boolean) => (query: string) => ({
  matches: query === REDUCED_MOTION_QUERY && reduced
});

const mountRoot = (motion?: "reduced") => {
  const root = document.createElement("div");
  root.className = "kapiuara-suave";
  if (motion) root.setAttribute("data-motion", motion);
  const child = document.createElement("span");
  root.appendChild(child);
  document.body.appendChild(root);
  return { root, child };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("prefersReducedMotion", () => {
  it("respeta el prefers-reduced-motion del SO", () => {
    const { child } = mountRoot();
    expect(prefersReducedMotion(child, fakeMatchMedia(true))).toBe(true);
    expect(prefersReducedMotion(child, fakeMatchMedia(false))).toBe(false);
  });

  it('respeta data-motion="reduced" del .kapiuara-suave ancestro aunque el SO no lo pida', () => {
    const { child } = mountRoot("reduced");
    expect(prefersReducedMotion(child, fakeMatchMedia(false))).toBe(true);
  });

  it("sin elemento mira el primer .kapiuara-suave del documento", () => {
    mountRoot("reduced");
    expect(prefersReducedMotion(null, fakeMatchMedia(false))).toBe(true);
  });

  it("sin .kapiuara-suave ni preferencia del SO → false", () => {
    expect(prefersReducedMotion(document.createElement("div"), fakeMatchMedia(false))).toBe(false);
  });

  it("sin matchMedia disponible solo decide el toggle in-app", () => {
    const { child } = mountRoot();
    expect(prefersReducedMotion(child, null)).toBe(false);
  });
});
