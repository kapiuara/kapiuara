import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextSlot } from "./KapiContextSlot";

const slot = () => document.querySelector(".kapi-ctxslot")!;
// Las dos queries juntas, porque juntas van en la realidad: `(max-width: 768px)` está CONTENIDA
// en `(max-width: 1024px)`, así que a 390px matchean las dos. Declarar sólo la de celular modela
// un ancho que no existe —celular que no es angosto— y hace pasar o fallar tests por un estado
// imposible.
const toMobile = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const toDesktop = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

describe("KapiContextSlot breakpoint (DOM)", () => {
  it("montado directo en escritorio angosto arranca plegado, sin esperar un cruce", () => {
    // El caso que se rompió: `openOnZoneCross` sólo actúa en el CRUCE de franja, así que alguien
    // que ABRE la página ya en 834px nunca cruza nada. El estado inicial tiene que mirar la query
    // angosta por su cuenta. Medido con el defecto puesto: contenido en 484px en vez de 698.
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: true }));
    renderKapi(<KapiContextSlot title="Filtros">contenido</KapiContextSlot>);
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("montado en una ventana ancha arranca abierto", () => {
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));
    renderKapi(<KapiContextSlot title="Filtros">contenido</KapiContextSlot>);
    expect(slot()).not.toHaveClass("is-collapsed");
  });

  it("no controlado: pasar a móvil cierra el drawer y volver a desktop lo reabre", () => {
    renderKapi(<KapiContextSlot title="Filtros" />);
    expect(slot()).not.toHaveClass("is-collapsed");
    toMobile();
    expect(slot()).toHaveClass("is-collapsed");
    toDesktop();
    expect(slot()).not.toHaveClass("is-collapsed");
  });

  it("no controlado: si estaba plegado en desktop, al volver sigue plegado", async () => {
    const { user } = renderKapi(<KapiContextSlot title="Filtros" />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(slot()).toHaveClass("is-collapsed");
    toMobile();
    toDesktop();
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("arranca cerrado si se monta en móvil", () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true });
    renderKapi(<KapiContextSlot title="Filtros" />);
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("controlado: avisa el cierre en móvil y la restauración en desktop", () => {
    const onOpenChange = vi.fn();
    const Owner = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiContextSlot
          title="Filtros"
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
        />
      );
    };
    renderKapi(<Owner />);
    toMobile();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(slot()).toHaveClass("is-collapsed");
    toDesktop();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(slot()).not.toHaveClass("is-collapsed");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });
});

describe("KapiContextSlot resizable (DOM)", () => {
  const handle = () => screen.getByRole("separator", { name: "Redimensionar panel" });
  const widthVar = () => (slot() as HTMLElement).style.getPropertyValue("--kapi-ctxslot-w");

  it("sin resizable no hay separador ni ancho en línea", () => {
    renderKapi(<KapiContextSlot title="Filtros" />);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(widthVar()).toBe("");
  });

  it("con resizable el separador expone sus valores ARIA", () => {
    renderKapi(
      <KapiContextSlot title="Filtros" resizable defaultWidth={300} minWidth={220} maxWidth={400} />
    );
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    expect(handle()).toHaveAttribute("aria-valuemin", "220");
    expect(handle()).toHaveAttribute("aria-valuemax", "400");
    expect(handle()).toHaveAttribute("aria-valuenow", "300");
    expect(widthVar()).toBe("300px");
  });

  /* Lo encontró un portal real: el separador iba ANTES del panel en el DOM, así que era la primera
     parada del Tab de toda la página, antes que la navegación que el panel contiene. */
  it("el separador va después del contenido del panel en el orden del tab", async () => {
    const { user } = renderKapi(
      <KapiContextSlot title="Filtros" resizable>
        <a href="#uno">Uno</a>
      </KapiContextSlot>
    );
    await user.tab();
    expect(document.activeElement).not.toBe(handle());
    const tabbables = [...slot().querySelectorAll<HTMLElement>('a[href], button, [tabindex="0"]')].filter(
      (el) => !el.closest("[inert]")
    );
    expect(tabbables.indexOf(handle())).toBeGreaterThan(
      tabbables.indexOf(screen.getByRole("link", { name: "Uno" }))
    );
  });

  it("las flechas cambian el ancho y acotan en el mínimo y en el máximo", async () => {
    const { user } = renderKapi(
      <KapiContextSlot title="Filtros" resizable defaultWidth={300} minWidth={284} maxWidth={316} />
    );
    handle().focus();
    await user.keyboard("{ArrowRight}");
    expect(handle()).toHaveAttribute("aria-valuenow", "316");
    await user.keyboard("{ArrowRight}");
    expect(handle()).toHaveAttribute("aria-valuenow", "316");
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(handle()).toHaveAttribute("aria-valuenow", "284");
    expect(widthVar()).toBe("284px");
  });

  it("side=right invierte las flechas", async () => {
    const { user } = renderKapi(
      <KapiContextSlot title="Detalle" side="right" resizable defaultWidth={300} />
    );
    handle().focus();
    await user.keyboard("{ArrowLeft}");
    expect(handle()).toHaveAttribute("aria-valuenow", "316");
  });

  it("controlado: width manda y onWidthChange avisa sin mover el ancho", async () => {
    const onWidthChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextSlot title="Filtros" resizable width={300} onWidthChange={onWidthChange} />
    );
    handle().focus();
    await user.keyboard("{ArrowRight}");
    expect(onWidthChange).toHaveBeenCalledWith(316);
    expect(handle()).toHaveAttribute("aria-valuenow", "300");
    expect(widthVar()).toBe("300px");
  });

  it("un width fuera de rango se acota", () => {
    renderKapi(<KapiContextSlot title="Filtros" resizable width={900} />);
    expect(handle()).toHaveAttribute("aria-valuenow", "420");
  });

  it("el arrastre con el puntero cambia el ancho y apaga la transición con is-resizing", () => {
    const onWidthChange = vi.fn();
    renderKapi(
      <KapiContextSlot title="Filtros" resizable defaultWidth={300} onWidthChange={onWidthChange} />
    );
    const el = handle();
    el.setPointerCapture = vi.fn();
    el.hasPointerCapture = vi.fn(() => true);
    el.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(el, { button: 0, clientX: 300, pointerId: 1 });
    expect(slot()).toHaveClass("is-resizing");
    fireEvent.pointerMove(el, { clientX: 340, pointerId: 1 });
    expect(onWidthChange).toHaveBeenLastCalledWith(340);
    fireEvent.pointerMove(el, { clientX: 900, pointerId: 1 });
    expect(onWidthChange).toHaveBeenLastCalledWith(420);
    fireEvent.pointerUp(el, { pointerId: 1 });
    expect(slot()).not.toHaveClass("is-resizing");
  });

  it("plegado o en móvil no hay separador", async () => {
    const { user } = renderKapi(<KapiContextSlot title="Filtros" resizable />);
    expect(screen.getByRole("separator")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(screen.queryByRole("separator")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Desplegar panel" }));
    toMobile();
    toDesktop();
    expect(screen.getByRole("separator")).toBeInTheDocument();
    toMobile();
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(<KapiContextSlot title="Filtros" resizable />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiContextSlot collapsedMode (DOM)", () => {
  // En celular reabre la fila (`Filtros (Desplegar panel)`); en escritorio, el botón del riel.
  const reopen = () => screen.queryByRole("button", { name: /Desplegar panel/ });

  it("none plegado no deja botón de reabrir ni tira, y se reabre desde afuera", async () => {
    const Owner = () => {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Mostrar resumen
          </button>
          <KapiContextSlot title="Resumen" collapsedMode="none" open={open} onOpenChange={setOpen} />
        </>
      );
    };
    const { user } = renderKapi(<Owner />);
    expect(reopen()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(slot()).toHaveClass("is-collapsed", "is-gone");
    expect(slot()).not.toHaveClass("is-mini");
    expect(reopen()).toBeNull();
    expect(slot().querySelector(".kapi-ctxslot__reopen")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Mostrar resumen" }));
    expect(slot()).not.toHaveClass("is-collapsed");
    expect(slot()).not.toHaveClass("is-gone");
  });

  it("hidden (default) plegado sigue dejando el botón de reabrir", async () => {
    const { user } = renderKapi(<KapiContextSlot title="Filtros" />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(slot()).not.toHaveClass("is-gone");
    expect(reopen()).toBeInTheDocument();
  });

  it("en móvil none no aplica: el drawer conserva su botón de abrir", () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true });
    renderKapi(<KapiContextSlot title="Filtros" collapsedMode="none" />);
    expect(slot()).toHaveClass("is-collapsed");
    expect(slot()).not.toHaveClass("is-gone");
    expect(reopen()).toBeInTheDocument();
  });

  it("none plegado no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiContextSlot title="Filtros" collapsedMode="none" defaultOpen={false} />
    );
    expect(slot()).toHaveClass("is-gone");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiContextSlot · el landmark se llama como lo que se ve", () => {
  it("toma su propio título como nombre accesible, no una constante", () => {
    renderKapi(<KapiContextSlot title="Secciones">x</KapiContextSlot>);
    // Antes caía siempre en "Panel contextual": quien usa lector oía una cosa y quien ve leía
    // otra. Va por `aria-labelledby` al mismo nodo del título, así no pueden desincronizarse.
    expect(screen.getByRole("complementary", { name: "Secciones" })).toBeInTheDocument();
  });

  it("dos paneles con títulos distintos son dos landmarks DISTINGUIBLES", () => {
    renderKapi(
      <>
        <KapiContextSlot title="Secciones">a</KapiContextSlot>
        <KapiContextSlot title="En esta página" side="right">
          b
        </KapiContextSlot>
      </>
    );
    // Con el nombre fijo los dos se llamaban igual y `axe` lo marcaba con `landmark-unique`.
    expect(screen.getByRole("complementary", { name: "Secciones" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "En esta página" })).toBeInTheDocument();
  });

  it("un `aria-label` explícito sigue ganando sobre el título", () => {
    renderKapi(
      <KapiContextSlot title="Secciones" aria-label="Navegación del sitio">
        x
      </KapiContextSlot>
    );
    expect(screen.getByRole("complementary", { name: "Navegación del sitio" })).toBeInTheDocument();
  });
});

describe("KapiContextSlot · Escape cierra el drawer móvil", () => {
  it("en celular, con el drawer abierto, Escape lo pliega por el mismo camino que el backdrop", async () => {
    toMobile();
    const onOpenChange = vi.fn();
    const { user } = renderKapi(
      <KapiContextSlot title="Filtros" onOpenChange={onOpenChange}>
        <button type="button">Adentro</button>
      </KapiContextSlot>
    );
    await user.click(screen.getByRole("button", { name: /Desplegar panel/ }));
    expect(slot()).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "Adentro" }));
    await user.keyboard("{Escape}");
    expect(slot()).toHaveClass("is-collapsed");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("también con el foco fuera del drawer (en el documento)", async () => {
    toMobile();
    const { user } = renderKapi(<KapiContextSlot title="Filtros" defaultOpen />);
    expect(slot()).not.toHaveClass("is-collapsed");
    await user.keyboard("{Escape}");
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("en escritorio el panel es persistente: Escape no lo pliega", async () => {
    toDesktop();
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<KapiContextSlot title="Filtros" defaultOpen onOpenChange={onOpenChange} />);
    await user.keyboard("{Escape}");
    expect(slot()).not.toHaveClass("is-collapsed");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("el drawer abierto no tiene violaciones de axe", async () => {
    toMobile();
    const { container } = renderKapi(<KapiContextSlot title="Filtros" defaultOpen />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiContextSlot · plegar y reabrir anuncian el estado (aria-expanded/aria-controls)", () => {
  it("los dos botones apuntan al panel con `aria-controls` y anuncian si está desplegado", async () => {
    toDesktop();
    const { user, container } = renderKapi(<KapiContextSlot title="Filtros">contenido</KapiContextSlot>);
    const plegar = screen.getByRole("button", { name: "Plegar panel" });
    const panelId = plegar.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId!)).toBe(slot());
    expect(plegar).toHaveAttribute("aria-expanded", "true");

    await user.click(plegar);
    const reabrir = screen.getByRole("button", { name: "Desplegar panel" });
    expect(reabrir).toHaveAttribute("aria-controls", panelId);
    expect(reabrir).toHaveAttribute("aria-expanded", "false");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `id` propio, `aria-controls` usa ese id", () => {
    toDesktop();
    renderKapi(
      <KapiContextSlot title="Filtros" id="mi-panel">
        contenido
      </KapiContextSlot>
    );
    expect(slot()).toHaveAttribute("id", "mi-panel");
    expect(screen.getByRole("button", { name: "Plegar panel" })).toHaveAttribute("aria-controls", "mi-panel");
  });
});

describe("KapiContextSlot · the reopen button only exists for the keyboard while it shows", () => {
  it("with the panel open it is inert (opacity alone left it in the Tab order); collapsed it is not", () => {
    const { rerender } = renderKapi(
      <KapiContextSlot title="Filtros" open>
        contenido
      </KapiContextSlot>
    );
    const reabrir = () => document.querySelector(".kapi-ctxslot__reopen");
    expect(reabrir()).toHaveAttribute("inert");
    rerender(
      <KapiContextSlot title="Filtros" open={false}>
        contenido
      </KapiContextSlot>
    );
    expect(reabrir()).not.toHaveAttribute("inert");
  });
});

describe("KapiContextSlot footer (DOM)", () => {
  it("sin `footer` el panel es el de siempre: sin cuerpo ni pie, el contenido va directo", () => {
    renderKapi(<KapiContextSlot title="Filtros">contenido</KapiContextSlot>);
    expect(document.querySelector(".kapi-ctxpanel__body")).toBeNull();
    expect(document.querySelector(".kapi-ctxpanel__footer")).toBeNull();
    expect(document.querySelector(".kapi-ctxpanel")).not.toHaveAttribute("data-split");
  });

  it("con `footer` parte el panel: cabecera, cuerpo que scrollea (con fade) y pie fijo, en ese orden", () => {
    renderKapi(
      <KapiContextSlot title="Filtros" footer={<span>v1.2.3</span>}>
        <p>arbol</p>
      </KapiContextSlot>
    );
    const panel = document.querySelector(".kapi-ctxpanel")!;
    expect(panel).toHaveAttribute("data-split");
    const hijos = Array.from(panel.children).map((c) => c.className.split(" ")[0]);
    expect(hijos).toEqual(["kapi-ctxpanel__head", "kapi-ctxpanel__body", "kapi-ctxpanel__footer"]);
    const cuerpo = panel.querySelector(".kapi-ctxpanel__body")!;
    expect(cuerpo).toHaveClass("kapi-fade-y");
    expect(cuerpo).toHaveTextContent("arbol");
    expect(panel.querySelector(".kapi-ctxpanel__footer")).toHaveTextContent("v1.2.3");
    // El pie no está dentro de lo que scrollea.
    expect(cuerpo).not.toHaveTextContent("v1.2.3");
  });

  it("`footer={null}` deja el cuerpo con fade y no dibuja el pie", () => {
    renderKapi(
      <KapiContextSlot title="Filtros" footer={null}>
        <p>arbol</p>
      </KapiContextSlot>
    );
    expect(document.querySelector(".kapi-ctxpanel__body")).not.toBeNull();
    expect(document.querySelector(".kapi-ctxpanel__footer")).toBeNull();
  });

  it("el fade marca sólo el borde con más contenido (data-edge-*) según el scroll del cuerpo", async () => {
    // jsdom no tiene layout: la geometría del cuerpo se simula con getters en el prototipo.
    const geo = { clientHeight: 100, scrollHeight: 400 };
    const esCuerpo = (el: HTMLElement) => el.classList.contains("kapi-ctxpanel__body");
    for (const key of Object.keys(geo) as Array<keyof typeof geo>) {
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get(this: HTMLElement) {
          return esCuerpo(this) ? geo[key] : 0;
        }
      });
    }
    try {
      renderKapi(
        <KapiContextSlot title="Filtros" footer="pie">
          <p>arbol</p>
        </KapiContextSlot>
      );
      const cuerpo = document.querySelector<HTMLElement>(".kapi-ctxpanel__body")!;
      // Arriba del todo: hay más hacia abajo y nada hacia arriba.
      expect(cuerpo).toHaveAttribute("data-edge-end");
      expect(cuerpo).not.toHaveAttribute("data-edge-start");
      // En el medio: más contenido para los dos lados.
      const mover = async (top: number) => {
        cuerpo.scrollTop = top;
        await act(async () => {
          fireEvent.scroll(cuerpo);
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        });
      };
      await mover(100);
      expect(cuerpo).toHaveAttribute("data-edge-start");
      expect(cuerpo).toHaveAttribute("data-edge-end");
      // Al fondo: desaparece el fade de abajo.
      await mover(300);
      expect(cuerpo).toHaveAttribute("data-edge-start");
      expect(cuerpo).not.toHaveAttribute("data-edge-end");
    } finally {
      for (const key of Object.keys(geo)) {
        Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0 });
      }
    }
  });

  it("en la tira mini el pie y el cuerpo siguen visibles y filtran lo que no cabe", () => {
    renderKapi(
      <KapiContextSlot title="Filtros" open={false} footer={<span className="kapi-mini-keep">salida</span>}>
        <p>arbol</p>
      </KapiContextSlot>
    );
    expect(slot()).toHaveClass("is-mini");
    expect(document.querySelector(".kapi-ctxpanel__footer")).toHaveTextContent("salida");
  });
});

describe("KapiContextSlot resizeRange", () => {
  const handle = () => screen.getByRole("separator", { name: "Redimensionar panel" });

  it("wide arrastra entre 300 y 560; normal (el default) entre 200 y 420", () => {
    const { rerender } = renderKapi(<KapiContextSlot title="Ficha" resizable resizeRange="wide" />);
    expect(handle()).toHaveAttribute("aria-valuemin", "300");
    expect(handle()).toHaveAttribute("aria-valuemax", "560");
    rerender(<KapiContextSlot title="Ficha" resizable />);
    expect(handle()).toHaveAttribute("aria-valuemin", "200");
    expect(handle()).toHaveAttribute("aria-valuemax", "420");
  });

  it("minWidth y maxWidth ganan sobre el rango con nombre", () => {
    renderKapi(<KapiContextSlot title="Ficha" resizable resizeRange="wide" minWidth={250} />);
    expect(handle()).toHaveAttribute("aria-valuemin", "250");
    expect(handle()).toHaveAttribute("aria-valuemax", "560");
  });
});
