import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Con la barra de desplazamiento a la vista, que ocupa lugar: guardar filtros cambia el alto, el alto la
 * pone o la saca, y en el ancho justo donde la grilla gana una columna eso alternaba en cada render hasta
 * que React cortaba («Maximum update depth exceeded») y se caía la pantalla.
 */
test.use({
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  viewport: { width: 1500, height: 900 }
});

for (const open of [false, true])
  test(`la grilla de filtros no entra en bucle donde cambia la cantidad de columnas (${open ? "abierta" : "cerrada"})`, async ({
    page
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message.slice(0, 80)));
    await openRoute(page, { group: "data", section: "tabla-tools" }, "light");
    await page.getByRole("tab", { name: "Servidor y volumen" }).click();
    const bar = page.locator(".kapi-filterbar--grid").filter({ hasText: "Materia" });
    if (open) await bar.getByRole("button", { name: /Más filtros/ }).click();

    const swept = await bar.evaluate(async (el) => {
      const box = el.parentElement!;
      const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const columns = () =>
        getComputedStyle(el.querySelector(".kapi-filterbar__grid")!).gridTemplateColumns.split(" ").length;
      box.style.cssText = "overflow-y: auto; box-sizing: border-box; height: 60px";
      const scrollbar = box.offsetWidth - box.clientWidth;
      box.style.height = "900px";
      // Los anchos donde la grilla gana una columna, sin barra de desplazamiento.
      const edges: number[] = [];
      let last = 0;
      for (let width = 520; width <= 1220; width += 4) {
        box.style.width = `${width}px`;
        await frame();
        if (last > 0 && columns() > last) edges.push(width);
        last = columns();
      }
      for (const width of edges) {
        // Alrededor del alto del contenido: ahí la barra de desplazamiento aparece o no según los filtros.
        box.style.width = `${width}px`;
        box.style.height = "auto";
        await frame();
        const natural = box.offsetHeight;
        for (let height = natural - 110; height <= natural + 60; height += 5) {
          box.style.height = `${height}px`;
          await frame();
          if (!el.isConnected) return { scrollbar, edges, crashed: `${width}x${height}` };
        }
      }
      return { scrollbar, edges, crashed: null };
    });

    // Sin barra que ocupe lugar o sin cambio de columnas, la prueba no probaría nada.
    expect(swept.scrollbar).toBeGreaterThan(0);
    expect(swept.edges.length).toBeGreaterThan(1);
    expect(swept.crashed).toBeNull();
    expect(errors).toEqual([]);
  });

/*
 * Un rango ocupa dos columnas en la fila y, en el panel, ocupaba una: el que no entraba en el segundo
 * renglón pasaba al panel, ahí «entraba», volvía a la fila, y así hasta que se caía la pantalla.
 */
test("abrir «Más filtros» con un rango en el borde del segundo renglón no entra en bucle", async ({
  page
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 80)));
  await openRoute(page, { group: "data", section: "tabla-tools" }, "light");
  await page.getByRole("tab", { name: "Servidor y volumen" }).click();
  const bar = page.locator(".kapi-filterbar--grid").filter({ hasText: "Materia" });
  const toggle = bar.getByRole("button", { name: /Más filtros/ });
  const range = bar.locator(".kapi-filterbar__item").filter({ has: page.locator(".kapi-dp--range") });
  const seen: number[] = [];
  for (const width of [620, 820, 940, 1000, 1060, 1120, 1180]) {
    await bar.evaluate((el, w) => {
      el.parentElement!.style.width = `${w}px`;
    }, width);
    await toggle.click();
    await expect(range).toHaveCSS("grid-column-start", "span 2");
    if ((await bar.locator(".kapi-filterbar__more .kapi-dp--range").count()) > 0) seen.push(width);
    await toggle.click();
  }
  // Sin un ancho donde el rango pase al panel, la prueba no probaría nada.
  expect(seen.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
