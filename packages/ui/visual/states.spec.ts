import { expect, test, type Locator, type Page } from "@playwright/test";
import { openRoute, type Theme } from "./openRoute";

/*
 * Hover y foco visible, en píxeles.
 *
 * Por qué hace falta un archivo aparte. Las baselines del catálogo fotografían cada ruta EN
 * REPOSO: `openRoute` no pasa el mouse por ningún lado y la spec no enfoca nada. O sea que hasta
 * acá, de un design system entero, ningún estado `:hover` y ningún anillo de foco estaban
 * verificados por un solo píxel — 73 reglas `:hover` y 65 `:focus-visible` que nada miraba.
 *
 * Por qué un recorte alrededor del control y no la ruta entera. Un anillo de foco se dibuja
 * FUERA de la caja del elemento (`outline-offset`), así que una captura ajustada al elemento lo
 * corta justo a él. Y una captura de la ruta entera por estado serían 800px de alto para mirar un
 * botón: el diff no diría dónde está el cambio. El recorte con margen muestra el anillo completo
 * y nada más.
 *
 * Qué NO cubre, y es honesto decirlo: una transición a mitad de camino. La suite corre con
 * `reducedMotion: reduce` y `animations: "disabled"`, así que estas fotos son el estado FINAL del
 * hover, que es el que importa y el único que se puede fijar sin que la baseline oscile. Que el
 * movimiento reducido efectivamente apague las animaciones se prueba aparte, midiendo duraciones,
 * no con una foto.
 */

/** Margen alrededor del control, para que entre el anillo de foco y su `outline-offset`. */
const MARGEN = 8;

type Caso = {
  /** Nombre del archivo: `estado-<slug>-hover.png` y `-foco.png`. */
  slug: string;
  group: string;
  section: string;
  selector: string;
};

/*
 * Un control por familia de interacción, no uno por componente: lo que se fija acá es que el
 * estado EXISTE y se dibuja igual que ayer, y eso no mejora por repetirlo en doce botones.
 */
const CASOS: Caso[] = [
  { slug: "boton", group: "inputs", section: "botones", selector: ".kapi-btn" },
  { slug: "campo", group: "inputs", section: "campos", selector: "input.kapi-input" },
  { slug: "pestania", group: "estructura", section: "tabs-breadcrumb", selector: ".kapi-tab" },
  {
    slug: "miga",
    group: "estructura",
    section: "tabs-breadcrumb",
    selector: ".kapi-breadcrumb .kapi-link"
  },
  {
    slug: "acordeon",
    group: "estructura",
    section: "acordeon",
    selector: ".kapi-accordion__trigger"
  },
  { slug: "paginacion", group: "data", section: "paginacion", selector: ".kapi-tablefoot__btn" },
  { slug: "toggle", group: "data", section: "graficos", selector: ".kapi-seg__btn" },
  { slug: "rail", group: "estructura", section: "shell", selector: ".kapi-rail__item" }
];

/**
 * El primer control utilizable: ni deshabilitado ni ya seleccionado.
 *
 * No es una comodidad. El primero de la lista suele ser justo el que no sirve —la pestaña activa,
 * el botón de «primera página» que arranca deshabilitado— y esos no tienen hover porque no deben
 * tenerlo. Midiendo sobre ellos, media docena de controles parecían no tener estado cuando lo que
 * pasaba es que estaban en el único estado donde no corresponde.
 */
const utilizable = async (page: Page, selector: string): Promise<number> => {
  const i = await page.evaluate((sel) => {
    const inservible = (el: Element) =>
      (el as HTMLButtonElement).disabled ||
      el.getAttribute("aria-disabled") === "true" ||
      el.getAttribute("aria-selected") === "true" ||
      el.getAttribute("aria-current") !== null ||
      /--on\b|\bis-on\b|\bis-active\b|\bis-selected\b/.test(el.className?.toString() ?? "");
    return [...document.querySelectorAll(sel)].findIndex((el) => !inservible(el));
  }, selector);
  expect(
    i,
    `no hay ningún \`${selector}\` utilizable (todos deshabilitados o ya activos)`
  ).toBeGreaterThanOrEqual(0);
  return i;
};

/** El recorte alrededor del control, con margen y acotado al viewport. */
const recorte = async (page: Page, loc: Locator) => {
  const c = await loc.boundingBox();
  expect(c, "el control no tiene caja: ¿está oculto?").not.toBeNull();
  const vp = page.viewportSize()!;
  const x = Math.max(0, c!.x - MARGEN);
  const y = Math.max(0, c!.y - MARGEN);
  return {
    x,
    y,
    width: Math.min(vp.width - x, c!.width + MARGEN * 2),
    height: Math.min(vp.height - y, c!.height + MARGEN * 2)
  };
};

/*
 * Los dos temas, y no sólo el claro.
 *
 * El defecto que motivó esta cobertura —`.kapi-btn` cayendo al anillo del navegador— era PEOR en
 * oscuro: `rgb(16, 16, 16)` sobre una superficie oscura no se ve. Fotografiar sólo el claro
 * dejaba sin mirar justo el tema donde el problema dolía. Además el anillo sale de
 * `--kapi-primary` y los fondos de hover de `--kapi-surface`, y los dos cambian por tema: son
 * píxeles distintos, no la misma foto con otra paleta.
 */
const THEMES: Theme[] = ["light", "dark"];

for (const theme of THEMES) {
  for (const caso of CASOS) {
    test(`estado · ${theme} · ${caso.slug} · hover y foco`, async ({ page }) => {
      await openRoute(page, { group: caso.group, section: caso.section }, theme);
      const loc = page.locator(caso.selector).nth(await utilizable(page, caso.selector));
      await loc.scrollIntoViewIfNeeded();

      await loc.hover();
      await expect.soft(page).toHaveScreenshot(`${theme}-estado-${caso.slug}-hover.png`, {
        clip: await recorte(page, loc)
      });

      // El mouse se va ANTES de enfocar: si no, la foto del foco lleva también el hover encima y
      // deja de decir cuál de los dos estados cambió.
      await page.mouse.move(0, 0);
      await loc.focus();
      // Protege la premisa del test: `:focus-visible` es heurístico (el navegador decide si el
      // foco vino del teclado), así que si `.focus()` no lo activara, la foto del anillo saldría
      // igual a la de reposo y el test quedaría en verde sin mirar nada.
      expect(
        await loc.evaluate((el) => el.matches(":focus-visible")),
        "`.focus()` no activó `:focus-visible`: la captura del anillo no mostraría el anillo"
      ).toBe(true);
      await expect.soft(page).toHaveScreenshot(`${theme}-estado-${caso.slug}-foco.png`, {
        clip: await recorte(page, loc)
      });
    });
  }
}

/*
 * Estados que ya están en el marcado: no hace falta interactuar, sólo mirarlos.
 *
 * Son los que un formulario usa para contestar: deshabilitado, error, correcto. Hasta acá tampoco
 * los veía nadie —las baselines de ruta los capturan dentro de una página de 800px, donde un
 * borde rojo de 1px no mueve el umbral—, y son justo los que tienen que distinguirse ENTRE SÍ.
 */
const ESTATICOS: Caso[] = [
  { slug: "boton-off", group: "inputs", section: "botones", selector: ".kapi-btn:disabled" },
  { slug: "campo-off", group: "inputs", section: "campos", selector: "input.kapi-input:disabled" },
  { slug: "campo-error", group: "inputs", section: "campos", selector: ".kapi-help--err" },
  { slug: "campo-ok", group: "inputs", section: "campos", selector: ".kapi-help--ok" },
  {
    slug: "paginacion-off",
    group: "data",
    section: "paginacion",
    selector: '.kapi-tablefoot__btn[aria-disabled="true"]'
  }
];

for (const theme of THEMES) {
  for (const caso of ESTATICOS) {
    test(`estado · ${theme} · ${caso.slug}`, async ({ page }) => {
      await openRoute(page, { group: caso.group, section: caso.section }, theme);
      const loc = page.locator(caso.selector).first();
      await loc.scrollIntoViewIfNeeded();
      await expect(page).toHaveScreenshot(`${theme}-estado-${caso.slug}.png`, {
        clip: await recorte(page, loc)
      });
    });
  }
}

/*
 * `:active`, y SÓLO donde se puede ver.
 *
 * Medido con movimiento reducido —que es como corre toda la suite—: en `.kapi-btn` y en
 * `.kapi-tablefoot__btn` el único cambio de `:active` es el `transform` del micro-press, y el
 * gate de movimiento lo anula con `transform: none !important`. O sea que la foto saldría
 * IDÉNTICA a la de reposo: una baseline que no prueba nada y que igual hay que mantener.
 * `.kapi-rail__item` sí cambia algo más, así que es el único que entra.
 */
for (const theme of THEMES) {
  test(`estado · ${theme} · rail · apretado`, async ({ page }) => {
    await openRoute(page, { group: "estructura", section: "shell" }, theme);
    const loc = page.locator(".kapi-rail__item").nth(await utilizable(page, ".kapi-rail__item"));
    const caja = await loc.boundingBox();
    expect(caja, "el ítem del rail no tiene caja").not.toBeNull();

    await page.mouse.move(caja!.x + caja!.width / 2, caja!.y + caja!.height / 2);
    await page.mouse.down();
    // Protege la premisa, igual que con `:focus-visible`: sin esto una foto de reposo pasaría
    // por una foto de «apretado» y el test quedaría verde sin mirar el estado.
    expect(await loc.evaluate((el) => el.matches(":active")), "el mouse abajo no activó `:active`").toBe(
      true
    );
    await expect(page).toHaveScreenshot(`${theme}-estado-rail-apretado.png`, {
      clip: await recorte(page, loc)
    });
    await page.mouse.up();
  });
}
