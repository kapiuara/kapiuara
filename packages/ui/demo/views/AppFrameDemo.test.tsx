import { describe, expect, it } from "vitest";
import { renderKapi } from "../../src/test/renderKapi";
import { AppFrameDemo } from "./AppFrameDemo";

// El demo vive dentro del `<main>` de la cáscara: un KapiAppFrame de ejemplo con el `contentAs` por
// defecto ("main") anidaba un segundo main y el gate a11y de Chromium lo marcó
// (landmark-main-is-top-level, landmark-no-duplicate-main). Cada marco de ejemplo usa `section`.
describe("AppFrameDemo", () => {
  it("ningún marco de ejemplo dibuja un <main>", () => {
    const { container } = renderKapi(<AppFrameDemo />);
    expect(container.querySelectorAll(".kapi-frame").length).toBeGreaterThan(1);
    expect(container.querySelectorAll('main, [role="main"]')).toHaveLength(0);
  });

  it("el pie del marco va dentro del contenido, así no es un contentinfo suelto", () => {
    const { container } = renderKapi(<AppFrameDemo />);
    const pie = container.querySelector(".kapi-frame__footer");
    expect(pie?.closest('section[aria-label="Contenido con pie"]')).not.toBeNull();
  });
});
