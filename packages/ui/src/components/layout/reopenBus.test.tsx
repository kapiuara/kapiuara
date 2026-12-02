import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppBar } from "./KapiAppBar";
import { KapiAppFrame } from "./KapiAppFrame";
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

/*
 * Lo mismo dentro de `KapiAppFrame`. El marco no trae cabecera propia: la que manda es la que el
 * consumidor pone en `header`, normalmente un `KapiAppBar`. Sin esto el botón quedaba flotando
 * sobre la barra y la app le reservaba un hueco a mano.
 */
describe("reabrir el panel plegado dentro de KapiAppFrame (DOM)", () => {
  const enBarra = () => document.querySelector(".kapi-appbar__leading .kapi-paneltoggle");
  const panel = <KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>;

  it("en celular con KapiAppBar de cabecera, el botón va en la barra y el slot no dibuja el suyo", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();

    const panelId = (document.querySelector(".kapi-ctxslot") as HTMLElement).id;
    expect(enBarra()).not.toBeNull();
    expect(enBarra()).toHaveAttribute("aria-expanded", "false");
    expect(enBarra()).toHaveAttribute("aria-controls", panelId);
    expect(enBarra()).toHaveAccessibleName();
    expect(flotante(), "quedaron dos botones para la misma acción").toBeNull();
  });

  it("el botón de la barra va antes del `leading` propio y abre el panel", () => {
    renderKapi(
      <KapiAppFrame
        header={<KapiAppBar title="Producto" leading={<span data-testid="propio">x</span>} />}
        panel={panel}
      >
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();

    const leading = document.querySelector(".kapi-appbar__leading") as HTMLElement;
    expect(leading.firstElementChild).toHaveClass("kapi-paneltoggle");
    expect(screen.getByTestId("propio")).toBeInTheDocument();
    act(() => (enBarra() as HTMLButtonElement).click());
    expect(document.querySelector(".kapi-ctxslot")).not.toHaveClass("is-collapsed");
    expect(enBarra()).toBeNull();
  });

  it("con barra Y cabecera de página, lo aloja sólo la barra, que no se va con el scroll", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aCelular();

    expect(enBarra()).not.toBeNull();
    expect(enCabecera(), "dos anfitrionas no pueden dibujarlo las dos").toBeNull();
    expect(flotante()).toBeNull();
  });

  it("con KapiPageHeader y sin barra, va en la cabecera de la página", () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera propia</div>} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aCelular();

    expect(enCabecera()).not.toBeNull();
    expect(flotante()).toBeNull();
  });

  it("sin ninguna anfitriona, el slot sigue dibujando el suyo", () => {
    renderKapi(
      <KapiAppFrame header={<div>cabecera propia</div>} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();

    // El marco no dibuja un botón propio: lo que había antes —el flotante del slot— sigue.
    expect(flotante()).not.toBeNull();
    expect(enCascara()).toBeNull();
  });

  it("en escritorio nada cambia: el botón sigue en el riel del panel", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aEscritorio();

    expect(flotante()).not.toBeNull();
    expect(enBarra()).toBeNull();
    expect(enCabecera()).toBeNull();
  });

  it("una KapiAppBar suelta, sin marco, no se ofrece ni cambia", () => {
    renderKapi(<KapiAppBar title="Producto" />);
    aCelular();
    expect(document.querySelector(".kapi-appbar__leading")).toBeNull();
  });
});
