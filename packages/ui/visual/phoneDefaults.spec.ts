import { expect, test, type Locator } from "@playwright/test";
import { MOBILE_VIEWPORT } from "./mobileRoutes";
import { openRoute } from "./openRoute";

/*
 * Lo que cada componente hace en un teléfono sin que la app configure nada. Son reglas de CSS y de
 * geometría: jsdom no las ve, y una captura sólo dice «cambió», no qué tenía que pasar.
 */
test.use({ viewport: MOBILE_VIEWPORT, hasTouch: true });

const ROUTE = { group: "estructura", section: "celular" };
const box = async (locator: Locator) => (await locator.boundingBox())!;
const frames = (locator: Locator) =>
  locator.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
  );

for (const route of [
  ROUTE,
  { group: "inputs", section: "campos" },
  { group: "pantallas", section: "personas" }
])
  test(`${route.section}: lo que se escribe mide 16px o más`, async ({ page }) => {
    await openRoute(page, route, "light");
    const small = await page
      .locator("main.kapi-content")
      .evaluate((main) =>
        [...main.querySelectorAll("input:not([type=checkbox], [type=radio], [type=range]), textarea, select")]
          .filter((el) => el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => el.className)
      );
    expect(small).toEqual([]);
  });

test("la cabecera fija toca el borde mientras se desplaza hasta el final", async ({ page }) => {
  await openRoute(page, ROUTE, "light");
  const screen = page.getByRole("region", { name: "Pantalla con cabecera fija" });
  const header = screen.locator(".kapi-pageheader");
  for (const share of [0.3, 0.6, 1]) {
    await screen.evaluate((el, s) => el.scrollTo(0, (el.scrollHeight - el.clientHeight) * s), share);
    await frames(screen);
    const top = (await box(header)).y - (await box(screen)).y;
    expect(Math.abs(top), `al ${share * 100}%`).toBeLessThanOrEqual(1.5);
  }
});

test("el asistente deja los botones en el borde y empieza cada paso por el principio", async ({ page }) => {
  await openRoute(page, ROUTE, "light");
  const screen = page.getByRole("region", { name: "Pantalla con asistente" });
  await screen.scrollIntoViewIfNeeded();
  const nav = screen.locator(".kapi-wz__nav");
  const gap = async () => {
    const [n, s] = [await box(nav), await box(screen)];
    return s.y + s.height - (n.y + n.height);
  };
  await screen.evaluate((el) => el.scrollTo(0, 200));
  await frames(screen);
  expect(Math.abs(await gap())).toBeLessThanOrEqual(1.5);

  await nav.getByRole("button", { name: "Siguiente" }).click();
  const first = screen.getByLabel("Contacto 1", { exact: true });
  await expect(first).toBeInViewport();
  expect((await box(first)).y).toBeGreaterThan((await box(screen)).y);
});

test("datos, grupos y tarjetas se acomodan solos", async ({ page }) => {
  await openRoute(page, ROUTE, "light");
  const main = page.locator("main.kapi-content");

  const [mail, address] = await Promise.all([0, 1].map((i) => box(main.locator(".kapi-dl > *").nth(i))));
  expect(address!.y).toBeGreaterThanOrEqual(mail!.y + mail!.height);

  const cards = main.locator(".kapi-gridx--fill-last > *");
  const [grid, last] = [await box(main.locator(".kapi-gridx--fill-last")), await box(cards.last())];
  expect(last.width).toBeCloseTo(grid.width, 0);
  expect((await box(cards.first())).width).toBeLessThan(grid.width);

  const badge = main.locator(".kapi-badge", { hasText: "coordinación general" });
  expect(await badge.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  expect((await box(badge)).x + (await box(badge)).width).toBeLessThanOrEqual(grid.x + grid.width + 1);
});

test("una tabla en tarjetas no tiene su propio scroll", async ({ page }) => {
  await openRoute(page, ROUTE, "light");
  const area = page.locator("main.kapi-content .kapi-tablewrap");
  expect(await area.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
});
