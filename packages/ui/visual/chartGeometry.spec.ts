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
      // Divergente, la pila no nace en el borde sino donde empieza su primer segmento.
      const inicio = bars.closest(".kapi-barchart--diverging")
        ? Math.min(...cajas.map((c) => c.left))
        : caja.left;
      const pila = acostado
        ? Math.max(...cajas.map((c) => c.right)) - inicio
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

/**
 * Una pila vertical va centrada sobre el nombre de su categoría. Estuvo corrida contra el borde
 * derecho desde que existe, con la baseline en verde: la foto nació con el defecto.
 */
test("geometría · data/graficos · la pila vertical va centrada en su categoría", async ({ page }) => {
  await openRoute(page, { group: "data", section: "graficos" }, "light");
  const corridas = await page.evaluate(() =>
    [...document.querySelectorAll(".kapi-barchart:not(.kapi-barchart--horizontal) .kapi-barchart__group")]
      .filter((group) => group.querySelector(".kapi-barchart__bars--stacked"))
      .map((group) => {
        const centro = (el: Element) => {
          const caja = el.getBoundingClientRect();
          return caja.left + caja.width / 2;
        };
        return Math.abs(centro(group.querySelector(".kapi-barchart__slot")!) - centro(group));
      })
  );
  expect(corridas.length, "no se encontró ninguna pila vertical en la ruta").toBeGreaterThan(0);
  expect(Math.max(...corridas)).toBeLessThanOrEqual(1);
});

/**
 * Un valor largo en una tarjeta angosta no se come las barras: con su columna sin tope, a 240px el
 * área de barras medía 0 y todas las marcas quedaban en su piso de 2px, 45 igual que 100.
 */
test("geometría · data/graficos · un valor largo deja lugar para las barras", async ({ page }) => {
  await openRoute(page, { group: "data", section: "graficos" }, "light");
  const chart = page.getByRole("group", { name: "¿Desde dónde respondiste?" });
  for (const ancho of [240, 320, 700]) {
    // Las barras tienen una transición de ancho, así que recién cambiado el contenedor se lee la
    // medida anterior. Se repite hasta que llega la nueva, sin contar cuadros.
    await expect(async () => {
      const medida = await chart.evaluate((el, width) => {
        const root = el as HTMLElement;
        root.style.width = `${width}px`;
        const caja = (selector: string) =>
          [...root.querySelectorAll(selector)].map((node) => node.getBoundingClientRect());
        const barras = caja(".kapi-barchart__bar");
        const valores = caja(".kapi-barchart__value");
        return {
          area: caja(".kapi-barchart__bars")[0]!.width,
          // La tercera es el 100 % y la primera el 14,7 %.
          proporcion: barras[0]!.width / barras[2]!.width,
          pisa: Math.max(...valores.map((valor, i) => barras[i]!.right - valor.left)),
          sale: Math.max(...valores.map((valor) => valor.right)) - root.getBoundingClientRect().right
        };
      }, ancho);
      expect(medida.area, `área de barras a ${ancho}px`).toBeGreaterThan(ancho * 0.15);
      expect(Math.abs(medida.proporcion - 0.147), `proporción a ${ancho}px`).toBeLessThan(0.01);
      expect(medida.pisa, `valor sobre su barra a ${ancho}px`).toBeLessThanOrEqual(0);
      expect(medida.sale, `valor fuera del gráfico a ${ancho}px`).toBeLessThanOrEqual(1);
    }).toPass({ timeout: 10_000 });
  }
});

/**
 * Lo que cada marca DICE que mide, contra lo que mide dibujada. Dos ejes, dos preguntas distintas.
 *
 * EL EJE DEL VALOR. `--kapi-chart-y` es la proporción que la barra declara —el dato ya escalado
 * contra el eje— y la caja dibujada tiene que valer esa fracción del PLOT. Es la misma idea que
 * la pila contra la suma de sus partes, generalizada a agrupadas, apiladas y acostadas.
 *
 * La referencia es el plot y no el padre, y la diferencia no es cosmética: en apilado el hueco ya
 * viene dimensionado por el porcentaje y la barra es el 100% de él, así que medir contra el padre
 * cuenta el dato DOS VECES. Con el padre como referencia esta aserción fallaba en gráficos sanos
 * por 33 y 163px; contra el plot, el peor desvío en sano es 0,02px.
 *
 * EL EJE DEL GROSOR. El ancho de una barra vertical no es dato: es una constante de layout. Pero
 * es justo donde esta familia se rompió TRES veces, siempre igual: `height: 100%` colgando de un
 * padre de alto automático, que resuelve a casi nada. La marca queda con su largo correcto, su
 * color y su tooltip, y una altura de 2px. Como el largo está bien, la aserción de proporción NO
 * lo ve: hace falta mirar el otro eje.
 *
 * El umbral de 8px no es una corazonada. Medido: el grosor legítimo más chico es 16,8px (a 390px
 * de ancho, cinco series) y 22px en escritorio; inyectando el defecto
 * (`.kapi-barchart__slot { height: auto }` en acostadas) las barras pasan de 584x22 a 584x2.
 * Ocho está al doble del defecto y a la mitad del mínimo legítimo.
 *
 * jsdom no puede ver ninguna de las dos: no hace layout, así que un porcentaje nunca resuelve.
 */
const GROSOR_MINIMO = 8;

const medirMarcas = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".kapi-barchart__bar")].map((bar, i) => {
      const acostada = !!bar.closest(".kapi-barchart--horizontal");
      const plot = bar.closest(".kapi-barchart__bars")!.getBoundingClientRect();
      const caja = bar.getBoundingClientRect();
      const pct = parseFloat(getComputedStyle(bar).getPropertyValue("--kapi-chart-y"));
      return {
        i,
        eje: acostada ? "ancho" : "alto",
        pct,
        dibujado: acostada ? caja.width : caja.height,
        declarado: ((acostada ? plot.width : plot.height) * pct) / 100,
        grosor: acostada ? caja.height : caja.width
      };
    })
  );

for (const section of ["graficos", "graficos-partes"]) {
  test(`geometría · data/${section} · cada marca mide la proporción que declara`, async ({ page }) => {
    await openRoute(page, { group: "data", section }, "light");
    const marcas = await medirMarcas(page);

    // Sin esto, un cambio de nombre de clase dejaría el test en verde sin medir nada.
    expect(marcas.length, "no se encontró ninguna barra en la ruta").toBeGreaterThan(0);

    for (const { i, eje, pct, dibujado, declarado, grosor } of marcas) {
      // Una marca de valor cero sí mide cero en su eje de valor: no hay nada que comparar.
      if (Number.isFinite(pct) && pct !== 0) {
        expect(
          Math.abs(dibujado - declarado),
          `marca #${i}: declara ${pct.toFixed(1)}% del plot, o sea ${declarado.toFixed(1)}px de ` +
            `${eje}, y se dibuja de ${dibujado.toFixed(1)}px. Una marca que no mide lo que declara ` +
            `es el dato mal contado.`
        ).toBeLessThanOrEqual(1);
      }

      expect(
        grosor,
        `marca #${i}: su grosor es ${grosor.toFixed(1)}px. El grosor de una barra no es dato, es ` +
          `una constante de layout, así que una barra flaca es una caja colapsada: el largo queda ` +
          `bien y la marca desaparece. Suele ser un \`height: 100%\` colgando de un padre de alto ` +
          `automático.`
      ).toBeGreaterThan(GROSOR_MINIMO);
    }
  });
}
