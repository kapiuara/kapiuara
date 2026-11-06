import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "../inputs/KapiDatePicker";
import { KapiDateRangePicker } from "../inputs/KapiDateRangePicker";
import { KapiConfirm } from "./KapiConfirm";
import { KapiModal } from "./KapiModal";
import { KapiOffcanvas } from "./KapiOffcanvas";

describe("Escape en capas anidadas: cierra sólo la de arriba (DOM)", () => {
  it("un KapiConfirm dibujado dentro de un KapiModal: Escape cierra el confirm y deja el modal", async () => {
    const closeModal = vi.fn();
    const Owner = () => {
      const [asking, setAsking] = useState(false);
      return (
        <KapiModal open onClose={closeModal} title="Editar alumno">
          <button onClick={() => setAsking(true)}>Descartar</button>
          <KapiConfirm
            open={asking}
            title="¿Descartar los cambios?"
            message="Se pierde lo que escribiste."
            onClose={() => setAsking(false)}
            onConfirm={() => {}}
          />
        </KapiModal>
      );
    };
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByRole("dialog", { name: "¿Descartar los cambios?" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "¿Descartar los cambios?" })).not.toBeInTheDocument();
    expect(closeModal).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it("KapiDatePicker en un modal: Escape en el campo cierra el calendario; el segundo cierra el modal", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiModal open onClose={onClose} title="Licencia">
        <KapiDatePicker aria-label="Fecha" />
      </KapiModal>
    );
    await user.click(screen.getByLabelText("Fecha"));
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("KapiDateRangePicker en un offcanvas: Escape en el campo cierra el calendario; el segundo cierra el panel", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(
      <KapiOffcanvas open onClose={onClose} title="Filtros">
        <KapiDateRangePicker aria-label="Rango" />
      </KapiOffcanvas>
    );
    await user.click(screen.getByLabelText("Rango"));
    expect(screen.getAllByRole("grid").length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
