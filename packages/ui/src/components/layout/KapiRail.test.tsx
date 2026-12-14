import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { createFakeRouter, expectSpaNavigation } from "../../test/fakeRouter";
import { resetMatchMedia, setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiRail } from "./KapiRail";

const items = [
  { id: "home", label: "Inicio", icon: null, pinned: "start" as const },
  { id: "a", label: "Uno", icon: null },
  { separator: true as const },
  { id: "b", label: "Dos", icon: null },
  { id: "cfg", label: "Configuración", icon: null, pinned: "end" as const }
];

const zoneOf = (name: string) =>
  screen.getByRole("button", { name }).closest(".kapi-rail__start, .kapi-rail__scroll, .kapi-rail__end");

describe("KapiRail (DOM)", () => {
  it("los ítems con `pinned` van a las zonas fijas y el resto a la zona que scrollea", () => {
    renderKapi(<KapiRail items={items} brand="C" footer={<button type="button">Cuenta</button>} />);
    expect(zoneOf("Inicio")).toHaveClass("kapi-rail__start");
    expect(zoneOf("Uno")).toHaveClass("kapi-rail__scroll");
    expect(zoneOf("Dos")).toHaveClass("kapi-rail__scroll");
    expect(zoneOf("Configuración")).toHaveClass("kapi-rail__end");
    // Logo y footer quedan fuera de la zona que scrollea.
    const scroll = document.querySelector(".kapi-rail__scroll")!;
    expect(scroll).not.toContainElement(screen.getByText("C"));
    expect(scroll).not.toContainElement(screen.getByRole("button", { name: "Cuenta" }));
    expect(scroll.querySelector('[role="separator"]')).not.toBeNull();
  });

  it("sin ítems fijos no dibuja zonas vacías", () => {
    renderKapi(<KapiRail items={[{ id: "a", label: "Uno", icon: null }]} />);
    expect(document.querySelector(".kapi-rail__start")).toBeNull();
    expect(document.querySelector(".kapi-rail__end")).toBeNull();
  });

  it("un ítem fijo activo se marca y selecciona igual que uno del medio", async () => {
    const onSelect = vi.fn();
    const { user, container } = renderKapi(<KapiRail items={items} activeId="cfg" onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Configuración" })).toHaveAttribute("aria-current", "page");
    await user.click(screen.getByRole("button", { name: "Inicio" }));
    expect(onSelect).toHaveBeenLastCalledWith("home");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la píldora deslizante se oculta cuando el activo pasa a un ítem fijo", () => {
    const { rerender, container } = renderKapi(<KapiRail items={items} activeId="a" />);
    const pill = () => container.querySelector(".kapi-rail__indicator");
    expect(pill()).toHaveClass("is-visible");
    rerender(<KapiRail items={items} activeId="cfg" />);
    expect(pill()).toBeInTheDocument();
    expect(pill()).not.toHaveClass("is-visible");
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("un divisor con `pinned` va a su zona fija", () => {
    renderKapi(
      <KapiRail
        items={[
          { id: "a", label: "Uno", icon: null },
          { separator: true, pinned: "end" },
          { id: "cfg", label: "Configuración", icon: null, pinned: "end" }
        ]}
      />
    );
    expect(document.querySelector(".kapi-rail__end [role='separator']")).not.toBeNull();
    expect(document.querySelector(".kapi-rail__scroll [role='separator']")).toBeNull();
  });

  it("badge: burbuja en el ícono y el aviso suma al nombre del ítem (labeled y compact)", async () => {
    const withBadge = [
      {
        id: "a",
        label: "Trámites",
        icon: null,
        badge: 3,
        badgeTone: "danger" as const,
        badgeLabel: "3 vencidos"
      },
      { id: "b", label: "Avisos", icon: null, badge: "dot" as const },
      { id: "c", label: "Vacío", icon: null, badge: 0 }
    ];
    const { container, rerender } = renderKapi(<KapiRail items={withBadge} />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    const bubble = screen.getByRole("button", { name: /Trámites/ }).querySelector(".kapi-navbadge")!;
    expect(bubble).toHaveClass("kapi-navbadge--corner", "kapi-badge--danger");
    expect(bubble).toHaveTextContent("3");
    expect(
      screen.getByRole("button", { name: "Avisos" }).querySelector(".kapi-navbadge--dot")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Vacío" }).querySelector(".kapi-navbadge")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiRail items={withBadge} variant="compact" />);
    expect(screen.getByRole("button", { name: "Trámites 3 vencidos" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Trámites 3 vencidos" }).querySelector(".kapi-navbadge__sr")
    ).toBeNull();
  });

  it("badge en un ítem enlace del rail", () => {
    renderKapi(
      <KapiRail
        items={[
          {
            id: "p",
            label: "Portal",
            icon: null,
            href: "https://example.org",
            external: true,
            badge: "dot",
            badgeLabel: "Novedades"
          }
        ]}
      />
    );
    const link = screen.getByRole("link", { name: /Portal/ });
    expect(link).toHaveAccessibleName("Portal Novedades");
    expect(link.querySelector(".kapi-navbadge--dot.kapi-navbadge--corner")).not.toBeNull();
  });
});

/*
 * jsdom no tiene layout: las medidas de scroll valen 0 y los bordes dan siempre `false`. Se simula la
 * geometría con getters en el prototipo, sólo para la zona que scrollea (así vale ya en la primera
 * medición, que es sincrónica). Lo que esto NO prueba: que el fade se vea, que no recorte el anillo de foco
 * ni la píldora; eso lo cubre la regresión visual.
 */
describe("KapiRail (DOM, fade de scroll con geometría simulada)", () => {
  const geo = { clientHeight: 300, scrollHeight: 900, clientWidth: 300, scrollWidth: 300 };
  const onScrollZone = (el: HTMLElement) => el.classList.contains("kapi-rail__scroll");

  beforeEach(() => {
    for (const key of Object.keys(geo) as Array<keyof typeof geo>) {
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get(this: HTMLElement) {
          return onScrollZone(this) ? geo[key] : 0;
        }
      });
    }
  });
  afterEach(() => {
    for (const key of Object.keys(geo)) {
      // Restaura el getter de jsdom (devuelve 0).
      Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0 });
    }
    Object.assign(geo, { clientHeight: 300, scrollHeight: 900, clientWidth: 300, scrollWidth: 300 });
    resetMatchMedia();
  });

  const zone = () => document.querySelector<HTMLElement>(".kapi-rail__scroll")!;
  const scrollTo = async (prop: "scrollTop" | "scrollLeft", value: number) => {
    zone()[prop] = value;
    await act(async () => {
      fireEvent.scroll(zone());
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
  };

  it("usa el fade compartido: al inicio avisa sólo hacia abajo; en medio, a los dos lados; al fondo, sólo hacia arriba", async () => {
    renderKapi(<KapiRail items={items} />);
    expect(zone()).toHaveClass("kapi-fade-y");
    expect(zone()).not.toHaveAttribute("data-edge-start");
    expect(zone()).toHaveAttribute("data-edge-end");
    await scrollTo("scrollTop", 300);
    expect(zone()).toHaveAttribute("data-edge-start");
    expect(zone()).toHaveAttribute("data-edge-end");
    await scrollTo("scrollTop", 600);
    expect(zone()).toHaveAttribute("data-edge-start");
    expect(zone()).not.toHaveAttribute("data-edge-end");
  });

  it("sin desborde no avisa en ningún lado", () => {
    geo.scrollHeight = 300;
    renderKapi(<KapiRail items={items} />);
    expect(zone()).not.toHaveAttribute("data-edge-start");
    expect(zone()).not.toHaveAttribute("data-edge-end");
  });

  it("en la barra inferior móvil la zona no scrollea: sin fade ni bordes, aunque el contenido desborde", () => {
    geo.scrollHeight = 300;
    geo.scrollWidth = 900;
    setMediaMatches({ "(max-width: 768px)": true });
    renderKapi(<KapiRail items={items} />);
    expect(zone()).not.toHaveClass("kapi-fade-x");
    expect(zone()).not.toHaveClass("kapi-fade-y");
    expect(zone()).not.toHaveAttribute("data-edge-start");
    expect(zone()).not.toHaveAttribute("data-edge-end");
  });

  it("el fade no agrega nada al árbol de accesibilidad", async () => {
    const { container } = renderKapi(<KapiRail items={items} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

/*
 * El «Más» de la barra inferior. jsdom no tiene layout ni CSS: se simulan el ancho de la zona (clientWidth) y
 * lo que el CSS declara (min-width del ítem y gap de la zona), que es lo que lee `useRailOverflow`. Las cuentas
 * con 375/390/430px reales las mide la regresión visual; acá se prueba el cableado: qué ítems quedan en la
 * barra, qué va al menú y cómo se marcan el activo y los avisos.
 */
describe("KapiRail (DOM, «Más» en la barra inferior)", () => {
  const MOBILE = { "(max-width: 768px)": true };
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: `i${i + 1}`, label: `Ítem ${i + 1}`, icon: null }));
  let zoneWidth = 235;
  let computed: ReturnType<typeof vi.spyOn>;
  // ResizeObserver controlable: jsdom no tiene layout, así que el test avisa a mano que la zona cambió de tamaño.
  const resizeCallbacks = new Set<() => void>();
  const realResizeObserver = globalThis.ResizeObserver;
  const resizeZone = async (width: number) => {
    zoneWidth = width;
    await act(async () => resizeCallbacks.forEach((cb) => cb()));
  };

  beforeEach(() => {
    zoneWidth = 235;
    resizeCallbacks.clear();
    globalThis.ResizeObserver = class {
      private readonly cb: () => void;
      constructor(cb: () => void) {
        this.cb = cb;
      }
      observe() {
        resizeCallbacks.add(this.cb);
      }
      unobserve() {}
      disconnect() {
        resizeCallbacks.delete(this.cb);
      }
    } as unknown as typeof ResizeObserver;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("kapi-rail__scroll") ? zoneWidth : 0;
      }
    });
    const real = window.getComputedStyle.bind(window);
    const declared = (el: Element): Record<string, string> =>
      el.classList.contains("kapi-rail__item")
        ? { minWidth: "44px" }
        : el.classList.contains("kapi-rail__scroll")
          ? { columnGap: "2px", paddingLeft: "0px", paddingRight: "0px" }
          : {};
    computed = vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
      const style = real(el, pseudo);
      const over = declared(el);
      return new Proxy(style, {
        get: (target, key) => {
          if (typeof key === "string" && key in over) return over[key];
          const value = Reflect.get(target, key) as unknown;
          return typeof value === "function" ? (value as () => unknown).bind(target) : value;
        }
      });
    });
  });
  afterEach(() => {
    computed.mockRestore();
    globalThis.ResizeObserver = realResizeObserver;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 0 });
    resetMatchMedia();
  });

  const zoneItems = () => Array.from(document.querySelectorAll(".kapi-rail__scroll .kapi-rail__item"));
  const more = () => screen.queryByRole("button", { name: /^Más/ });
  const openMore = async (user: ReturnType<typeof renderKapi>["user"]) => {
    await user.click(more()!);
    return screen.getByRole("menu");
  };

  it("muestra los que entran y un «Más» con el resto (235px → 4 ítems + «Más»)", async () => {
    setMediaMatches(MOBILE);
    const { user } = renderKapi(<KapiRail items={nine} />);
    expect(zoneItems()).toHaveLength(4);
    expect(more()).toBeInTheDocument();
    const menu = await openMore(user);
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((el) => el.textContent)
    ).toEqual(["Ítem 5", "Ítem 6", "Ítem 7", "Ítem 8", "Ítem 9"]);
  });

  it("cada ítem del menú repite el ícono que tiene en la barra (2.29.0: salían sin ícono)", async () => {
    setMediaMatches(MOBILE);
    const withIcons = nine.map((it) => ({ ...it, icon: <svg data-testid={`ico-${it.id}`} /> }));
    const { user } = renderKapi(<KapiRail items={withIcons} />);
    const menu = await openMore(user);
    const item = within(menu).getByRole("menuitem", { name: "Ítem 7" });
    expect(within(item).getByTestId("ico-i7").closest(".kapi-rail__more-icon")).not.toBeNull();
  });

  it("el menú abre hacia arriba", async () => {
    setMediaMatches(MOBILE);
    const { user } = renderKapi(<KapiRail items={nine} />);
    const menu = await openMore(user);
    expect(menu).toHaveClass("kapi-menubtn__menu--top");
  });

  it("elegir un ítem del menú llama a onSelect con su id", async () => {
    setMediaMatches(MOBILE);
    const onSelect = vi.fn();
    const { user } = renderKapi(<KapiRail items={nine} onSelect={onSelect} />);
    const menu = await openMore(user);
    await user.click(within(menu).getByRole("menuitem", { name: "Ítem 7" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("i7");
  });

  it("si entran todos no hay «Más» (con un tope que no los corta)", () => {
    zoneWidth = 412; // 9 × 44 + 8 × 2
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} bottomBarMax={9} />);
    expect(zoneItems()).toHaveLength(9);
    expect(more()).toBeNull();
  });

  it("aunque entren por ancho, muestra 4 ítems y un «Más»: 9 pestañas en 390px cortan cada etiqueta", async () => {
    zoneWidth = 358; // la zona de una barra de 390px: entrarían 7 de 44px
    setMediaMatches(MOBILE);
    const { user } = renderKapi(<KapiRail items={nine.slice(0, 8)} />);
    expect(zoneItems().map((el) => el.textContent)).toEqual(["Ítem 1", "Ítem 2", "Ítem 3", "Ítem 4"]);
    const menu = await openMore(user);
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(4);
  });

  it("con 5 ítems van los 5 a la vista: un «Más» que guarde uno solo no ayuda", () => {
    zoneWidth = 358;
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine.slice(0, 5)} />);
    expect(zoneItems()).toHaveLength(5);
    expect(more()).toBeNull();
  });

  it("si las etiquetas no entran enteras, muestra menos ítems (nunca parte una etiqueta)", () => {
    // Cada etiqueta mide 70px sin cortar: en 235px entran 2 y el «Más» (2·70 + 44 + 2·2 = 188), no 4.
    const real = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("kapi-rail__label") && this.closest(".kapi-rail__item") ? 70 : 0;
      }
    });
    try {
      setMediaMatches(MOBILE);
      renderKapi(<KapiRail items={nine} activeId="i8" />);
      // Y el activo sigue a la vista, en el último lugar.
      expect(zoneItems().map((el) => el.textContent)).toEqual(["Ítem 1", "Ítem 8"]);
      expect(more()).toBeInTheDocument();
    } finally {
      if (real) Object.defineProperty(HTMLElement.prototype, "scrollWidth", real);
    }
  });

  it("`bottomBarMax` cambia el tope", () => {
    zoneWidth = 358;
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} bottomBarMax={3} />);
    expect(zoneItems()).toHaveLength(3);
    expect(more()).toBeInTheDocument();
  });

  it("fuera de la barra inferior (rail vertical) no esconde nada", () => {
    renderKapi(<KapiRail items={nine} />);
    expect(zoneItems()).toHaveLength(9);
    expect(more()).toBeNull();
  });

  it("variant compact también esconde en «Más» y el botón conserva su nombre", () => {
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} variant="compact" />);
    expect(screen.getByRole("button", { name: "Más" })).toBeInTheDocument();
  });

  it("no toca los ítems fijos ni el footer", () => {
    setMediaMatches(MOBILE);
    const withPinned = [
      { id: "home", label: "Inicio", icon: null, pinned: "start" as const },
      ...nine,
      { id: "cfg", label: "Configuración", icon: null, pinned: "end" as const }
    ];
    renderKapi(<KapiRail items={withPinned} footer={<button type="button">Cuenta</button>} />);
    expect(screen.getByRole("button", { name: "Inicio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Configuración" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cuenta" })).toBeInTheDocument();
    expect(zoneItems()).toHaveLength(4);
  });

  it("el activo nunca queda en el «Más»: toma el último lugar y el desplazado va al menú", async () => {
    setMediaMatches(MOBILE);
    const { user } = renderKapi(<KapiRail items={nine} activeId="i8" />);
    expect(zoneItems().map((el) => el.textContent)).toEqual(["Ítem 1", "Ítem 2", "Ítem 3", "Ítem 8"]);
    expect(screen.getByRole("button", { name: "Ítem 8" })).toHaveAttribute("aria-current", "page");
    expect(more()!.closest(".kapi-rail__more")).not.toHaveClass("kapi-rail__more--on");
    const menu = await openMore(user);
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((el) => el.textContent)
    ).toEqual(["Ítem 4", "Ítem 5", "Ítem 6", "Ítem 7", "Ítem 9"]);
  });

  it("un escondido con `render` navega como SPA desde el menú; uno con `href` es un <a> real, no `location.assign`", async () => {
    setMediaMatches(MOBILE);
    const { Link, navigate } = createFakeRouter();
    const onSelect = vi.fn();
    const withLinks = nine.map((it) =>
      it.id === "i8"
        ? { ...it, render: <Link to="/ocho" /> }
        : it.id === "i9"
          ? { ...it, href: "#nueve", newTab: true }
          : it
    );
    const { user } = renderKapi(<KapiRail items={withLinks} onSelect={onSelect} />);
    const menu = await openMore(user);
    // Con `href`: un enlace de verdad (clic del medio, «abrir en pestaña nueva»), ya no una asignación imperativa.
    const nueve = within(menu).getByRole("menuitem", { name: /Ítem 9/ });
    expect(nueve.tagName).toBe("A");
    expect(nueve).toHaveAttribute("href", "#nueve");
    expect(nueve).toHaveAttribute("target", "_blank");
    // Con `render`: el <Link> del consumidor, dentro del menú.
    const ocho = within(menu).getByRole("menuitem", { name: "Ítem 8" });
    expectSpaNavigation(ocho, { to: "/ocho", navigate });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("con el activo a la vista, el «Más» se nombra sólo con su texto visible", () => {
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} activeId="i8" />);
    expect(more()).toHaveAccessibleName("Más");
  });

  it("si el activo está a la vista, el «Más» no se marca ni habla de secciones", () => {
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} activeId="i2" />);
    expect(more()!.closest(".kapi-rail__more")).not.toHaveClass("kapi-rail__more--on");
    expect(screen.getByRole("button", { name: "Ítem 2" })).toHaveAttribute("aria-current", "page");
    // En `labeled` sin activo escondido no se pone `aria-label`: nombra el texto visible.
    expect(more()).toHaveAccessibleName("Más");
  });

  it("un escondido con aviso pone un punto en el «Más»; uno a la vista no", () => {
    setMediaMatches(MOBILE);
    const withBadge = (id: string) => nine.map((it) => (it.id === id ? { ...it, badge: 3 } : it));
    const { rerender } = renderKapi(<KapiRail items={withBadge("i9")} />);
    expect(more()!.querySelector(".kapi-navbadge--dot")).not.toBeNull();
    rerender(<KapiRail items={withBadge("i1")} />);
    expect(more()!.querySelector(".kapi-navbadge")).toBeNull();
  });

  it("el aviso de un escondido se lee en su etiqueta del menú", async () => {
    setMediaMatches(MOBILE);
    const items9 = nine.map((it) => (it.id === "i6" ? { ...it, badge: 3, badgeLabel: "3 vencidos" } : it));
    const { user } = renderKapi(<KapiRail items={items9} />);
    const menu = await openMore(user);
    expect(within(menu).getByRole("menuitem", { name: "Ítem 6 3 vencidos" })).toBeInTheDocument();
  });

  it("al agrandarse la zona vuelven los ítems escondidos", async () => {
    setMediaMatches(MOBILE);
    renderKapi(<KapiRail items={nine} bottomBarMax={9} />);
    expect(zoneItems()).toHaveLength(4);
    await resizeZone(412);
    expect(zoneItems()).toHaveLength(9);
    expect(more()).toBeNull();
    await resizeZone(220);
    expect(zoneItems()).toHaveLength(3);
    expect(more()).toBeInTheDocument();
  });

  it("un divisor entre ítems visibles se conserva; el que quedaría antes del «Más» se descarta", () => {
    setMediaMatches(MOBILE);
    const withSeps = [
      ...nine.slice(0, 2),
      { separator: true as const },
      ...nine.slice(2, 4),
      { separator: true as const },
      ...nine.slice(4)
    ];
    renderKapi(<KapiRail items={withSeps} />);
    // En jsdom cada divisor mide 0 + el gap de 2px: reservan 4px y quedan 4 ítems y un «Más».
    expect(zoneItems()).toHaveLength(4);
    expect(document.querySelectorAll(".kapi-rail__scroll .kapi-rail__sep")).toHaveLength(1);
    expect(more()).toBeInTheDocument();
    const last = document.querySelector(".kapi-rail__scroll")!.lastElementChild;
    expect(last).toHaveClass("kapi-rail__more");
    expect(last!.previousElementSibling).not.toHaveClass("kapi-rail__sep");
  });

  it("no tiene violaciones de accesibilidad (menú cerrado y abierto)", async () => {
    setMediaMatches(MOBILE);
    const { container, user } = renderKapi(<KapiRail items={nine} activeId="i8" />);
    expect(await axe(container)).toHaveNoViolations();
    await openMore(user);
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("KapiRail · shortLabel for the phone bar", () => {
  afterEach(() => resetMatchMedia());
  const items = [
    { id: "fund", label: "Fundamentos", shortLabel: "Base", icon: <span /> },
    { id: "data", label: "Data", icon: <span /> }
  ];

  it("on the phone bar the short label is the visible text and the accessible name", () => {
    setMediaMatches({ "(max-width: 768px)": true });
    renderKapi(<KapiRail items={items} />);
    expect(screen.getByRole("button", { name: "Base" })).toHaveTextContent("Base");
    expect(screen.queryByText("Fundamentos")).toBeNull();
    expect(screen.getByRole("button", { name: "Data" })).toBeInTheDocument();
  });

  it("on desktop it keeps the full label", () => {
    setMediaMatches({ "(max-width: 768px)": false });
    renderKapi(<KapiRail items={items} />);
    expect(screen.getByRole("button", { name: "Fundamentos" })).toBeInTheDocument();
    expect(screen.queryByText("Base")).toBeNull();
  });
});
