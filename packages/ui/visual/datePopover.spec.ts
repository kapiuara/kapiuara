import { expect, test, type Locator, type Page } from "@playwright/test";
import { openRoute } from "./openRoute";

/**
 * El calendario de los campos de fecha se ve entero y se puede tocar aunque el campo esté en una caja con
 * `overflow`. jsdom no aplica layout: sólo acá se puede medir si algo lo recorta o lo tapa.
 */
const expectWhole = async (page: Page, pop: Locator) => {
  await expect(pop).toBeVisible();
  await page.waitForTimeout(100);
  const hidden = await pop.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const inside =
      box.top >= 0 &&
      box.left >= 0 &&
      box.bottom <= innerHeight &&
      box.right <= innerWidth &&
      box.height > 200;
    // `elementFromPoint` devuelve lo que de verdad recibe el toque: ni recortado ni tapado.
    const covered = [...el.querySelectorAll("button")].filter((b) => {
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !b.closest(".kapi-dp__time-col") && !b.contains(top);
    }).length;
    return { inside, covered };
  });
  expect(hidden).toEqual({ inside: true, covered: 0 });
};

for (const width of [1280, 390]) {
  test.describe(`calendario a ${width}px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openRoute(page, { group: "overlays", section: "popovers" }, "light");
    });

    test("en la última fila de una tabla con scroll", async ({ page }) => {
      const input = page.getByRole("textbox", { name: "Fecha de Derecho civil" });
      await input.scrollIntoViewIfNeeded();
      await input.click();
      const pop = page.locator(".kapi-dp__pop");
      await expectWhole(page, pop);
      await pop.locator(".kapi-dp__day", { hasText: /^15$/ }).click();
      await expect(input).toHaveValue(/^15\/\d\d\/\d{4}$/);
      // La fecha elegida se lee entera en una celda angosta.
      expect(await input.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });

    test("sigue al campo al desplazar la página", async ({ page }) => {
      const input = page.getByRole("textbox", { name: "Fecha de Álgebra" });
      await input.scrollIntoViewIfNeeded();
      await input.click();
      const pop = page.locator(".kapi-dp__pop");
      await expect(pop).toBeVisible();
      const gap = async () => {
        const [a, b] = [await input.boundingBox(), await pop.boundingBox()];
        if (!a || !b) throw new Error("sin caja");
        return Math.round(b.y > a.y ? b.y - (a.y + a.height) : a.y - (b.y + b.height));
      };
      // Abre al lado del campo desde el primer cuadro (lo que falta es su animación, de unos píxeles).
      expect(Math.abs((await gap()) - 6)).toBeLessThan(20);
      await pop.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const before = await gap();
      expect(before).toBe(6);
      const moved = await input.evaluate((el) => {
        const y = el.getBoundingClientRect().top;
        let box = el.closest(".kapi-tablewrap")?.parentElement ?? null;
        while (box && box.scrollHeight <= box.clientHeight + 4) box = box.parentElement;
        box?.scrollBy(0, -60);
        return Math.round(el.getBoundingClientRect().top - y);
      });
      expect(moved).toBe(60);
      await page.waitForTimeout(100);
      expect(await gap()).toBe(before);
    });

    test("dentro de un modal, por encima de él", async ({ page }) => {
      await page.getByRole("button", { name: "Fechas en un modal" }).click();
      const dialog = page.getByRole("dialog", { name: "Período" });
      for (const name of ["Cierre", "Inscripción"]) {
        await dialog.getByRole("textbox", { name }).click();
        await expectWhole(page, page.locator(".kapi-dp__pop"));
        await page.keyboard.press("Escape");
        await expect(page.locator(".kapi-dp__pop")).toHaveCount(0);
        await expect(dialog).toBeVisible();
      }
      // «Inscripción» es lo último del modal: Tab sale del calendario en vez de volver a entrar.
      const last = dialog.getByRole("textbox", { name: "Inscripción" });
      await last.press("ArrowDown");
      await expect(page.locator(".kapi-dp__pop")).toBeVisible();
      for (let i = 0; i < 6 && (await page.locator(".kapi-dp__pop").count()) > 0; i++)
        await page.keyboard.press("Tab");
      await expect(page.locator(".kapi-dp__pop")).toHaveCount(0);
      // Un rango pide el ancho de sus dos fechas.
      const min = await last.evaluate((el) => parseFloat(getComputedStyle(el).minWidth));
      expect(min).toBeGreaterThan(200);
    });
  });
}

test("con error, el calendario no tapa el mensaje", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openRoute(page, { group: "inputs", section: "validacion" }, "light");
  const input = page.getByRole("textbox", { name: "Desde" });
  const message = page.getByText("La fecha no puede ser pasada");
  await input.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await input.click();
  const pop = page.locator(".kapi-dp__pop");
  await expectWhole(page, pop);
  const [text, box] = [await message.boundingBox(), await pop.boundingBox()];
  if (!text || !box) throw new Error("sin caja");
  expect(box.y >= text.y + text.height || box.y + box.height <= text.y).toBe(true);
});

test("elegir un día después de escribir algo que no es una fecha no erra el clic", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openRoute(page, { group: "overlays", section: "popovers" }, "light");
  const input = page.getByRole("textbox", { name: "Fecha de Álgebra" });
  await input.scrollIntoViewIfNeeded();
  await input.click();
  await input.fill("45132026");
  const pop = page.locator(".kapi-dp__pop");
  await expectWhole(page, pop);
  const day = await pop.locator(".kapi-dp__day", { hasText: /^15$/ }).boundingBox();
  const before = await pop.boundingBox();
  if (!day) throw new Error("sin caja");
  await page.mouse.move(day.x + day.width / 2, day.y + day.height / 2);
  // Apretar saca el foco del campo: ahí aparece el motivo, antes de soltar.
  await page.mouse.down();
  await expect(page.locator(".kapi-dp__reason")).toBeVisible();
  await page.waitForTimeout(100);
  expect(await pop.boundingBox()).toEqual(before);
  await page.mouse.up();
  await expect(input).toHaveValue(/^15\/\d\d\/\d{4}$/);
  await expect(page.locator(".kapi-dp__reason")).toHaveCount(0);
});

test("salir con Tab de un texto que no es una fecha deja el motivo a la vista", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openRoute(page, { group: "overlays", section: "popovers" }, "light");
  const input = page.getByRole("textbox", { name: "Fecha de Álgebra" });
  await input.scrollIntoViewIfNeeded();
  await input.click();
  await input.fill("45132026");
  await expect(page.locator(".kapi-dp__pop")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".kapi-dp__reason")).toBeVisible();
  await expect(page.locator(".kapi-dp__pop")).toHaveCount(0);
});
