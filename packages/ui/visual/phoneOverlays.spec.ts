import { expect, test, type Locator, type Page } from "@playwright/test";
import { openRoute } from "./openRoute";

/**
 * On a phone, what floats stays inside what is actually visible: above the on-screen keyboard, inside the
 * window. Chromium headless has no keyboard, so `visualViewport` is replaced by one the test can shrink.
 */
const WIDTHS = [360, 390, 430];
const HEIGHT = 780;

const fakeKeyboard = (page: Page) =>
  page.addInitScript(() => {
    const visual = Object.assign(new EventTarget(), { offsetTop: 0, scale: 1, open: 0 });
    Object.defineProperty(visual, "height", { get: () => innerHeight - visual.open });
    Object.defineProperty(visual, "width", { get: () => innerWidth });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: visual });
  });

/** Opens the keyboard: `height` px at the bottom, with the page scrolled `offsetTop` px (what iOS does). */
const openKeyboard = async (page: Page, height = 340, offsetTop = 0) => {
  await page.evaluate(
    ([open, top]) => {
      Object.assign(window.visualViewport as object, { open, offsetTop: top });
      window.visualViewport?.dispatchEvent(new Event("resize"));
    },
    [height, offsetTop] as const
  );
  await page.waitForTimeout(150);
};

const expectVisible = async (el: Locator, { top = 0, bottom }: { top?: number; bottom: number }) => {
  const box = await el.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.height).toBeGreaterThan(40);
  expect(box!.y).toBeGreaterThanOrEqual(top - 0.5);
  expect(box!.y + box!.height).toBeLessThanOrEqual(bottom + 0.5);
  expect(box!.x).toBeGreaterThanOrEqual(-0.5);
  expect(box!.x + box!.width).toBeLessThanOrEqual((await el.page().viewportSize())!.width + 0.5);
};

test.describe("con el teclado abierto", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: HEIGHT });
    await fakeKeyboard(page);
  });

  // Everything that opens next to a field: lists, calendars, menus with a search box.
  const FLOATING =
    ".kapisel__menu, .kapi-popover, .kapi-dp__pop, .kapi-ac__menu, .kapi-ctxmenu, .kapi-menubtn__menu, .kapi-tabletools__menu";
  const ROUTES = [
    { group: "inputs", section: "campos" },
    { group: "inputs", section: "autocompletado" },
    { group: "inputs", section: "busqueda-facetada" },
    { group: "inputs", section: "texto-variables" },
    { group: "data", section: "tabla-filtros" },
    { group: "data", section: "tabla-tools" },
    { group: "overlays", section: "popovers" }
  ];
  for (const route of ROUTES)
    for (const offsetTop of [0, 90])
      test(`lo que se abre desde un campo queda en lo visible: ${route.section} (offsetTop ${offsetTop})`, async ({
        page
      }) => {
        test.setTimeout(90_000);
        await openRoute(page, route, "light");
        // The filters of a table are folded on a phone.
        if (route.section === "tabla-filtros")
          await page.locator("main .kapi-filterbar__toggle:visible").first().click();
        const fields = page
          .locator("main")
          .locator('[role="combobox"]:visible, [aria-haspopup]:visible, .kapi-dp input:visible');
        const total = Math.min(await fields.count(), 16);
        let opened = 0;
        for (let i = 0; i < total; i++) {
          const field = fields.nth(i);
          if (!(await field.isVisible()) || (await field.isDisabled())) continue;
          // The field lands at a different height of the visible area each time.
          await field.evaluate(
            (el, y) => {
              el.scrollIntoView({ block: "center" });
              const main = document.querySelector("main")!;
              main.scrollTop += el.getBoundingClientRect().top - y;
            },
            180 + (i % 8) * 25
          );
          const box = await field.boundingBox();
          if (!box || box.y < 100 || box.y > 420) continue;
          await field.click();
          await openKeyboard(page, 340, offsetTop);
          for (const floating of await page.locator(FLOATING).all()) {
            if (!(await floating.isVisible())) continue;
            opened++;
            await expectVisible(floating, { top: offsetTop, bottom: HEIGHT - 340 + offsetTop });
          }
          await openKeyboard(page, 0);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(80);
          if ((await page.locator("dialog[open]").count()) > 0) await page.keyboard.press("Escape");
        }
        expect(opened).toBeGreaterThan(0);
      });

  // `.kapi-modal` is also the class of each half of the split modal.
  const SURFACES = ".kapi-modal, .kapi-offc__panel, .kapi-cmdk";
  for (const section of ["dialogos", "split-modal", "grow", "command-palette", "offcanvas-resize"])
    test(`los diálogos y paneles terminan donde empieza el teclado: ${section}`, async ({ page }) => {
      await openRoute(page, { group: "overlays", section }, "light");
      const buttons = page.locator("main .kapi-btn:visible:not([disabled])");
      const total = Math.min(await buttons.count(), 8);
      let opened = 0;
      for (let i = 0; i < total; i++) {
        await buttons.nth(i).click();
        await page.waitForTimeout(100);
        const surfaces = page
          .locator("dialog[open]")
          .locator(SURFACES)
          .or(page.locator("dialog.kapi-cmdk[open]"));
        await openKeyboard(page, 340, 40);
        for (const surface of await surfaces.all()) {
          if (!(await surface.isVisible())) continue;
          opened++;
          await expectVisible(surface, { top: 40, bottom: HEIGHT - 300 });
        }
        await openKeyboard(page, 0);
        await page.keyboard.press("Escape");
        await expect(page.locator("dialog[open]")).toHaveCount(0);
      }
      expect(opened).toBeGreaterThan(0);
    });
});

for (const width of WIDTHS) {
  test.describe(`a ${width}px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT });
    });

    for (const section of ["graficos", "graficos-lineas", "graficos-dispersion", "graficos-mapa"])
      test(`el cartel de cada dato entra en la pantalla: ${section}`, async ({ page }) => {
        await openRoute(page, { group: "data", section }, "light");
        const cut = await page.evaluate(async () => {
          const bad: string[] = [];
          const hosts = [...document.querySelectorAll<HTMLElement>("main .kapi-tip")].slice(0, 80);
          for (const host of hosts) {
            host.scrollIntoView({ block: "center" });
            const target = host.querySelector<HTMLElement>("[tabindex], button, a") ?? host;
            // What React listens to for `onMouseEnter`: `mouseover`.
            target.dispatchEvent(
              new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body })
            );
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const bubble = host.querySelector<HTMLElement>(".kapi-tip__bubble");
            const box = bubble?.getBoundingClientRect();
            if (box && box.width > 0 && (box.left < 0 || box.right > innerWidth))
              bad.push(`${bubble?.textContent}: ${Math.round(box.left)} a ${Math.round(box.right)}`);
            if (!box || box.width === 0) bad.push("no abrió");
            target.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }));
          }
          return { bad, seen: hosts.length };
        });
        expect(cut.seen).toBeGreaterThan(0);
        expect(cut.bad).toEqual([]);
      });

    test("la barra inferior reparte los ítems en todo el ancho", async ({ page }) => {
      await openRoute(page, { group: "estructura", section: "shell" }, "light");
      const rail = page.locator(".kapi-rail:visible").last();
      // A footer that only informs, like the version of the system.
      await rail.evaluate((el) => {
        const footer = document.createElement("div");
        footer.className = "kapi-rail__footer";
        footer.innerHTML = "<span>2.0-dev · 75a41f90</span>";
        el.append(footer);
      });
      await page.waitForTimeout(100);
      const bar = await rail.evaluate((el) => {
        const all = [...el.querySelectorAll<HTMLElement>(".kapi-rail__item, .kapi-rail__more")];
        const boxes = all.map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
        return {
          footer: el.querySelector(".kapi-rail__footer:last-child")!.getBoundingClientRect().width,
          left: boxes[0]!.left - el.getBoundingClientRect().left,
          right: el.getBoundingClientRect().right - boxes.at(-1)!.right,
          gaps: boxes.slice(1).map((b, i) => b.left - boxes[i]!.right),
          cut: [...el.querySelectorAll(".kapi-rail__label")].filter((l) => l.scrollWidth > l.clientWidth + 1)
            .length
        };
      });
      expect(bar.footer).toBe(0);
      expect(bar.cut).toBe(0);
      expect(bar.left).toBeLessThanOrEqual(16);
      expect(bar.right).toBeLessThanOrEqual(16);
      expect(Math.max(...bar.gaps)).toBeLessThanOrEqual(24);
    });
  });
}
