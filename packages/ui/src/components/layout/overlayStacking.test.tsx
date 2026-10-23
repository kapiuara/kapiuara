import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { KapiTour } from "../feedback/KapiTour";
import { KapiModal } from "../overlays/KapiModal";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccountMenu } from "./KapiAccountMenu";

const MenuInModal = () => {
  const [modal, setModal] = useState(true);
  const [menu, setMenu] = useState(false);
  return (
    <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
      <button type="button" onClick={() => setMenu(true)}>
        Cuenta
      </button>
      <KapiAccountMenu
        open={menu}
        onClose={() => setMenu(false)}
        user={{ name: "Ana Pérez", email: "a@b.c" }}
      />
    </KapiModal>
  );
};

const TourInModal = () => {
  const [modal, setModal] = useState(true);
  const [tour, setTour] = useState(false);
  return (
    <KapiModal open={modal} title="Editar alumno" onClose={() => setModal(false)}>
      <button type="button" id="paso" onClick={() => setTour(true)}>
        Iniciar
      </button>
      <KapiTour
        open={tour}
        onClose={() => setTour(false)}
        steps={[{ element: "#paso", title: "Primero", description: "Paso uno" }]}
      />
    </KapiModal>
  );
};

describe("Escape con overlays apilados (DOM)", () => {
  it("un Escape cierra solo el menú de cuenta y el modal sigue abierto", async () => {
    const { user } = renderKapi(<MenuInModal />);
    await user.click(screen.getByRole("button", { name: "Cuenta" }));
    expect(screen.getByRole("menu", { name: "Menú de cuenta" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toBeInTheDocument();
    // Un segundo Escape ya cierra el modal.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // Smoke test, no guarda de regresión: pasa también sin el `preventDefault` del tour, porque el
  // popover se portalea fuera del `<dialog>` y el `closest("dialog")` del polyfill de jsdom no lo ve.
  // El caso del menú de cuenta (arriba) sí falla sin el arreglo y es el que cubre la regresión.
  it("un Escape cierra solo el tour y el modal sigue abierto", async () => {
    const { user } = renderKapi(<TourInModal />);
    await user.click(screen.getByRole("button", { name: "Iniciar" }));
    expect(screen.getByRole("dialog", { name: "Primero" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Primero" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Editar alumno" })).toBeInTheDocument();
  });
});
