import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { KapiContextSlot } from "./KapiContextSlot";

/*
 * `hideCollapse`: la app que controla `open` con su propio gesto apaga el botón de plegar de la
 * cabecera. El de reabrir sigue mandado por `collapsedMode`, como siempre.
 */

const slotEl = () => document.querySelector(".kapi-ctxslot") as HTMLElement;
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

describe("KapiContextSlot hideCollapse", () => {
  it("sin la prop, la cabecera dibuja el botón de plegar", () => {
    aEscritorio();
    renderKapi(<KapiContextSlot title="Filtros">contenido</KapiContextSlot>);
    expect(screen.getByRole("button", { name: "Plegar panel" })).toBeInTheDocument();
  });

  it("con hideCollapse, la cabecera no dibuja el botón de plegar y las acciones de la app siguen", () => {
    aEscritorio();
    renderKapi(
      <KapiContextSlot title="Filtros" hideCollapse actions={<button type="button">Limpiar</button>}>
        contenido
      </KapiContextSlot>
    );
    expect(screen.queryByRole("button", { name: "Plegar panel" })).toBeNull();
    expect(document.querySelector(".kapi-ctxslot__head .kapi-paneltoggle")).toBeNull();
    expect(screen.getByRole("button", { name: "Limpiar" })).toBeInTheDocument();
  });

  it("la app controla open con su propio botón; collapsedMode sigue decidiendo el de reabrir", async () => {
    aEscritorio();
    const App = () => {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)}>
            Mi panel
          </button>
          <KapiContextSlot title="Filtros" hideCollapse open={open} onOpenChange={setOpen}>
            contenido
          </KapiContextSlot>
        </>
      );
    };
    const { user } = renderKapi(<App />);
    expect(slotEl()).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "Mi panel" }));
    expect(slotEl()).toHaveClass("is-collapsed");
    expect(slotEl()).toHaveClass("is-mini");
    // `collapsedMode="mini"` (default): el botón de reabrir sigue ahí y reabre.
    await user.click(screen.getByRole("button", { name: "Desplegar panel" }));
    expect(slotEl()).not.toHaveClass("is-collapsed");
  });

  it("con collapsedMode none y hideCollapse, el panel no dibuja ningún botón propio", () => {
    aEscritorio();
    renderKapi(
      <KapiContextSlot title="Filtros" hideCollapse collapsedMode="none" open={false} onOpenChange={() => {}}>
        contenido
      </KapiContextSlot>
    );
    expect(slotEl().querySelectorAll(".kapi-paneltoggle")).toHaveLength(0);
    expect(slotEl()).toHaveClass("is-gone");
  });
});
