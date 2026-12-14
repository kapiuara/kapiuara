import { expect, test, type Page } from "@playwright/test";
import { captureContent } from "./captureContent";
import { readCatalogRoutes, type CatalogRoute } from "./catalogRoutes";
import { openRoute } from "./openRoute";

const ROUTES = readCatalogRoutes();

/** Subconjunto representativo en oscuro (la cáscara va aparte, a viewport completo). */
const DARK_ROUTES: CatalogRoute[] = [
  { group: "inputs", section: "campos" },
  { group: "data", section: "tabla" },
  // Los gráficos van sí o sí: su paleta oscura son pasos elegidos a mano, no los claros
  // invertidos, así que el claro no dice nada sobre ella.
  { group: "data", section: "graficos" },
  { group: "data", section: "graficos-lineas" },
  { group: "data", section: "graficos-mapa" },
  { group: "data", section: "graficos-partes" },
  { group: "overlays", section: "dialogos" },
  { group: "overlays", section: "toasts-alertas" },
  // Las notas pintan con los tokens de estado, que tienen su paso oscuro propio.
  { group: "fundamentos", section: "prosa" }
];

/*
 * Varias vistas del catálogo reparten su contenido en PESTAÑAS, y hasta acá se fotografiaba sólo
 * la que abre por defecto. Medido: 8 vistas con pestañas y 18 pestañas que ninguna captura miraba
 * nunca — casillas, radios, interruptores, fechas, sliders y archivos entre ellas. No era una
 * decisión, era un punto ciego: el gate decía 454 capturas y la mitad del catálogo no entraba.
 * Costó encontrarlo caro: una alineación rota de la casilla con ayuda viajó hasta el consumidor y
 * se descubrió midiendo píxeles de una pantalla del Portal.
 *
 * Se recorren por el rol ARIA y no por una lista escrita a mano: una pestaña nueva entra sola al
 * gate, igual que una sección nueva del catálogo.
 */
/** Firma barata del contenido, para saber si una pestaña muestra algo distinto. */
const firma = (page: Page) =>
  page
    .locator("main.kapi-content")
    .evaluate((el) => `${el.scrollHeight}|${(el as HTMLElement).innerText.length}`);

const sanear = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

for (const route of ROUTES) {
  test(`light · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "light");
    const base = `light-${route.group}-${route.section}`;
    await captureContent(page, base);

    /*
     * Con `overflow="menu"` (el default desde la 2.28) las pestañas que no entran quedan inertes
     * en el DOM y se eligen desde «Más»: se llega a ellas por el menú, no se saltean, o una
     * pestaña que hoy no entra a 1280 pierde su captura en silencio. Elegir una la mete en la
     * fila y reordena el DOM, así que se recorren por id y no por índice.
     */
    // Se marca cada pestaña una vez: React mueve el mismo nodo al reordenar, y la marca viaja con él.
    const ids = await page.locator("main.kapi-content [role='tab']").evaluateAll((els) =>
      els.map((el, i) => {
        el.setAttribute("data-visual-tab", String(i));
        const nombre =
          el.getAttribute("aria-controls") ??
          // `innerText` separa el rótulo del contador («En curso\n4»); una inerte no lo tiene.
          ((el as HTMLElement).innerText || el.textContent || "");
        return nombre.trim();
      })
    );
    // Cada pestaña puede ser varias capturas: el tiempo crece con ellas en vez de cortar a los 60s.
    test.setTimeout(60_000 + ids.length * 15_000);
    const inicial = await firma(page);
    /*
     * Una ruta puede traer MÁS DE UNA lista de pestañas, y dos listas distintas pueden repetir un
     * rótulo: `estructura/tabs-breadcrumb` tiene «Historial» en las dos. Sin desambiguar, las dos
     * escriben el mismo archivo y una siempre pierde — se vio como 11636 píxeles de diferencia
     * que no eran un cambio de diseño sino dos capturas peleando por el mismo nombre.
     */
    const usados = new Set<string>();
    // La primera ya quedó fotografiada arriba: es la que abre sola.
    for (let i = 1; i < ids.length; i += 1) {
      // El id del panel es más estable que el rótulo: no cambia si se reescribe el texto.
      const id = ids[i]!;
      const tab = page.locator(`main.kapi-content [data-visual-tab="${i}"]`);
      // Una lista anidada en otro panel se desmonta al cambiar de pestaña: lo que ya no está, no se fotografía.
      if ((await tab.count()) === 0) continue;
      if ((await tab.getAttribute("inert")) === null) {
        await tab.click();
      } else {
        const rotulo = ((await tab.textContent()) ?? "").replace(/\s+/g, " ").trim();
        const exacto = new RegExp(`^\\s*${rotulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`);
        const barra = tab.locator(
          "xpath=ancestor::*[contains(concat(' ', @class, ' '), ' kapi-tabsbar ')][1]"
        );
        await barra.locator(".kapi-tabsmore button").click();
        await page.getByRole("menuitem").filter({ hasText: exacto }).click();
      }
      await expect(tab).toHaveAttribute("aria-selected", "true");
      /*
       * Hay pestañas que SON la demo del componente y no cambian el contenido (`I18nDemo` es una).
       * Fotografiarlas da baselines calcadas de su vecina: cuestan mantenimiento, no cubren nada y
       * engordan la corrida hasta pasarse del tiempo. Se mira la firma y se saltan.
       */
      if ((await firma(page)) === inicial) continue;
      const limpio = sanear(id);
      const unico = usados.has(limpio) ? `${limpio}-${i}` : limpio;
      usados.add(unico);
      await captureContent(page, `${base}--${unico}`);
    }
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme} · cáscara (rail + panel + contenido)`, async ({ page }) => {
    await openRoute(page, { group: "estructura", section: "shell" }, theme);
    await expect(page).toHaveScreenshot(`${theme}-shell.png`);
  });
}

for (const route of DARK_ROUTES) {
  test(`dark · ${route.group}/${route.section}`, async ({ page }) => {
    await openRoute(page, route, "dark");
    await captureContent(page, `dark-${route.group}-${route.section}`);
  });
}
