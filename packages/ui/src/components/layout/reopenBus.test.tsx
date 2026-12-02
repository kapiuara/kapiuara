import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiPageHeader } from "./KapiPageHeader";
import { KapiShell } from "./KapiShell";

/*
 * Quién dibuja el botón de reabrir el panel plegado.
 *
 * Es la parte frágil del arreglo: `KapiContextSlot` y `KapiPageHeader` no se contienen —son ramas
 * hermanas de `KapiShell`— así que se coordinan por un bus, y una coordinación entre hermanos se
 * rompe en silencio. Si el slot deja de ceder, vuelven DOS botones; si cede y nadie lo aloja, no
 * queda NINGUNA forma de reabrir el panel, que es peor que el defecto original.
 *
 * Lo que no se prueba acá: que no tape texto. Eso es geometría y jsdom no hace layout; lo cubren
 * las baselines de celular.
 */

const flotante = () => document.querySelector(".kapi-ctxslot__reopen");
const enCabecera = () => document.querySelector(".kapi-pageheader__reopen");
const enCascara = () => document.querySelector(".kapi-content__reopen");

const aCelular = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

const conCabecera = (
  <KapiShell panel={<KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>}>
    <KapiPageHeader title="Una página" />
  </KapiShell>
);

const sinCabecera = (
  <KapiShell panel={<KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>}>
    <p>Una página sin cabecera.</p>
  </KapiShell>
);

describe("reabrir el panel plegado (DOM)", () => {
  it("en celular con cabecera, el botón va en la cabecera y el slot no dibuja el suyo", () => {
    renderKapi(conCabecera);
    aCelular();

    expect(enCabecera()).not.toBeNull();
    expect(flotante(), "quedaron dos botones para la misma acción").toBeNull();
    expect(enCascara(), "lo alojó la cabecera: la cáscara no tiene que duplicarlo").toBeNull();
  });

  it("el botón alojado anuncia el panel que controla, igual que el del slot", () => {
    const { unmount } = renderKapi(conCabecera);
    aCelular();
    const panelId = (document.querySelector(".kapi-ctxslot") as HTMLElement).id;
    expect(panelId).not.toBe("");
    expect(enCabecera()).toHaveAttribute("aria-expanded", "false");
    expect(enCabecera()).toHaveAttribute("aria-controls", panelId);
    unmount();

    renderKapi(sinCabecera);
    aCelular();
    const idSinCabecera = (document.querySelector(".kapi-ctxslot") as HTMLElement).id;
    expect(enCascara()).toHaveAttribute("aria-expanded", "false");
    expect(enCascara()).toHaveAttribute("aria-controls", idSinCabecera);
  });

  it("en celular sin cabecera, lo aloja la cáscara en el flujo del contenido", () => {
    renderKapi(sinCabecera);
    aCelular();

    expect(enCascara()).not.toBeNull();
    expect(flotante()).toBeNull();
  });

  it("en escritorio no se cede: el panel plegado queda como riel y el botón vive adentro", () => {
    renderKapi(conCabecera);
    aEscritorio();

    // En escritorio el panel plegado sigue ocupando 44px, así que el botón no tapa nada y no hay
    // motivo para moverlo. Cederlo ahí sería un cambio visual sin ninguna ganancia.
    expect(flotante()).not.toBeNull();
    expect(enCabecera()).toBeNull();
    expect(enCascara()).toBeNull();
  });

  it("el botón que se dibuja abre el panel", () => {
    renderKapi(conCabecera);
    aCelular();

    const boton = enCabecera() as HTMLButtonElement;
    act(() => boton.click());

    expect(document.querySelector(".kapi-ctxslot")).not.toHaveClass("is-collapsed");
    // Abierto ya no hay nada que reabrir: el botón se va solo.
    expect(enCabecera()).toBeNull();
  });

  it("sin cáscara alrededor, el slot sigue dibujando el suyo", () => {
    renderKapi(<KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>);
    aCelular();

    // Degradación correcta: más vale un botón que tapa que ningún modo de reabrir el panel.
    expect(flotante()).not.toBeNull();
  });

  it("el panel abierto no deja un botón de reabrir colgado", () => {
    renderKapi(conCabecera);
    aEscritorio();

    expect(screen.queryByText("contenido del panel")).not.toBeNull();
    expect(enCabecera()).toBeNull();
  });
});
