import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/* Three buttons are wider than a phone: they wrap instead of leaving through the start edge. */
for (const size of ["full", "sm"]) {
  test(`the footer of a ${size} modal keeps its buttons inside on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    await openRoute(page, { group: "overlays", section: "toasts-alertas" }, "light");
    const found = await page.evaluate((modal) => {
      const box = document.createElement("div");
      box.className = `kapi-modal kapi-modal--${modal}`;
      box.style.animation = "none";
      box.innerHTML =
        '<div class="kapi-modal__foot">' +
        ["Cancelar", "Previsualizar", "Importar 0 fechas"]
          .map((name) => `<button class="kapi-btn">${name}</button>`)
          .join("") +
        "</div>";
      document.querySelector('.kapi[data-slot="shell"]')!.append(box);
      const foot = box.firstElementChild!;
      const { left, right } = foot.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(foot).paddingInlineStart);
      const buttons = Array.from(foot.children, (el) => el.getBoundingClientRect());
      const out = {
        start: Math.min(...buttons.map((b) => b.left)) - (left + pad),
        end: right - pad - Math.max(...buttons.map((b) => b.right))
      };
      box.remove();
      return out;
    }, size);
    expect(found.start).toBeGreaterThanOrEqual(-0.5);
    expect(Math.abs(found.end)).toBeLessThanOrEqual(0.5);
  });
}
