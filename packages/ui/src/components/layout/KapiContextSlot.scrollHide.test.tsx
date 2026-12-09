import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiContextSlot } from "./KapiContextSlot";

/*
 * El flotante de reabrir se esconde mientras se baja leyendo y vuelve al subir. Acá se fija el
 * contrato DOM (la clase `is-scroll-hidden` en el botón, y en qué casos); lo que esa clase hace
 * es CSS y lo mira `src/styles/reopenFab.test.ts`. La decisión, con sus umbrales, la fija
 * `reopenFabLogic.test.ts`.
 */

const flotante = () => document.querySelector(".kapi-ctxslot__reopen") as HTMLElement;
const escondido = () => flotante().classList.contains("is-scroll-hidden");

const aCelular = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

/** jsdom no tiene layout: se le da un recorrido al elemento y se lo mueve a mano. */
const darRecorrido = (el: Element, alto: number, visible: number) => {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: alto });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: visible });
  Object.defineProperty(el, "scrollTop", { configurable: true, writable: true, value: 0 });
};
const scrollear = (el: Element, top: number) =>
  act(() => {
    (el as HTMLElement).scrollTop = top;
    el.dispatchEvent(new Event("scroll"));
  });

const panel = <KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>;

afterEach(() => {
  for (const el of [document.documentElement]) {
    for (const prop of ["scrollHeight", "clientHeight", "scrollTop"]) Reflect.deleteProperty(el, prop);
  }
});

describe("el flotante de reabrir se esconde al bajar y vuelve al subir", () => {
  it("en KapiAppFrame mira el contenido, que es lo que scrollea", async () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera</div>} panel={panel}>
        <p>Una página larga.</p>
      </KapiAppFrame>
    );
    aCelular();
    const contenido = document.querySelector(".kapi-frame__content") as HTMLElement;
    darRecorrido(contenido, 3000, 700);
    expect(escondido()).toBe(false);

    scrollear(contenido, 400);
    await waitFor(() => expect(escondido()).toBe(true));

    scrollear(contenido, 300);
    await waitFor(() => expect(escondido()).toBe(false));
  });

  it("suelto, mira el documento; al final vuelve aunque se siga bajando", async () => {
    renderKapi(panel);
    aCelular();
    const doc = document.documentElement;
    darRecorrido(doc, 2000, 800);

    scrollear(doc, 500);
    await waitFor(() => expect(escondido()).toBe(true));

    scrollear(doc, 1200);
    await waitFor(() => expect(escondido()).toBe(false));
  });

  it("una zona que scrollea por dentro (una tabla que llena la pantalla) también cuenta", async () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera</div>} panel={panel}>
        <div data-testid="tabla">filas</div>
      </KapiAppFrame>
    );
    aCelular();
    const tabla = document.querySelector('[data-testid="tabla"]') as HTMLElement;
    darRecorrido(tabla, 4000, 600);

    // Un solo movimiento, como una rueda de mouse: ya cuenta aunque la zona sea nueva.
    scrollear(tabla, 400);
    await waitFor(() => expect(escondido()).toBe(true));

    scrollear(tabla, 200);
    await waitFor(() => expect(escondido()).toBe(false));
  });

  it("una zona que sólo scrollea de costado no lo mueve", async () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera</div>} panel={panel}>
        <div data-testid="ancha">columnas</div>
      </KapiAppFrame>
    );
    aCelular();
    const ancha = document.querySelector('[data-testid="ancha"]') as HTMLElement;
    darRecorrido(ancha, 300, 300);
    scrollear(ancha, 0);
    scrollear(ancha, 0);
    await new Promise((r) => setTimeout(r, 40));
    expect(escondido()).toBe(false);
  });

  it("con el panel abierto o en escritorio no se esconde nunca", async () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera</div>} panel={panel}>
        <p>Una página larga.</p>
      </KapiAppFrame>
    );
    aEscritorio();
    const contenido = document.querySelector(".kapi-frame__content") as HTMLElement;
    darRecorrido(contenido, 3000, 700);
    scrollear(contenido, 400);
    await new Promise((r) => setTimeout(r, 40));
    expect(escondido()).toBe(false);
  });

  it("al volver a escritorio se le quita la clase", async () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera</div>} panel={panel}>
        <p>Una página larga.</p>
      </KapiAppFrame>
    );
    aCelular();
    const contenido = document.querySelector(".kapi-frame__content") as HTMLElement;
    darRecorrido(contenido, 3000, 700);
    scrollear(contenido, 400);
    await waitFor(() => expect(escondido()).toBe(true));

    aEscritorio();
    expect(escondido()).toBe(false);
  });
});
