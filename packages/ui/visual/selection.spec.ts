import { expect, test } from "@playwright/test";
import { openRoute, type Theme } from "./openRoute";

/*
 * El texto seleccionado usa el primario del sistema, y con suficiente contraste, en los dos temas.
 *
 * Por qué vive acá y no en los tests DOM: `::selection` es un pseudo-elemento que sólo existe con
 * una hoja de estilo aplicada y una selección real en el documento. jsdom no aplica hojas externas
 * ni tiene selección, así que un test de vitest no puede distinguir la regla puesta de la ausente.
 *
 * Tampoco lo agarra ningún otro gate del pipeline, y esa es la razón de fondo para escribirlo:
 *
 * - `a11y.spec.ts` no: axe NO evalúa el contraste de `::selection`. Es el único par de colores del
 *   sistema que su regla `color-contrast` no mira.
 * - La regresión visual tampoco: las capturas se sacan sin nada seleccionado, así que una regla rota
 *   —o borrada— deja las 230 baselines intactas y verdes.
 *
 * O sea que sin este spec, el color de selección puede romperse en silencio.
 *
 * Qué se mide: que el fondo y la tinta de la selección sean exactamente los tokens
 * `--kapi-primary` / `--kapi-primary-fg` del tema, y que su contraste llegue al 4,5:1 de AA. Lo
 * segundo es lo que de verdad protege: un `--kapi-primary` nuevo (propio o del editor de temas) que
 * no contraste con su `-fg` rompe acá y no en una captura.
 *
 * Los dos temas, a diferencia de `collapsedFocus.spec.ts`: acá la respuesta SÍ depende de los
 * tokens de color, y el par se da vuelta entre claro y oscuro (`#fff` contra `#14121d`).
 */

const RUTA = { group: "pantallas", section: "digesto-inicio" };

/** Luminancia relativa de WCAG 2.x a partir de un `rgb(r, g, b)` computado. */
const luminancia = (rgb: string): number => {
  const [r, g, b] = rgb
    .match(/\d+(\.\d+)?/g)!
    .slice(0, 3)
    .map(Number) as [number, number, number];
  const canal = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
};

const contraste = (a: string, b: string): number => {
  const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (alto + 0.05) / (bajo + 0.05);
};

/** `#5457e0` / `#fff` computados por el navegador, para comparar contra lo que pinta la selección. */
const aRgb = (page: import("@playwright/test").Page, valor: string) =>
  page.evaluate((v) => {
    const sonda = document.createElement("span");
    sonda.style.color = v;
    document.body.append(sonda);
    const salida = getComputedStyle(sonda).color;
    sonda.remove();
    return salida;
  }, valor);

for (const theme of ["light", "dark"] as Theme[]) {
  test(`selección · ${theme} · usa el primario del tema con contraste AA`, async ({ page }) => {
    await openRoute(page, RUTA, theme);

    const pintado = await page.evaluate(() => {
      const el = document.querySelector("main.kapi-content p, main.kapi-content a, main.kapi-content h1");
      if (!el) throw new Error("no se encontró texto que seleccionar");
      const rango = document.createRange();
      rango.selectNodeContents(el);
      const seleccion = getSelection()!;
      seleccion.removeAllRanges();
      seleccion.addRange(rango);
      const estilo = getComputedStyle(el, "::selection");
      const raiz = getComputedStyle(document.querySelector(".kapi")!);
      return {
        fondo: estilo.backgroundColor,
        tinta: estilo.color,
        primary: raiz.getPropertyValue("--kapi-primary").trim(),
        primaryFg: raiz.getPropertyValue("--kapi-primary-fg").trim(),
        seleccionado: seleccion.toString().length
      };
    });

    // Hay una selección de verdad: sin esto, los asserts de abajo medirían un pseudo-elemento vacío.
    expect(pintado.seleccionado).toBeGreaterThan(0);

    // El fondo y la tinta son los tokens del tema, no un color suelto ni el azul del navegador.
    expect(pintado.fondo).toBe(await aRgb(page, pintado.primary));
    expect(pintado.tinta).toBe(await aRgb(page, pintado.primaryFg));

    // Y se puede leer: es el contraste que axe no mira.
    expect(contraste(pintado.fondo, pintado.tinta)).toBeGreaterThanOrEqual(4.5);
  });
}
