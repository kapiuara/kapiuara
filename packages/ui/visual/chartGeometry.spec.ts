import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/*
 * Geometría de los gráficos, medida en un navegador de verdad.
 *
 * Por qué no alcanza con los tests DOM ni con las baselines. La lógica de escala
 * (`barChartLogic.ts`) está bien cubierta en vitest, pero jsdom no hace layout: un porcentaje
 * nunca se resuelve y un `gap` nunca suma, así que un defecto puramente geométrico pasa los 2935
 * tests sin despeinarse. Y una baseline sólo avisa cuando CAMBIA: si el defecto nace con la
 * imagen, la congela en verde para siempre.
 *
 * Este archivo es el eslabón que faltaba: aserciones sobre la caja realmente dibujada.
 *
 * El defecto que lo motiva. `.kapi-barchart__bars--stacked` cambia a `column-reverse` y heredaba
 * el `gap: 2px` pensado para barras VECINAS, que en columna pasa a ser vertical y se SUMA al alto
 * de la pila: 2px por juntura, 8px con cinco series. Medido en `data/graficos`, «Inscriptos por
 * sede»: Montevideo suma 1550 sobre un eje de 2k en un plot de 202px, o sea 157px, y se dibujaba
 * de 165. Un apilado que no termina en su total miente sobre el dato, que es lo peor que puede
 * hacer un gráfico. El comentario del CSS ya describía este bug como arreglado: había entrado la
 * mitad del arreglo.
 */

/**
 * La pila entera, de la línea base al extremo del último segmento, contra la suma de sus partes.
 *
 * Se mide sobre el eje que corresponda: `horizontal` apila a lo ancho (la barra segmentada de
 * «partes de un total» es eso, `stacked` con una sola categoría). Medir siempre en vertical da un
 * número sin sentido, no un defecto: la primera versión de este archivo reportaba «sobran -132px»
 * en la barra segmentada porque comparaba el alto de la barra contra la suma de los altos de sus
 * cuatro segmentos, que son todos el alto entero.
 */
const medirApilados = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".kapi-barchart__bars--stacked")].map((bars, i) => {
      const acostado = !!bars.closest(".kapi-barchart--horizontal");
      const slots = [...bars.querySelectorAll(":scope > .kapi-barchart__slot")];
      const cajas = slots.map((s) => s.getBoundingClientRect());
      const caja = bars.getBoundingClientRect();
      const pila = acostado
        ? Math.max(...cajas.map((c) => c.right)) - caja.left
        : caja.bottom - Math.min(...cajas.map((c) => c.top));
      return {
        i,
        eje: acostado ? "ancho" : "alto",
        segmentos: slots.length,
        pila,
        suma: cajas.reduce((t, c) => t + (acostado ? c.width : c.height), 0)
      };
    })
  );

for (const section of ["graficos", "graficos-partes"]) {
  test(`geometría · data/${section} · la pila mide exactamente la suma de sus segmentos`, async ({
    page
  }) => {
    await openRoute(page, { group: "data", section }, "light");
    const pilas = await medirApilados(page);

    // Si el selector cambia de nombre, el test no puede quedar en verde sin medir nada.
    expect(pilas.length, "no se encontró ningún gráfico apilado en la ruta").toBeGreaterThan(0);

    for (const { i, eje, segmentos, pila, suma } of pilas) {
      expect(
        Math.abs(pila - suma),
        `apilado #${i} (${segmentos} segmentos, ${eje}): la pila mide ${pila.toFixed(1)}px y sus ` +
          `segmentos suman ${suma.toFixed(1)}px. Sobran ${(pila - suma).toFixed(1)}px que no son ` +
          `de ningún dato: algo está metiendo aire ENTRE los segmentos (un \`gap\`, un \`margin\`) ` +
          `en vez de por dentro, y el tope de la pila deja de caer en el total de la categoría.`
        // 1px de tolerancia: los porcentajes resuelven en subpíxeles y el redondeo del
        // rasterizador no es un defecto. El bug que esto caza son 2px por juntura.
      ).toBeLessThanOrEqual(1);
    }
  });
}
