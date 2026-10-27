import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { renderKapi } from "../src/test/renderKapi";
import { App } from "./App";
import { CATALOG } from "./catalog";
import { SCREEN_GROUP } from "./views/screens";

// `getByRole` throws on a second match: the picker is drawn exactly once per screen.
const picker = () => screen.getByRole("button", { name: /^Pantalla: / });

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

      await user.click(picker());
      const menu = await screen.findByRole("menu");
      const items = within(menu).getAllByRole("menuitem");

      // The active item announces itself (sr-only text); the others add nothing to their label.
      expect(items.map((el) => el.textContent)).toEqual(
        screens.map((s) => (s.id === id ? `Pantalla actual${s.label}` : s.label))
      );
    }
  );

  it("elegir una pantalla navega a ella y desde ahí se puede seguir", async () => {
    window.location.hash = `#/${SCREEN_GROUP}/${screens[0]!.id}`;
    const { user } = renderKapi(<App />);

    for (const target of screens.slice(1)) {
      await user.click(picker());
      await user.click(await screen.findByRole("menuitem", { name: target.label }));
      expect(window.location.hash).toBe(`#/${SCREEN_GROUP}/${target.id}`);
      // The picker is still drawn exactly once, and its accessible name contains the new screen's label.
      await waitFor(() => expect(picker()).toHaveAccessibleName(`Pantalla: ${target.label}`));
    }
    // El presupuesto no es decorativo. Este test recorre TODAS las pantallas en un solo `it`, con dos
    // clicks de `userEvent` y un `waitFor` por cada una sobre la App entera montada: 944 ms con la máquina
    // libre, el más caro del archivo por un orden de magnitud. Con los 5 s de default se lo vio caer por
    // timeout en la suite completa (vitest corre los archivos en paralelo y satura la máquina) sin que
    // hubiera nada roto. El costo crece con la cantidad de pantallas, así que sumar una lo acerca al borde.
  }, 20_000);
});
