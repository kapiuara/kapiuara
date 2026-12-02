import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAuthLayout } from "./KapiAuthLayout";

const form = (
  <form aria-label="Ingresar">
    <h1>Ingresar</h1>
    <label>
      Correo <input type="email" />
    </label>
    <button type="submit">Continuar</button>
  </form>
);

describe("KapiAuthLayout (DOM)", () => {
  it("dibuja marca, texto de costado, formulario y pie, con un solo <main>", async () => {
    const { container } = renderKapi(
      <KapiAuthLayout
        brand={<span>Mi producto</span>}
        aside={<p>Accede a tus aplicaciones</p>}
        footer={<span>Conexión segura</span>}
      >
        {form}
      </KapiAuthLayout>
    );
    const main = screen.getByRole("main");
    expect(main).toHaveClass("kapi-auth__main");
    expect(main).toContainElement(screen.getByRole("form", { name: "Ingresar" }));
    expect(container.querySelector(".kapi-auth__brand")).toHaveTextContent("Mi producto");
    expect(container.querySelector(".kapi-auth__aside")).toHaveTextContent("Accede a tus aplicaciones");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Conexión segura");
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el <main> es destino de un salto: tabindex=-1 y el id que se pida", () => {
    renderKapi(<KapiAuthLayout mainId="contenido">{form}</KapiAuthLayout>);
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "contenido");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it("`mainAs` cambia el elemento del contenido cuando ya hay un <main> afuera", () => {
    const { container } = renderKapi(
      <main>
        <KapiAuthLayout mainAs="section">{form}</KapiAuthLayout>
      </main>
    );
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(container.querySelector("section.kapi-auth__main")).toHaveAttribute("tabindex", "-1");
  });

  it("sin brand, aside ni footer no deja cajas vacías", () => {
    const { container } = renderKapi(<KapiAuthLayout>{form}</KapiAuthLayout>);
    expect(container.querySelector(".kapi-auth__brand")).toBeNull();
    expect(container.querySelector(".kapi-auth__aside")).toBeNull();
    expect(container.querySelector(".kapi-auth__footer")).toBeNull();
    // La banda sigue: es la marca visual de la pantalla de acceso aunque no traiga contenido.
    expect(container.querySelector(".kapi-auth__band")).not.toBeNull();
  });

  it("`formWidth` fija el ancho de la columna del formulario", () => {
    const { container } = renderKapi(<KapiAuthLayout formWidth={420}>{form}</KapiAuthLayout>);
    const root = container.querySelector<HTMLElement>(".kapi-auth")!;
    expect(root.style.getPropertyValue("--kapi-auth-form")).toBe("420px");
  });

  it("passthrough: ref, className, id y style en la raíz; classNames por parte", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = renderKapi(
      <KapiAuthLayout
        ref={ref}
        className="mio"
        id="acceso"
        style={{ color: "red" }}
        classNames={{ band: "mi-banda", form: "mi-form" }}
        brand="Marca"
      >
        {form}
      </KapiAuthLayout>
    );
    const root = container.querySelector<HTMLElement>(".kapi-auth")!;
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("mio");
    expect(root).toHaveAttribute("id", "acceso");
    expect(root.style.color).toBe("red");
    expect(root).toHaveAttribute("data-slot", "authLayout");
    expect(container.querySelector(".kapi-auth__band")).toHaveClass("mi-banda");
    expect(container.querySelector(".kapi-auth__form")).toHaveClass("mi-form");
  });
});
