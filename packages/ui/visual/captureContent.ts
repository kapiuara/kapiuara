import { expect, type Locator, type Page } from "@playwright/test";

/*
 * Captura una ruta ENTERA, de a pantallas.
 *
 * Por qué existe. `main.kapi-content` tiene `overflow-y: auto` (ver `.kapi-content` en
 * `src/styles/kapi.css`), así que es un contenedor que scrollea de alto fijo: una captura se
 * corta en su caja visible y lo que está abajo de esa línea NO se fotografía. Hasta acá las 86
 * baselines de escritorio medían exactamente 930x800 y las 14 de celular 390x844 —el alto del
 * viewport, todas— y ninguna decía nada de lo que seguía abajo.
 *
 * Cuánto se estaba perdiendo, medido ruta por ruta:
 *
 * - Escritorio, 78 rutas del catálogo: 36 escondían contenido, y no en los bordes.
 *   `data/graficos` escondía 2065 de 2865 px (72%), `config/apariencia` 1640 de 2440 (67%),
 *   `estructura/responsive` 1639 de 2439 (67%), `inputs/busqueda-facetada` 1497 de 2297 (65%).
 * - Celular, 14 rutas: 9 escondían contenido, 5869 px en total. `pantallas/docente` escondía 2072
 *   de 2840 (73%) y `pantallas/digesto` 1119 de 1887 (59%) — y celular es justamente donde el
 *   layout se rompe.
 *
 * Las barras apiladas de `data/graficos` vivían ahí abajo, enteras. Los tres defectos de
 * `height: 100%` de la familia de gráficos salieron todos de mirar un PNG a mano, nunca de que la
 * suite fallara, y esta es la razón.
 *
 * Por qué de a pantallas y no agrandando el viewport. Agrandarlo hasta que no scrollee es una
 * línea de código y tienta, pero fotografía los componentes atados al alto de la ventana
 * (`max-height: 86dvh` de diálogos y popovers, el panel de facetas) estirados a una forma que
 * nadie ve jamás: la baseline pasaría a documentar un layout imposible. Scrolleando, cada imagen
 * sigue siendo la librería a un tamaño que alguien tiene. Y está medido: a viewport alto
 * `inputs/busqueda-facetada` crecía de 2297 a 3917 px, o sea que el truco cambiaba lo que venía
 * a medir.
 *
 * La primera pantalla conserva el nombre de siempre, así que las rutas que ya entraban enteras y
 * la primera pantalla de las demás quedan byte a byte iguales: lo que aparece en el diff es
 * contenido nuevo, no una renumeración.
 */

/**
 * Tope de pantallas por ruta. La más larga del catálogo son 4 (`data/graficos`, 2865 px). Pasado
 * el tope el helper falla con su propio mensaje en vez de sacar veinte fotos: una pantalla de
 * demo que no termina nunca tampoco se lee, y hay que partirla en dos rutas.
 */
const MAX_PANTALLAS = 12;

/** Dos frames: el layout del scroll ya se aplicó y lo que se re-mide solo al moverse, también. */
const asentar = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((listo) => {
        requestAnimationFrame(() => requestAnimationFrame(() => listo()));
      })
  );

type Medida = { ch: number; sh: number };

const medir = (main: Locator): Promise<Medida> =>
  main.evaluate((el) => ({ ch: el.clientHeight, sh: el.scrollHeight }));

/**
 * Tope de rondas de `asentar` esperando que el alto deje de moverse. Lo normal es que la primera
 * ronda ya coincida; el tope existe para que una página que no para de crecer no cuelgue la prueba.
 */
const MAX_RONDAS = 10;

/**
 * Alto del contenido recién cuando dejó de moverse: dos lecturas seguidas iguales, con dos frames
 * entre una y otra.
 *
 * Por qué. Las fotos se reparten sobre `sh - ch` (ver abajo), así que un alto leído antes de tiempo
 * corre TODAS las pantallas siguientes a la primera. Y la lectura llegaba sin un solo frame de por
 * medio: tras elegir una pestaña desde «Más», la spec mide enseguida, antes de que corran los
 * `ResizeObserver` que reacomodan la pestaña elegida y las tablas. Pasó en el CI (corrida
 * 49449877669, `light-data-tabla--carga-vacio-p2`): el `scrollTop` de la foto fue 386 en vez de
 * 420, o sea que se leyó un `sh` de 1186 cuando la página asentada mide 1220, y la foto salió 34 px
 * corrida. En local, sin carga, nunca: el frame llegaba antes que la lectura.
 */
const medirAsentado = async (page: Page, main: Locator): Promise<Medida> => {
  let antes = await medir(main);
  for (let ronda = 0; ronda < MAX_RONDAS; ronda += 1) {
    await asentar(page);
    const ahora = await medir(main);
    if (ahora.ch === antes.ch && ahora.sh === antes.sh) return ahora;
    antes = ahora;
  }
  return antes;
};

/** Qué entra en la foto. `main` es el contenido; `page` es el viewport entero. */
export type CaptureTarget = "main" | "page";

/**
 * Compara (o genera) todas las pantallas de una ruta para `nombre`: `nombre.png`,
 * `nombre-p2.png`, `nombre-p3.png`…
 *
 * `target: "page"` fotografía el viewport entero en vez del contenido, y lo scrollea igual. Lo usa
 * el gate de celular, donde la barra inferior es **hermana** de `main`: una captura de `main` la
 * dejaría afuera, que es el agujero que ese gate vino a tapar. Como la barra es fija, sale en
 * todas las pantallas, que es exactamente lo que ve quien scrollea.
 *
 * Las aserciones son **soft** a propósito. Un cambio en una clase compartida rompe varias
 * pantallas de la misma ruta; con aserciones duras verías la primera, arreglarías, correrías de
 * nuevo y verías la segunda. Soft las reporta todas de una.
 */
export const captureContent = async (
  page: Page,
  nombre: string,
  { target = "main" }: { target?: CaptureTarget } = {}
) => {
  const main = page.locator("main.kapi-content");
  const foto = target === "page" ? page : main;

  let { ch, sh } = await medirAsentado(page, main);

  // Un desborde chico se traga agrandando la ventana, no sacando otra foto.
  //
  // Sin esto, una ruta de 815px sobre un viewport de 800 emite una segunda pantalla ENTERA para
  // enseñar 15px nuevos, y esos 15px suelen ser el padding de abajo. Medido: `data/tabla-tools`
  // desborda 15px, `estructura/panel-group` 17 y `chat/thread` 22; sus tres «segundas pantallas»
  // eran casi la copia de la primera. Peor, el conteo vive al borde: un cambio de CSS que mueva
  // la página un par de píxeles hace aparecer o desaparecer un archivo de baseline, y un set que
  // cambia de tamaño solo es ruido que termina en que nadie lo mira.
  //
  // Agrandar la ventana es exactamente lo que este helper NO hace para rutas largas, porque
  // deforma los componentes atados al alto (`max-height: 86dvh`) hasta una forma que nadie ve
  // —medido: `inputs/busqueda-facetada` pasaba de 2297 a 3917px—. Acotado al 10% del viewport ese
  // argumento no corre: 80px de más sobre 800 no cambian una silueta, y a cambio la ruta entra
  // entera en una sola foto.
  //
  // Va en bucle acotado porque una ventana más alta puede agrandar también el contenido: medido
  // en `data/tabla-tools`, crecer 15px dejaba 8 de resto, porque sus filas se reparten el alto
  // disponible. `chat/thread`, en cambio, cierra en un solo paso. Tres intentos alcanzan para los
  // dos, y el presupuesto es del crecimiento TOTAL, no por paso: así la cota del 10% sigue siendo
  // la que se prometió arriba y una página cuyo contenido crece a la par de la ventana se queda
  // sin presupuesto en vez de estirarse sin fin.
  const TOPE = Math.round(ch * 0.1);
  let crecido = 0;
  for (let intento = 0; intento < 3 && sh > ch && sh - ch + crecido <= TOPE; intento += 1) {
    const paso = sh - ch;
    const vp = page.viewportSize()!;
    await page.setViewportSize({ width: vp.width, height: vp.height + paso });
    crecido += paso;
    // Asentado, como la primera medida: con el CI cargado una sola lectura devolvió el alto de antes
    // de agrandar y salió una segunda foto de más (corrida 50459841265, `rtl-data-paginacion-p2`).
    ({ ch, sh } = await medirAsentado(page, main));
  }

  const cuantas = Math.min(Math.max(1, Math.ceil(sh / ch)), MAX_PANTALLAS);
  if (cuantas === MAX_PANTALLAS && sh > MAX_PANTALLAS * ch) {
    throw new Error(
      `${nombre}: la ruta mide ${sh} px, más de las ${MAX_PANTALLAS} pantallas que este helper ` +
        `fotografía. Partila en dos rutas del catálogo: una pantalla de demo que no termina ` +
        `nunca tampoco se lee.`
    );
  }

  for (let pantalla = 0; pantalla < cuantas; pantalla += 1) {
    // Repartido parejo y no de a saltos de una pantalla entera. Con saltos enteros la última
    // foto cae contra el final del scroll y se superpone con la anterior en lo que sobre:
    // medido en `chat/bubble` (1628 px), la tercera pantalla aportaba 28 px nuevos sobre 800 y
    // las otras 772 filas eran una copia de la segunda. Una baseline que repite a otra cuesta
    // mantenimiento y no cubre nada. Repartiendo, las `cuantas` fotos cubren lo mismo y ninguna
    // es la copia de su vecina.
    const destino = cuantas === 1 ? 0 : Math.round((pantalla * (sh - ch)) / (cuantas - 1));
    await main.evaluate((el, y) => {
      el.scrollTop = y;
    }, destino);
    await asentar(page);

    await expect
      .soft(foto)
      .toHaveScreenshot(pantalla === 0 ? `${nombre}.png` : `${nombre}-p${pantalla + 1}.png`);
  }
};
