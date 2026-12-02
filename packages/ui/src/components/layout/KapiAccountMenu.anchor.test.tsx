/*
 * Dónde aparece el menú de cuenta. Fuera de un rail (un disparador a la derecha de una barra
 * superior) se ancla a su disparador con el motor compartido (`usePlacement`); dentro del rail
 * conserva la posición fija junto al rail, que es como se ve en `KapiShell`.
 *
 * jsdom no hace layout: el rect del disparador se simula y el menú mide 0, así que el motor usa la
 * estimación del componente. Lo que se prueba es la decisión y las coordenadas, no el CSS.
 */
import { screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccountMenu, type KapiAccountMenuProps } from "./KapiAccountMenu";

const USER = { name: "Ana Pérez", email: "ana@ejemplo.com" };

/** Rect de un disparador a la derecha de una barra superior (viewport de jsdom: 1024×768). */
const TOP_RIGHT = { left: 950, right: 1000, top: 10, bottom: 40, width: 50, height: 30 };

const rectOf = (r: typeof TOP_RIGHT) =>
  ({ ...r, x: r.left, y: r.top, toJSON: () => r }) as unknown as DOMRect;

const Case = ({
  inRail = false,
  placement
}: {
  inRail?: boolean;
  placement?: KapiAccountMenuProps["placement"];
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const trigger = (
    <button
      ref={(el) => {
        triggerRef.current = el;
        if (el) el.getBoundingClientRect = () => rectOf(TOP_RIGHT);
      }}
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      onClick={() => setOpen((o) => !o)}
    >
      Cuenta
    </button>
  );
  const menu = (
    <KapiAccountMenu
      open={open}
      onClose={() => setOpen(false)}
      user={USER}
      triggerRef={triggerRef}
      {...(placement ? { placement } : {})}
    />
  );
  return inRail ? (
    <nav className="kapi-rail" aria-label="Rail">
      {trigger}
      {menu}
    </nav>
  ) : (
    <header className="barra" style={{ transform: "translateZ(0)", containerType: "inline-size" }}>
      {trigger}
      {menu}
    </header>
  );
};

const openMenu = async (user: ReturnType<typeof renderKapi>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Cuenta" }));
  return screen.getByRole("menu", { name: "Menú de cuenta" });
};

describe("KapiAccountMenu: anclaje", () => {
  it("fuera del rail se ancla debajo del disparador, alineado a su borde final", async () => {
    const { user } = renderKapi(<Case />);
    const menu = await openMenu(user);
    expect(menu).toHaveAttribute("data-placement", "trigger");
    // Debajo del disparador (bottom 40 + separación 6) y alineado a su borde derecho (1000 - 290).
    expect(menu.style.top).toBe("46px");
    expect(menu.style.left).toBe("710px");
  });

  it("fuera del rail se portalea a la raíz `.kapi`: ni un transform ni un container-type lo atrapan", async () => {
    const { user } = renderKapi(<Case />);
    const menu = await openMenu(user);
    expect(menu.closest(".barra")).toBeNull();
    // El padre directo es la región que lo nombra (ver abajo); la región cuelga de la raíz `.kapi`.
    expect(menu.parentElement?.parentElement).toHaveClass("kapi");
  });

  it("el foco sigue entrando al menú y Escape lo devuelve al disparador", async () => {
    const { user } = renderKapi(<Case />);
    await openMenu(user);
    expect(screen.getByRole("menuitem", { name: "Notificaciones" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Cuenta" })).toHaveFocus();
  });

  it("dentro de un rail conserva la posición fija junto al rail (sin coordenadas ni portal)", async () => {
    const { user } = renderKapi(<Case inRail />);
    const menu = await openMenu(user);
    expect(menu).toHaveAttribute("data-placement", "rail");
    expect(menu.style.top).toBe("");
    expect(menu.style.left).toBe("");
    expect(menu.closest(".kapi-rail")).not.toBeNull();
  });

  it('`placement="rail"` fuerza la posición del rail aunque el disparador esté afuera', async () => {
    const { user } = renderKapi(<Case placement="rail" />);
    const menu = await openMenu(user);
    expect(menu).toHaveAttribute("data-placement", "rail");
    expect(menu.style.top).toBe("");
  });

  it('`placement="trigger"` se ancla aunque el disparador esté en un rail', async () => {
    const { user } = renderKapi(<Case inRail placement="trigger" />);
    const menu = await openMenu(user);
    expect(menu).toHaveAttribute("data-placement", "trigger");
    expect(menu.style.top).toBe("46px");
  });

  it("anclado no tiene violaciones de axe", async () => {
    const { user, container } = renderKapi(<Case />);
    await openMenu(user);
    expect(await axe(container.ownerDocument.body)).toHaveNoViolations();
  });

  /*
   * Portaleado a la raíz `.kapi`, el menú queda fuera de todo landmark y la regla `region` de axe lo
   * marca (Chromium, página completa). Va dentro de una región con nombre: `role="menu"` no cambia,
   * así que el teclado y la semántica de menú siguen igual. El helper de axe apaga `region` para
   * jsdom en general; acá se corre sola, con el resto de la página dentro de landmarks.
   */
  it("anclado queda dentro de una región con nombre que contiene al menú", async () => {
    const { user } = renderKapi(<Case />);
    const menu = await openMenu(user);
    const region = screen.getByRole("region", { name: "Menú de cuenta" });
    expect(region).toContainElement(menu);
  });

  it("anclado pasa la regla `region` de axe", async () => {
    const { user, container } = renderKapi(<Case />);
    await openMenu(user);
    const results = await axe(container.ownerDocument.body, {
      runOnly: { type: "rule", values: ["region"] },
      rules: { region: { enabled: true } }
    });
    expect(results).toHaveNoViolations();
  });
});
