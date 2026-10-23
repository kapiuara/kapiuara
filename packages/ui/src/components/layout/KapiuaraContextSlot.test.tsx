import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SHELL_MOBILE_QUERY } from "../../hooks/useMediaQuery";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraContextSlot } from "./KapiuaraContextSlot";

const slot = () => document.querySelector(".kapiuara-ctxslot")!;
const toMobile = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true }));
const toDesktop = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false }));

describe("KapiuaraContextSlot breakpoint (DOM)", () => {
  it("no controlado: pasar a móvil cierra el drawer y volver a desktop lo reabre", () => {
    renderKapiuara(<KapiuaraContextSlot title="Filtros" />);
    expect(slot()).not.toHaveClass("is-collapsed");
    toMobile();
    expect(slot()).toHaveClass("is-collapsed");
    toDesktop();
    expect(slot()).not.toHaveClass("is-collapsed");
  });

  it("no controlado: si estaba plegado en desktop, al volver sigue plegado", async () => {
    const { user } = renderKapiuara(<KapiuaraContextSlot title="Filtros" />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(slot()).toHaveClass("is-collapsed");
    toMobile();
    toDesktop();
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("arranca cerrado si se monta en móvil", () => {
    setMediaMatches({ [SHELL_MOBILE_QUERY]: true });
    renderKapiuara(<KapiuaraContextSlot title="Filtros" />);
    expect(slot()).toHaveClass("is-collapsed");
  });

  it("controlado: avisa el cierre en móvil y la restauración en desktop", () => {
    const onOpenChange = vi.fn();
    const Owner = () => {
      const [open, setOpen] = useState(true);
      return (
        <KapiuaraContextSlot
          title="Filtros"
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
        />
      );
    };
    renderKapiuara(<Owner />);
    toMobile();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(slot()).toHaveClass("is-collapsed");
    toDesktop();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(slot()).not.toHaveClass("is-collapsed");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });
});
