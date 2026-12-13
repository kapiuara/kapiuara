import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPageHeader } from "./KapiPageHeader";

/*
 * Sin layout en jsdom: los anchos se simulan por clase (acción 120, ⋯ 40, gap 0). El ancho de la
 * cabecera lo pone cada prueba. Prueba la regla, no el pintado.
 */
let headerWidth = 0;
const original = HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const width = this.classList.contains("kapi-pageheader")
      ? headerWidth
      : this.classList.contains("kapi-overflow")
        ? 40
        : this.parentElement?.classList.contains("kapi-pageheader__actions")
          ? 120
          : 0;
    return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0 } as DOMRect;
  };
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = original;
  headerWidth = 0;
});

const actions = (
  <>
    <button type="button">Exportar</button>
    <button type="button">Clonar</button>
    <button type="button">Cambiar estado</button>
    <button type="button">Nueva designación</button>
  </>
);

describe("KapiPageHeader · actions on one row", () => {
  it("with room (or no measure) every action is in view and there is no ⋯", () => {
    renderKapi(<KapiPageHeader title="Grupo" actions={actions} />);
    for (const name of ["Exportar", "Clonar", "Cambiar estado", "Nueva designación"])
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Más acciones" })).not.toBeInTheDocument();
  });

  it("on a desktop the first actions that do not fit go behind ⋯ instead of wrapping alone", async () => {
    headerWidth = 700; // 420 para acciones: tres de 120 y el ⋯ entran, cuatro no
    const { user, container } = renderKapi(<KapiPageHeader title="Grupo" actions={actions} />);
    expect(screen.queryByRole("button", { name: "Exportar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nueva designación" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    expect(screen.getByRole("button", { name: "Exportar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("on a narrow header only the last (primary) action stays, with ⋯ and the back arrow inline", async () => {
    headerWidth = 360;
    const onClone = vi.fn();
    const { user } = renderKapi(
      <KapiPageHeader
        title="Grupo"
        back={{ onClick: () => {} }}
        actions={
          <>
            <button type="button" onClick={onClone}>
              Duplicar
            </button>
            {actions}
          </>
        }
      />
    );
    const header = document.querySelector(".kapi-pageheader")!;
    expect(header.querySelectorAll(".kapi-pageheader__actions > button:not(.kapi-overflow)")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Nueva designación" })).toBeInTheDocument();
    expect(header.firstElementChild).toHaveClass("kapi-pageheader__back");
    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(screen.getByRole("button", { name: "Duplicar" }));
    expect(onClone).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Duplicar" })).not.toBeInTheDocument();
  });

  it("a single action never gets a ⋯, however narrow", () => {
    headerWidth = 300;
    renderKapi(<KapiPageHeader title="Grupo" actions={<button type="button">Guardar</button>} />);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Más acciones" })).not.toBeInTheDocument();
  });
});
