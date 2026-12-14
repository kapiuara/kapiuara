import { act, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { KapiContextSlot } from "./KapiContextSlot";
import { KapiShell } from "./KapiShell";
import { useKapiPanelCollapse } from "./panelCollapse";

/*
 * 2.29.0: a dense detail screen (an acta) asks for the navigation panel to fold while it is mounted,
 * and it comes back as it was when the screen goes. The fold is only a view: the slot never changes
 * its `open` nor calls `onOpenChange`, so whatever the app stores from it is never overwritten.
 */
const Dense = ({ active = true }: { active?: boolean }) => {
  useKapiPanelCollapse(active);
  return <p>Acta</p>;
};

const App = ({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) => {
  const [screens, setScreens] = useState({ a: false, b: false });
  return (
    <KapiShell
      panel={
        <KapiContextSlot title="Navegación" {...(onOpenChange ? { onOpenChange } : {})}>
          <p>ítems</p>
        </KapiContextSlot>
      }
    >
      <button type="button" onClick={() => setScreens((s) => ({ ...s, a: !s.a }))}>
        A
      </button>
      <button type="button" onClick={() => setScreens((s) => ({ ...s, b: !s.b }))}>
        B
      </button>
      {screens.a && <Dense />}
      {screens.b && <Dense />}
    </KapiShell>
  );
};

const slotEl = () => screen.getByRole("complementary", { name: "Navegación" }).closest(".kapi-ctxslot")!;

describe("useKapiPanelCollapse", () => {
  afterEach(() => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false })));

  it("folds the panel while the screen is mounted and restores it when it goes, without onOpenChange", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<App onOpenChange={onOpenChange} />);
    expect(slotEl()).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).not.toHaveClass("is-collapsed");
    // The app's own state (what it would persist) never heard of the fold.
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("several requests are counted: the panel comes back when the last one goes", async () => {
    const { user } = renderKapi(<App />);
    await user.click(screen.getByRole("button", { name: "A" }));
    await user.click(screen.getByRole("button", { name: "B" }));
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "B" }));
    expect(slotEl()).not.toHaveClass("is-collapsed");
  });

  it("expanding it by hand during the visit wins until the screen goes; the next visit folds again", async () => {
    const { user } = renderKapi(<App />);
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).toHaveClass("is-collapsed");
    await user.click(screen.getAllByRole("button", { name: "Desplegar panel" })[0]!);
    expect(slotEl()).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).not.toHaveClass("is-collapsed");
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).toHaveClass("is-collapsed");
  });

  it("a panel the person had folded stays folded after the screen goes", async () => {
    const { user } = renderKapi(<App />);
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    await user.click(screen.getByRole("button", { name: "A" }));
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl()).toHaveClass("is-collapsed");
  });

  it("does nothing on a phone, where the panel is a drawer", async () => {
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<App onOpenChange={onOpenChange} />);
    const before = slotEl().className;
    await user.click(screen.getByRole("button", { name: "A" }));
    expect(slotEl().className).toBe(before);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("outside a KapiShell it is a no-op", () => {
    expect(() => renderKapi(<Dense />)).not.toThrow();
  });
});
