import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { KapiButton } from "../inputs/KapiButton";
import { KapiCollapse } from "./KapiCollapse";

describe("KapiCollapse", () => {
  /*
   * Se afirma sobre `inert` y `data-open`, no sobre `toBeVisible()`: jsdom no aplica CSS, así que
   * el `visibility: hidden` de la hoja no se ve desde acá. Misma convención que `KapiAccordion`.
   */
  it("cerrado marca `inert` y no lleva `data-open`; abierto, al revés", () => {
    const { container, rerender } = render(
      <KapiCollapse open={false}>
        <p>el formulario</p>
      </KapiCollapse>
    );
    const raiz = container.querySelector(".kapi-collapse")!;
    expect(raiz).toHaveAttribute("inert");
    expect(raiz).not.toHaveAttribute("data-open");
    rerender(
      <KapiCollapse open>
        <p>el formulario</p>
      </KapiCollapse>
    );
    expect(raiz).not.toHaveAttribute("inert");
    expect(raiz).toHaveAttribute("data-open");
  });

  /*
   * EL CONTENIDO SIGUE MONTADO, y es a propósito: desmontarlo tiraría el estado de un formulario a
   * medio llenar cada vez que se pliega, que es justo lo que un colapsable envuelve. El precio es
   * que hay que sacarlo del alcance del teclado y de los lectores a mano; de eso se encarga la
   * prueba de abajo.
   */
  it("el contenido no se desmonta al cerrar: no se pierde lo escrito", async () => {
    const user = userEvent.setup();
    const Caso = () => {
      const [abierto, setAbierto] = useState(true);
      return (
        <>
          <KapiButton onClick={() => setAbierto((v) => !v)}>alternar</KapiButton>
          <KapiCollapse open={abierto}>
            <input aria-label="nombre" defaultValue="" />
          </KapiCollapse>
        </>
      );
    };
    render(<Caso />);
    await user.type(screen.getByLabelText("nombre"), "Ana");
    await user.click(screen.getByRole("button", { name: "alternar" }));
    await user.click(screen.getByRole("button", { name: "alternar" }));
    expect(screen.getByLabelText("nombre")).toHaveValue("Ana");
  });

  /*
   * CERRADO ES INALCANZABLE. Un colapsable que sólo recorta con `overflow` deja el contenido en el
   * orden de tabulación y en el árbol de accesibilidad: se tabula "al vacío" y un lector lee un
   * formulario que nadie ve.
   */
  it("lo de adentro queda bajo el `inert` cuando está cerrado", () => {
    const { container } = render(
      <KapiCollapse open={false}>
        <KapiButton>adentro</KapiButton>
      </KapiCollapse>
    );
    // La misma regla que usa `focusLogic` del repo para saltearlos al tabular.
    expect(screen.getByRole("button", { name: "adentro" }).closest("[inert]")).toBe(
      container.querySelector(".kapi-collapse")
    );
  });

  it("abierto, nada lo saca del alcance", () => {
    render(
      <KapiCollapse open>
        <KapiButton>adentro</KapiButton>
      </KapiCollapse>
    );
    expect(screen.getByRole("button", { name: "adentro" }).closest("[inert]")).toBeNull();
  });

  it("acepta className, id y el resto de los atributos del div", () => {
    const { container } = render(
      <KapiCollapse open id="alta" className="mia" data-x="1">
        <p>x</p>
      </KapiCollapse>
    );
    const raiz = container.querySelector(".kapi-collapse");
    expect(raiz).toHaveAttribute("id", "alta");
    expect(raiz).toHaveClass("mia");
    expect(raiz).toHaveAttribute("data-x", "1");
  });

  it("sin violaciones de accesibilidad, abierto y cerrado", async () => {
    const abierto = render(
      <KapiCollapse open>
        <p>visible</p>
      </KapiCollapse>
    );
    expect(await axe(abierto.container)).toHaveNoViolations();
    abierto.unmount();
    const cerrado = render(
      <KapiCollapse open={false}>
        <p>oculto</p>
      </KapiCollapse>
    );
    expect(await axe(cerrado.container)).toHaveNoViolations();
  });
});
