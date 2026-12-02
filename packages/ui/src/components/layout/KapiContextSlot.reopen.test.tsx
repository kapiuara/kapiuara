import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiAppBar } from "./KapiAppBar";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiPageHeader } from "./KapiPageHeader";
import { KapiShell } from "./KapiShell";

/*
 * Reabrir el panel plegado en celular: UN botón flotante, el del propio slot, en el mismo lugar en
 * toda app (abajo al inicio, encima de la barra inferior). Ninguna cabecera lo aloja y la cáscara
 * no reserva una fila arriba para él.
 *
 * Lo que no se prueba acá: dónde queda y que no tape la última línea. Eso es CSS y jsdom no aplica
 * estilos; lo mira `src/styles/reopenFab.test.ts` en la fuente y las baselines de celular.
 */

const botones = () => document.querySelectorAll('button[aria-label="Desplegar panel"]');
const flotante = () => document.querySelector(".kapi-ctxslot__reopen");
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

describe("reabrir el panel plegado en celular: siempre el flotante del slot", () => {
  for (const [nombre, arbol] of Object.entries(contenedores)) {
    it(`${nombre}: un solo botón, el flotante del slot, con aria-expanded y aria-controls`, async () => {
      const { container } = renderKapi(arbol);
      aCelular();

      expect(botones(), "tiene que haber exactamente un botón de reabrir").toHaveLength(1);
      const boton = flotante();
      expect(boton, "el botón es el flotante del slot").not.toBeNull();
      expect(boton).toBe(botones()[0]);
      expect(boton).toHaveAttribute("aria-expanded", "false");
      expect(boton).toHaveAttribute("aria-controls", slotEl().id);
      expect(slotEl().id).not.toBe("");
      expect(await axe(container)).toHaveNoViolations();
    });
  }

  it("ninguna cabecera ni la cáscara lo alojan ni le reservan lugar", () => {
    renderKapi(
      <KapiShell panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiShell>
    );
    aCelular();

    expect(document.querySelector(".kapi-pageheader .kapi-paneltoggle")).toBeNull();
    expect(document.querySelector(".kapi-content > .kapi-paneltoggle")).toBeNull();
    expect(document.querySelector(".kapi-pageheader__reopen")).toBeNull();
    expect(document.querySelector(".kapi-content__reopen")).toBeNull();
  });

  it("la KapiAppBar del marco no lo aloja: sin `leading` propio no dibuja la zona", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();

    expect(document.querySelector(".kapi-appbar .kapi-paneltoggle")).toBeNull();
    expect(document.querySelector(".kapi-appbar__leading")).toBeNull();
  });

  it("tocarlo abre el panel", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <p>Una página.</p>
      </KapiAppFrame>
    );
    aCelular();
    expect(slotEl()).toHaveClass("is-collapsed");

    act(() => (flotante() as HTMLButtonElement).click());

    expect(slotEl()).not.toHaveClass("is-collapsed");
    expect(flotante()).toHaveAttribute("aria-expanded", "true");
  });

  it('con side="right" sigue siendo el flotante del propio slot', () => {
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
    expect(document.querySelector(".kapi-ctxslot--right > .kapi-ctxslot__reopen")).not.toBeNull();
  });
});

describe("reabrir el panel plegado en escritorio: sin cambios", () => {
  it("el botón sigue dentro del riel del panel y no aparece en las cabeceras", () => {
    renderKapi(
      <KapiAppFrame header={<KapiAppBar title="Producto" />} panel={panel}>
        <KapiPageHeader title="Una página" />
      </KapiAppFrame>
    );
    aEscritorio();

    expect(slotEl().querySelector(":scope > .kapi-ctxslot__reopen")).not.toBeNull();
    expect(botones()).toHaveLength(1);
    expect(document.querySelector(".kapi-appbar .kapi-paneltoggle")).toBeNull();
    expect(document.querySelector(".kapi-pageheader .kapi-paneltoggle")).toBeNull();
  });
});
