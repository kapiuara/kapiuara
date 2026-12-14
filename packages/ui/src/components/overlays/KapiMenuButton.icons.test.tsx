import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiMenuButton } from "./KapiMenuButton";

/*
 * 2.29.0: in a menu where some items have an icon and others do not, the labels did not line up
 * (the icon was drawn inline and nothing kept its place). When any item has an icon, every item
 * without one keeps an empty slot of the same width; in development the mixed menu warns.
 */
const open = async (items: Parameters<typeof KapiMenuButton>[0]["items"]) => {
  const { user } = renderKapi(<KapiMenuButton label="Acciones" items={items} />);
  await user.click(screen.getByRole("button", { name: "Acciones" }));
};

describe("KapiMenuButton · icon column", () => {
  afterEach(() => vi.restoreAllMocks());

  it("an item without an icon keeps the icon's place when another item has one", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await open([
      { id: "a", label: "Verificar firmas", icon: <svg data-testid="ico" /> },
      { id: "b", label: "Compartir" }
    ]);
    const plain = screen.getByRole("menuitem", { name: "Compartir" });
    const gap = plain.querySelector(".kapi-ctxmenu__icongap");
    expect(gap).not.toBeNull();
    expect(gap).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.getByRole("menuitem", { name: "Verificar firmas" }).querySelector(".kapi-ctxmenu__icongap")
    ).toBeNull();
  });

  it("a menu with no icons reserves nothing and does not warn", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await open([
      { id: "a", label: "Uno" },
      { id: "b", label: "Dos" }
    ]);
    expect(document.querySelector(".kapi-ctxmenu__icongap")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("a mixed menu warns in development, naming the items without an icon", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await open([
      { id: "a", label: "Verificar firmas", icon: <svg /> },
      { id: "b", label: "Compartir" },
      { sep: true },
      { header: "Otros" }
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("Compartir");
  });
});
