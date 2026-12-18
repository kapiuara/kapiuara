import { describe, expect, it } from "vitest";
import { fireEvent } from "@testing-library/react";
import { renderKapi } from "../../test/renderKapi";
import { axe } from "../../test/axe";
import { KapiAvatar } from "./KapiAvatar";

/*
 * Una URL de avatar puede fallar por 404, por red o porque el proveedor se cayó, y antes el avatar
 * quedaba con la imagen rota: tres apps consumidoras terminaron precargando la imagen por su cuenta
 * para pasarle `src` recién cuando cargaba, o sea el mismo parche escrito tres veces.
 */
describe("KapiAvatar · respaldo cuando la imagen falla", () => {
  it("vuelve a las iniciales", () => {
    const { container } = renderKapi(<KapiAvatar name="Ada Lovelace" src="/no-existe.png" />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("AL");
  });

  it("recupera el rótulo accesible al caer a iniciales", async () => {
    // Lo que hace que el arreglo ingenuo esté mal: con imagen, el avatar NO se declara `img`
    // (la alternativa la da el `alt`). Al caer a iniciales sin devolver el rol, quedarían
    // iniciales sin rótulo, que axe marca como violación seria.
    const { container } = renderKapi(<KapiAvatar name="Ada Lovelace" src="/no-existe.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    const raiz = container.querySelector(".kapi-avatar");
    expect(raiz).toHaveAttribute("role", "img");
    expect(raiz).toHaveAttribute("aria-label", "Ada Lovelace");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("reintenta con una URL distinta en vez de quedarse en iniciales para siempre", () => {
    const { container, rerender } = renderKapi(<KapiAvatar name="Ada Lovelace" src="/rota.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    rerender(<KapiAvatar name="Ada Lovelace" src="/nueva.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/nueva.png");
  });
});

describe("KapiAvatar · icon", () => {
  const icon = <svg data-testid="icono" />;

  it("reemplaza a las iniciales y conserva el nombre accesible", async () => {
    const { container, getByRole, getByTestId } = renderKapi(<KapiAvatar name="Mesa de ayuda" icon={icon} />);
    expect(getByRole("img", { name: "Mesa de ayuda" })).toContainElement(getByTestId("icono"));
    expect(container).not.toHaveTextContent(/./);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la imagen gana, y si falla se ve el ícono", () => {
    const { container, queryByTestId } = renderKapi(<KapiAvatar name="Grupo" src="/rota.png" icon={icon} />);
    expect(queryByTestId("icono")).toBeNull();
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(queryByTestId("icono")).not.toBeNull();
  });
});
