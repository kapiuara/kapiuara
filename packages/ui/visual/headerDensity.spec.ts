import { expect, test } from "@playwright/test";
import { openRoute } from "./openRoute";

/**
 * El espaciador del `KapiPageHeader` colapsable sostiene un invariante: el alto del header más su
 * reserva es SIEMPRE el alto expandido. Si no cierra, el contenido de abajo salta al colapsar.
 *
 * Desde que la densidad mueve el relleno vertical de la banda, el alto expandido depende de la
 * densidad, y eso casi rompe el invariante en silencio: el `ResizeObserver` del componente ignora
 * el alto a propósito (el padding transiciona y reaccionar al alto dispararía en cada frame), así
 * que un cambio de densidad movía el alto sin que nada volviera a medir. Medido en Chromium antes
 * del arreglo: `compact` se pasaba 8px y `comfortable` quedaba 8px corto.
 *
 * Va acá y no en vitest porque **jsdom no aplica layout**: todos los altos son 0 y la aserción
 * pasaría sin medir nada. Este es el único lugar del pipeline que corre en un navegador de verdad.
 */
const DENSIDADES = ["compact", null, "comfortable"] as const;

test("el espaciador del header cierra en las tres densidades", async ({ page }) => {
  const altos: number[] = [];

  for (const densidad of DENSIDADES) {
    await openRoute(page, { group: "estructura", section: "header-colapsable" }, "light");
    /* Recarga obligatoria entre densidades: las tres iteraciones abren LA MISMA ruta, y un `goto`
       que sólo cambia el hash no recarga una SPA. Sin esto, la segunda arranca con el scroll al
       fondo que dejó la primera, mide un header YA colapsado como si fuera el expandido, y el
       invariante falla por un motivo que no tiene nada que ver con lo que el test mira. Pasó. */
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    await page.evaluate((d) => {
      const raiz = document.querySelector(".kapi");
      if (d === null) raiz?.removeAttribute("data-density");
      else raiz?.setAttribute("data-density", d);
    }, densidad);
    // Un respiro para que el observador de densidad vuelva a medir antes de leer el expandido.
    await page.waitForTimeout(150);

    const medida = await page.evaluate(async () => {
      const header = document.querySelector(".kapi-pageheader--sticky");
      if (!header) throw new Error("la ruta dejó de tener un header fijo: revisá el demo");
      if (header.classList.contains("kapi-pageheader--collapsed"))
        throw new Error(
          "el header ya estaba colapsado antes de medir el expandido: la ruta se abrió con scroll previo"
        );
      const expandido = header.getBoundingClientRect().height;
      let scroller = header.parentElement;
      while (scroller && scroller.scrollHeight <= scroller.clientHeight + 4)
        scroller = scroller.parentElement;
      if (!scroller) throw new Error("no hay nada que scrollee alrededor del header");
      scroller.scrollTop = scroller.scrollHeight;
      await new Promise((listo) => setTimeout(listo, 400));
      const ahora = document.querySelector(".kapi-pageheader--sticky") as HTMLElement;
      return {
        expandido,
        colapsado: ahora.getBoundingClientRect().height,
        reserva: parseFloat(getComputedStyle(ahora).getPropertyValue("--kapi-pageheader-reserve")) || 0,
        colapso: ahora.classList.contains("kapi-pageheader--collapsed")
      };
    });

    expect(medida.colapso, `con densidad ${densidad ?? "default"} el header no llegó a colapsar`).toBe(true);
    expect(
      Math.abs(medida.colapsado + medida.reserva - medida.expandido),
      `con densidad ${densidad ?? "default"}: ${medida.colapsado} + ${medida.reserva} != ${medida.expandido}`
    ).toBeLessThanOrEqual(1);
    altos.push(Math.round(medida.expandido));
  }

  /* El control, y es la mitad que importa: sin esto el test pasa en verde aunque la densidad deje
     de mover el relleno —tres altos iguales cierran el invariante igual de bien—, y entonces estaría
     certificando que no se rompió algo que ya no existe. Tiene que ser compact < default < comfortable. */
  expect(altos[0], `los tres altos fueron ${altos.join(", ")}: la densidad no mueve el relleno`).toBeLessThan(
    altos[1] as number
  );
  expect(altos[1] as number).toBeLessThan(altos[2] as number);
});
