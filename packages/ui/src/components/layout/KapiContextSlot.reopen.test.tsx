import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelItem, KapiPanelList } from "./KapiPanelParts";
import { KapiAppBar } from "./KapiAppBar";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiPageHeader } from "./KapiPageHeader";
import { KapiShell } from "./KapiShell";

/*
 * Reabrir el panel plegado en celular: UNA fila en el flujo, arriba del contenido, con el título del
 * panel y la sección actual («Filtros · Vencidos»). Antes era un flotante abajo al inicio, y tapaba
 * el comienzo de las etiquetas de las tarjetas que pasaban por debajo; antes todavía, un flotante
 * arriba que tapaba el título. Lo que tapaba era FLOTAR: una fila en el flujo no puede tapar nada,
 * y nombrar la sección actual además orienta. El drawer no cambia: la fila va FUERA de él (hermana
 * de la raíz del slot), así el drawer conserva su animación.
 *
 * Lo que no se prueba acá: que quede arriba y no flote. Eso es CSS (jsdom no aplica estilos); lo
 * mira `src/styles/reopenFab.test.ts` en la fuente, y las baselines de celular.
 */

const botones = () => document.querySelectorAll("button.kapi-ctxslot__bar, button.kapi-ctxslot__reopen");
const fila = () => document.querySelector<HTMLButtonElement>(".kapi-ctxslot__bar");
const slotEl = () => document.querySelector(".kapi-ctxslot") as HTMLElement;

const aCelular = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

const panel = <KapiContextSlot title="Filtros">contenido del panel</KapiContextSlot>;

const contenedores = {
  "KapiShell con KapiPageHeader": (
    <KapiShell panel={panel}>
      <KapiPageHeader title="Una página" />
    </KapiShell>
  ),
  "KapiShell sin cabecera": (
    <KapiShell panel={panel}>
      <p>Una página sin cabecera.</p>
    </KapiShell>
  ),
  "KapiAppFrame con KapiAppBar y KapiPageHeader": (
    <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
      <KapiPageHeader title="Una página" />
    </KapiAppFrame>
  ),
  "KapiAppFrame sin cabeceras": (
    <KapiAppFrame header={<div>cabecera propia</div>} panel={panel}>
      <p>Una página.</p>
    </KapiAppFrame>
  ),
  "slot suelto": panel
};

describe("reabrir el panel plegado en celular: una fila en el flujo, fuera del drawer", () => {
  for (const [nombre, arbol] of Object.entries(contenedores)) {
    it(`${nombre}: un solo control, la fila, con el título en su nombre, aria-expanded y aria-controls`, async () => {
      const { container } = renderKapi(arbol);
      aCelular();

      expect(botones(), "tiene que haber exactamente un control de reabrir").toHaveLength(1);
      const boton = fila();
      expect(boton, "el control es la fila").not.toBeNull();
      expect(boton).toHaveAccessibleName(/Filtros/);
      expect(boton).toHaveAccessibleName(/Desplegar panel/);
      expect(boton).toHaveAttribute("aria-expanded", "false");
      expect(boton).toHaveAttribute("aria-controls", slotEl().id);
      expect(slotEl().id).not.toBe("");
      expect(await axe(container)).toHaveNoViolations();
    });
  }

  it("va fuera del drawer: no es descendiente de la raíz del slot, que no se movió", () => {
    renderKapi(<KapiShell panel={panel}>x</KapiShell>);
    aCelular();
    expect(slotEl().contains(fila())).toBe(false);
    expect(slotEl().querySelector(".kapi-ctxslot__reopen")).toBeNull();
    // El drawer sigue siendo el mismo nodo de siempre, con sus clases de plegado.
    expect(slotEl()).toHaveClass("kapi-ctxslot", "is-collapsed");
  });

  it("en KapiShell y KapiAppFrame queda antes del contenido en el orden del documento (y de Tab)", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();
    const main = document.querySelector("main") as HTMLElement;
    expect(fila()!.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("nombra la sección actual: el ítem con aria-current, después del título", () => {
    renderKapi(
      <KapiShell
        panel={
          <KapiContextSlot title="Campus">
            <KapiPanelList>
              <KapiPanelItem>Sedes</KapiPanelItem>
              <KapiPanelItem active>Vínculos de mesas</KapiPanelItem>
            </KapiPanelList>
          </KapiContextSlot>
        }
      >
        x
      </KapiShell>
    );
    aCelular();
    expect(fila()).toHaveTextContent("Campus · Vínculos de mesas");
    expect(fila()).toHaveAccessibleName(/^Campus · Vínculos de mesas/);
  });

  it("si la sección se llama como el panel, la nombra una sola vez", () => {
    renderKapi(
      <KapiShell
        panel={
          <KapiContextSlot title="Personas">
            <KapiPanelList>
              <KapiPanelItem active>Personas</KapiPanelItem>
              <KapiPanelItem>Inscripciones</KapiPanelItem>
            </KapiPanelList>
          </KapiContextSlot>
        }
      >
        x
      </KapiShell>
    );
    aCelular();
    expect(fila()).not.toHaveTextContent("·");
    expect(fila()).toHaveAccessibleName(/^Personas\s*\(/);
  });

  it("sin ítem activo muestra sólo el título", () => {
    renderKapi(panel);
    aCelular();
    expect(fila()).toHaveTextContent(/^Filtros/);
    expect(fila()).not.toHaveTextContent("·");
  });

  it("tocarla abre el panel, y sigue en su lugar con aria-expanded=true", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();
    expect(slotEl()).toHaveClass("is-collapsed");

    act(() => fila()!.click());

    expect(slotEl()).not.toHaveClass("is-collapsed");
    expect(fila()).toHaveAttribute("aria-expanded", "true");
  });

  it('con side="right" también es la fila, fuera del slot', () => {
    renderKapi(
      <KapiShell
        panelRight={
          <KapiContextSlot side="right" title="Detalle" aria-label="Detalle">
            x
          </KapiContextSlot>
        }
      >
        <KapiPageHeader title="Una página" />
      </KapiShell>
    );
    aCelular();

    expect(botones()).toHaveLength(1);
    expect(fila()).toHaveAccessibleName(/Detalle/);
    expect(slotEl().contains(fila())).toBe(false);
  });

  it("ninguna cabecera lo aloja", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aCelular();

    expect(document.querySelector(".kapi-appbar .kapi-ctxslot__bar")).toBeNull();
    expect(document.querySelector(".kapi-pageheader .kapi-ctxslot__bar")).toBeNull();
    expect(document.querySelector(".kapi-appbar__leading")).toBeNull();
  });
});

describe("reabrir el panel plegado en escritorio: sin cambios", () => {
  it("el botón sigue dentro del riel del panel, y no hay fila", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aEscritorio();

    expect(slotEl().querySelector(":scope > .kapi-ctxslot__reopen")).not.toBeNull();
    expect(botones()).toHaveLength(1);
    expect(fila()).toBeNull();
    expect(document.querySelector(".kapi-appbar .kapi-paneltoggle")).toBeNull();
    expect(document.querySelector(".kapi-pageheader .kapi-paneltoggle")).toBeNull();
  });
});
