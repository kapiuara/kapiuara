import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { renderKapi } from "../src/test/renderKapi";
import { App } from "./App";
import { CATALOG } from "./catalog";
import { SCREEN_GROUP } from "./views/screens";

// Some screens draw the chrome twice (panel and header; CSS hides one per breakpoint, jsdom hides none).
const openPicker = (user: ReturnType<typeof renderKapi>["user"]) =>
  user.click(screen.getAllByRole("button", { name: /Cambiar de pantalla/ })[0]!);

const screens = CATALOG.find((g) => g.id === SCREEN_GROUP)!.sections;

// Screens replace the catalog panel with their own, so the catalog list never shows for this group.
// Entering by hash (as the visual gates do) hides that: this test only uses what the user can click.
describe("Pantallas del demo (alcanzabilidad)", () => {
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it.each(screens.map((s) => [s.id, s.label] as const))(
    "desde «%s» el selector ofrece todas las pantallas",
    async (id) => {
      window.location.hash = `#/${SCREEN_GROUP}/${id}`;
      const { user } = renderKapi(<App />);

      await openPicker(user);
      const menu = await screen.findByRole("menu");
      const offered = within(menu)
        .getAllByRole("menuitem")
        .map((el) => el.textContent);

      expect(offered).toEqual(screens.map((s) => s.label));
    }
  );

  it("elegir una pantalla navega a ella y desde ahí se puede seguir", async () => {
    window.location.hash = `#/${SCREEN_GROUP}/${screens[0]!.id}`;
    const { user } = renderKapi(<App />);

    for (const target of screens.slice(1)) {
      await openPicker(user);
      await user.click(await screen.findByRole("menuitem", { name: target.label }));
      expect(window.location.hash).toBe(`#/${SCREEN_GROUP}/${target.id}`);
      // The new screen drew its own chrome again, and the picker now names it.
      await waitFor(() =>
        expect(screen.getAllByRole("button", { name: /Cambiar de pantalla/ })[0]).toHaveTextContent(
          target.label
        )
      );
    }
  });
});
