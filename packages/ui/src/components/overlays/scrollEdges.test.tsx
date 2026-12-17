import { act, fireEvent, screen } from "@testing-library/react";
import { useRef, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCommandPalette } from "./KapiCommandPalette";
import { KapiContextMenu } from "./KapiContextMenu";
import { KapiMenuButton } from "./KapiMenuButton";
import { KapiModal } from "./KapiModal";
import { KapiOffcanvas } from "./KapiOffcanvas";
import { KapiPopover } from "./KapiPopover";

/*
 * La señal de "sigue más abajo" de los seis overlays que scrollean su cuerpo. jsdom no tiene layout:
 * `clientHeight`/`scrollHeight` valen 0 y `scrollTop` no se mueve solo, así que se simula la geometría
 * con getters en el prototipo (valen ya en la primera medición, que es sincrónica en el layout effect),
 * sólo para los elementos que scrollean. Lo que esto NO prueba es que el degradé o la máscara se vean
 * bien: eso lo cubren las capturas del demo y el gate de contraste, en Chromium.
 */
const SCROLLERS = ".kapi-offc__body, .kapi-modal__body, .kapi-popover, .kapi-cmdk__list, [role='menu']";
const isScroller = (el: Element) => el.matches(SCROLLERS);

type Geo = { clientHeight: number; scrollHeight: number };
let geo: Geo;
const tops = new WeakMap<Element, number>();

beforeEach(() => {
  geo = { clientHeight: 100, scrollHeight: 500 };
  for (const key of ["clientHeight", "scrollHeight"] as const) {
    Object.defineProperty(HTMLElement.prototype, key, {
      configurable: true,
      get(this: HTMLElement) {
        return isScroller(this) ? geo[key] : 0;
      }
    });
  }
  Object.defineProperty(HTMLElement.prototype, "scrollTop", {
    configurable: true,
    get(this: HTMLElement) {
      return tops.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      tops.set(this, value);
    }
  });
});
afterEach(() => {
  // Restaura los getters de jsdom (todo en 0).
  for (const key of ["clientHeight", "scrollHeight", "scrollTop"]) {
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0, set: () => {} });
  }
});

const Popover = () => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} type="button">
        Ancla
      </button>
      <KapiPopover open aria-label="Filtros" anchorRef={anchorRef} onClose={() => {}}>
        <p>Contenido largo</p>
      </KapiPopover>
    </>
  );
};

const ITEMS = [{ label: "Editar" }, { label: "Duplicar" }, { label: "Eliminar" }];

type Case = { name: string; ui: () => ReactElement; scroller: () => HTMLElement; open?: () => Promise<void> };

const CASES: Case[] = [
  {
    name: "KapiOffcanvas",
    ui: () => (
      <KapiOffcanvas open title="Filtros" onClose={() => {}}>
        <p>Contenido largo</p>
      </KapiOffcanvas>
    ),
    scroller: () => document.querySelector<HTMLElement>(".kapi-offc__body")!
  },
  {
    name: "KapiModal",
    ui: () => (
      <KapiModal open title="Detalle" onClose={() => {}}>
        <p>Contenido largo</p>
      </KapiModal>
    ),
    scroller: () => document.querySelector<HTMLElement>(".kapi-modal__body")!
  },
  {
    name: "KapiModal de pantalla completa",
    ui: () => (
      <KapiModal open size="full" title="Detalle" onClose={() => {}}>
        <p>Contenido largo</p>
      </KapiModal>
    ),
    scroller: () => document.querySelector<HTMLElement>(".kapi-modal__body")!
  },
  {
    name: "KapiPopover",
    ui: () => <Popover />,
    scroller: () => document.querySelector<HTMLElement>(".kapi-popover")!
  },
  {
    name: "KapiCommandPalette",
    ui: () => (
      <KapiCommandPalette
        open
        onClose={() => {}}
        groups={[{ id: "g", label: "Ir a", commands: [{ id: "a", label: "Alumnos", onSelect: () => {} }] }]}
      />
    ),
    scroller: () => screen.getByRole("listbox")
  },
  {
    name: "KapiContextMenu",
    ui: () => <KapiContextMenu open x={40} y={60} items={ITEMS} onClose={() => {}} />,
    scroller: () => screen.getByRole("menu")
  },
  {
    name: "KapiMenuButton",
    ui: () => <KapiMenuButton label="Acciones" items={ITEMS} />,
    scroller: () => screen.getByRole("menu"),
    open: async () => {
      fireEvent.click(screen.getByRole("button", { name: "Acciones" }));
    }
  }
];

/** Mueve el scroll como el navegador (propiedad + evento) y espera el frame del recálculo. */
const scrollTo = async (el: HTMLElement, top: number) => {
  el.scrollTop = top;
  await act(async () => {
    fireEvent.scroll(el);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
};

describe.each(CASES)("bordes de scroll: $name", ({ ui, scroller, open }) => {
  const mount = async () => {
    const utils = renderKapi(ui());
    await open?.();
    return utils;
  };

  it("con contenido que desborda marca sólo el borde final", async () => {
    await mount();
    const el = scroller();
    expect(el).toHaveAttribute("data-edge-end");
    expect(el).not.toHaveAttribute("data-edge-start");
  });

  it("al scrollear al fondo pasa a marcar sólo el borde inicial", async () => {
    await mount();
    const el = scroller();
    await scrollTo(el, 250);
    expect(el).toHaveAttribute("data-edge-start");
    expect(el).toHaveAttribute("data-edge-end");
    await scrollTo(el, 400);
    expect(el).toHaveAttribute("data-edge-start");
    expect(el).not.toHaveAttribute("data-edge-end");
  });

  it("sin desborde no marca ningún borde", async () => {
    geo.scrollHeight = 100;
    await mount();
    const el = scroller();
    expect(el).not.toHaveAttribute("data-edge-start");
    expect(el).not.toHaveAttribute("data-edge-end");
  });

  it("no tiene violaciones de accesibilidad con la señal puesta", async () => {
    const { container } = await mount();
    expect(scroller()).toHaveAttribute("data-edge-end");
    expect(await axe(container)).toHaveNoViolations();
  });
});

/**
 * Sólo el modal y el offcanvas: su cuerpo lo llena el consumidor y puede ser SÓLO TEXTO. Los menús
 * y la paleta siempre traen ítems enfocables, y el popover recibe el foco al abrirse, así que el
 * teclado ya llega a los cuatro sin ayuda.
 */
const CUERPOS_LIBRES = CASES.filter((c) => c.name.startsWith("KapiModal") || c.name === "KapiOffcanvas");

describe.each(CUERPOS_LIBRES)("teclado en el cuerpo de $name", ({ ui, scroller, open }) => {
  const mount = async () => {
    const utils = renderKapi(ui());
    await open?.();
    return utils;
  };

  it("es alcanzable con el teclado, y sólo cuando scrollea de verdad", async () => {
    // Una región que scrollea sin nada enfocable adentro no la puede recorrer un teclado, y axe lo
    // marca como serio (`scrollable-region-focusable`). La librería ya lo resuelve así en
    // `KapiTable` y en `KapiScrollArea`. Sin este test el arreglo se puede ir en silencio, porque
    // el gate de accesibilidad del demo NO lo cazaría: ahí el cuerpo casi siempre tiene un botón,
    // y el caso que falla es justamente el del cuerpo con sólo texto.
    geo.scrollHeight = 100;
    const sinDesborde = await mount();
    expect(scroller()).not.toHaveAttribute("tabindex");
    sinDesborde.unmount();

    geo.scrollHeight = 500;
    await mount();
    expect(scroller()).toHaveAttribute("tabindex", "0");
  });
});

describe("la señal usa el fade compartido o el degradé sin máscara, según la caja", () => {
  it.each([
    ["KapiOffcanvas", ".kapi-offc__body", "kapi-fade-y"],
    ["KapiModal", ".kapi-modal__body", "kapi-fade-y"],
    ["KapiCommandPalette", ".kapi-cmdk__list", "kapi-fade-y"],
    ["KapiPopover", ".kapi-popover", "kapi-shade-y"],
    ["menú", "[role='menu']", "kapi-shade-y"]
  ])("%s", async (name, selector, cls) => {
    const c = CASES.find((k) => k.name.startsWith(name === "menú" ? "KapiContextMenu" : name))!;
    renderKapi(c.ui());
    expect(document.querySelector(selector)).toHaveClass(cls);
  });
});
