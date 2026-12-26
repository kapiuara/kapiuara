import { expect, type Page } from "@playwright/test";
import { READY_ENABLED, READY_TEXT, type CatalogRoute } from "./catalogRoutes";

export type Theme = "light" | "dark";

/** Reloj fijo: fechas y cuentas regresivas del demo salen iguales en cada corrida. */
export const FIXED_NOW = new Date("2026-01-15T12:00:00Z");

/**
 * Abre una ruta del catálogo en un estado determinista: tema y movimiento reducido vía las claves
 * de localStorage de useKapiThemeState (`kapi:theme`, `kapi:motion`), reloj fijo y fuentes cargadas.
 * Lo comparten la regresión visual y el gate de accesibilidad, que necesitan el mismo estado.
 * `dir: "rtl"` abre el demo ya en RTL.
 */
export const openRoute = async (
  page: Page,
  { group, section }: CatalogRoute,
  theme: Theme,
  { dir }: { dir?: "rtl" } = {}
) => {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.addInitScript((t) => {
    localStorage.setItem("kapi:theme", t);
    localStorage.setItem("kapi:motion", "reduced");
  }, theme);
  // Un `iframe` va en su propia capa desde el principio. Sin esto Chromium decide en cada carga si lo
  // que tiene al lado comparte capa con él, y lo que cae en un píxel fraccionario se suaviza de dos
  // maneras: `light-inputs-editor-bloques` oscilaba por 2 píxeles (33 y 17 de 50 cargas; con esto, 50
  // de 50). Tiene que ir antes de cargar: puesto después sigue oscilando. Va en la prueba y no en el
  // componente porque es estabilidad de la foto, no algo que se vea.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("iframe { will-change: transform; }");
    document.adoptedStyleSheets = [sheet];
  });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  // `domcontentloaded` y no el `load` por defecto, que es «terminaron TODOS los subrecursos».
  // Esa espera no agrega ninguna garantía que las de abajo no den ya —tema aplicado, `main`
  // montado, el texto de carga, `document.fonts.ready` y dos frames— y sí agrega una forma de
  // colgarse: con `load`, la suite fallaba cada tantas corridas con tandas de `page.goto`
  // expirando a los 30s, del tamaño de la cantidad de workers y repartidas por toda la corrida.
  // El call log de esos fallos decía exactamente `waiting until "load"`.
  // `?dir=rtl`: el demo arranca en RTL desde el primer render (ver `demo/App.tsx`).
  await page.goto(`/${dir ? `?dir=${dir}` : ""}#/${group}/${section}`, { waitUntil: "domcontentloaded" });
  // Acotado al root del SHELL a propósito: `.kapi` suelto es ambiguo. Hay rutas que embeben un
  // segundo root (`.kapi--embed`) para mostrar claro y oscuro lado a lado, así que el selector
  // resuelve a 3 elementos y Playwright corta por `strict mode violation`. Y era una CARRERA, no un
  // fallo fijo: esta línea corre justo después del `goto`, antes de esperar el chunk diferido de la
  // vista, así que pasaba cuando el chunk tardaba (un solo `.kapi` montado) y fallaba cuando venía
  // de caché. Un fallo que aparece una corrida de cada tantas y cambia de ruta es peor que uno fijo.
  await expect(page.locator('.kapi[data-slot="shell"]')).toHaveAttribute("data-theme", theme);
  await page.locator("main.kapi-content").waitFor();
  // Las vistas del catálogo son chunks diferidos: se captura recién cuando terminó de cargar la vista.
  await expect(page.locator("[data-demo-loading]")).toHaveCount(0);
  const ready = READY_TEXT[`${group}/${section}`];
  if (ready) await page.locator("main.kapi-content").getByText(ready).first().waitFor();
  const enabled = READY_ENABLED[`${group}/${section}`];
  if (enabled) {
    await expect(page.locator("main.kapi-content").getByRole("button", { name: enabled })).toBeEnabled();
  }
  // Fuentes listas y dos frames: los indicadores deslizantes se re-miden solos al cargar la fuente.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};
