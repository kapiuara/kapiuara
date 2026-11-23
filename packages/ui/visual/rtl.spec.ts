import { expect, test } from "@playwright/test";
import { captureContent } from "./captureContent";
import type { CatalogRoute } from "./catalogRoutes";
import { openRoute } from "./openRoute";

/*
 * RTL en píxeles: las mismas rutas del catálogo con `dir="rtl"` en la raíz `.kapi`.
 *
 * El catálogo fija el LTR (que no cambia: las propiedades lógicas valen lo mismo que left/right).
 * Acá se mira que el espejo exista: cáscara, campos, tabla con fijas, navegación y diálogos.
 *
 * El demo se abre con `?dir=rtl`: la cáscara recibe `dir` desde el primer render, igual que una app
 * RTL de verdad, y cada componente se mide una sola vez con la dirección final. Antes el `dir` se
 * ponía a mano después de cargar, con un `resize` sintético para forzar la re-medición: el cambio en
 * caliente dejaba residuos de rasterizado de Chromium (2 a 9 píxeles de antialiasing junto al texto,
 * con el DOM idéntico) que aparecían o no según el orden de los frames, y la foto fallaba de forma
 * intermitente.
 */
const ROUTES: CatalogRoute[] = [
  { group: "inputs", section: "campos" },
  { group: "inputs", section: "grupo" },
  { group: "data", section: "tabla" },
  { group: "data", section: "paginacion" },
  { group: "estructura", section: "tabs-breadcrumb" },
  { group: "overlays", section: "dialogos" },
  { group: "overlays", section: "toasts-alertas" },
  // T17b: gráficos (barras y mapa se espejan; líneas queda LTR), calendario de eventos, término anotado.
  { group: "data", section: "graficos" },
  { group: "data", section: "graficos-lineas" },
  { group: "data", section: "graficos-mapa" },
  { group: "data", section: "graficos-partes" },
  { group: "data", section: "calendario-eventos" },
  { group: "display", section: "termino-anotado" }
];

for (const route of ROUTES) {
  test(`rtl · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light", { dir: "rtl" });
    await captureContent(page, `rtl-${route.group}-${route.section}`);
  });
}

test("rtl · cáscara (rail + panel + contenido)", async ({ page }) => {
  await openRoute(page, { group: "estructura", section: "shell" }, "light", { dir: "rtl" });
  await expect(page).toHaveScreenshot("rtl-shell.png");
});

/*
 * El signo de dirección (`--kapi-inline-sign`), medido donde sí se puede medir.
 *
 * Va acá y no en vitest porque **jsdom no aplica CSS**: una regla de especificidad es exactamente lo
 * que un test DOM no puede ver. Y las capturas tampoco lo cubren: el token no pinta nada por sí
 * mismo, así que una foto no distingue un signo mal resuelto de uno bien resuelto hasta que algún
 * componente lo usa en un `translateX`.
 *
 * Fija dos cosas distintas. Que el token NO se escape del `.kapi` (era una fuga: la regla declaraba
 * sobre cualquier elemento con `dir` de la página host, y desde un `<html dir>` se heredaba a todo el
 * documento del consumidor). Y que gane el `dir` MÁS CERCANO en los dos sentidos, que es el motivo de
 * que el scope sea especificidad y no orden: con los dos niveles empatados, uno de los dos casos
 * cruzados saldría al revés.
 */
test("rtl · el signo de dirección sale del `dir` más cercano y no se escapa del `.kapi`", async ({
  page
}) => {
  await openRoute(page, { group: "inputs", section: "campos" }, "light");

  const leido = await page.evaluate(() => {
    const signo = (el: Element) => getComputedStyle(el).getPropertyValue("--kapi-inline-sign").trim();
    const html = document.documentElement;
    const dirOriginal = html.getAttribute("dir");
    const dirHtml = (v: string | null) =>
      v === null ? html.removeAttribute("dir") : html.setAttribute("dir", v);

    // Banco de pruebas hermano de la raíz del demo: lo de acá adentro NO está dentro de un `.kapi`.
    const banco = document.createElement("div");
    document.body.appendChild(banco);
    const armar = (html: string): HTMLElement => {
      banco.innerHTML = html;
      return banco.firstElementChild as HTMLElement;
    };

    const out: Record<string, string> = {};
    dirHtml(null);
    out.sinNingunDir = signo(armar('<div class="kapi"></div>'));
    out.hostAfueraConDir = signo(armar('<div dir="rtl"><span></span></div>').firstElementChild!);

    dirHtml("rtl");
    out.dirEnHtml = signo(armar('<div class="kapi"></div>'));
    out.raizLtrBajoHtmlRtl = signo(armar('<div class="kapi" dir="ltr"></div>'));

    dirHtml("ltr");
    out.raizRtlBajoHtmlLtr = signo(armar('<div class="kapi" dir="rtl"></div>'));

    dirHtml(null);
    const raiz = armar('<div class="kapi" dir="rtl"><span dir="ltr"></span></div>');
    out.raizRtl = signo(raiz);
    out.islaLtrAdentro = signo(raiz.firstElementChild!);

    banco.remove();
    dirHtml(dirOriginal);
    return out;
  });

  expect(leido).toEqual({
    // Sin ningún `dir`, el token no se declara: cada `var(--kapi-inline-sign, 1)` cae en su fallback.
    sinNingunDir: "",
    // La fuga que cerró el scope. Con la regla vieja (`[dir="rtl"] { … }`) esto daba "-1".
    hostAfueraConDir: "",
    dirEnHtml: "-1",
    // Los dos sentidos del conflicto `dir` propio vs. `dir` del ancestro.
    raizLtrBajoHtmlRtl: "1",
    raizRtlBajoHtmlLtr: "-1",
    raizRtl: "-1",
    islaLtrAdentro: "1"
  });
});
