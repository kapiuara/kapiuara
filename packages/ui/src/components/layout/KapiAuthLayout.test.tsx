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

  it("`layout` centered marca la raíz y conserva los mismos landmarks", async () => {
    const { container, rerender } = renderKapi(
      <KapiAuthLayout brand={<span>Mi producto</span>} footer={<span>Pie</span>}>
        {form}
      </KapiAuthLayout>
    );
    const root = container.querySelector(".kapi-auth");
    expect(root).not.toHaveClass("kapi-auth--centered");
    rerender(
      <KapiAuthLayout
        layout="centered"
        className="mio"
        brand={<span>Mi producto</span>}
        footer={<span>Pie</span>}
      >
        {form}
      </KapiAuthLayout>
    );
    expect(root).toHaveClass("kapi-auth", "kapi-auth--centered", "mio");
    expect(screen.getByRole("banner")).toHaveTextContent("Mi producto");
    expect(screen.getByRole("main")).toContainElement(screen.getByRole("form", { name: "Ingresar" }));
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Pie");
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
    expect(root.style.getPropertyValue("--kapi-authlayout-form-width")).toBe("420px");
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

  it("la banda es un landmark (`banner`): axe con `region` prendida no deja nada afuera", async () => {
    renderKapi(
      <KapiAuthLayout brand="Marca" aside={<p>Acceso</p>} footer="Pie">
        {form}
      </KapiAuthLayout>
    );
    const banner = screen.getByRole("banner");
    expect(banner).toHaveClass("kapi-auth__band");
    expect(banner).toHaveTextContent("Marca");
    expect(await axe(document.body, { rules: { region: { enabled: true } } })).toHaveNoViolations();
  });

  it("volanta, titular con acento, bajada y acciones van en la banda; el <h1> sigue en el <main>", async () => {
    const { container } = renderKapi(
      <KapiAuthLayout
        brand="Marca"
        bandActions={<button type="button">Tema</button>}
        eyebrow="Acceso único"
        headline={
          <>
            Una cuenta para <em>todo</em>
          </>
        }
        lead="Ingresa con tu correo."
      >
        {form}
      </KapiAuthLayout>
    );
    const banner = screen.getByRole("banner");
    expect(banner.querySelector(".kapi-auth__eyebrow")).toHaveTextContent("Acceso único");
    const headline = banner.querySelector(".kapi-auth__headline")!;
    expect(headline.tagName).toBe("P");
    expect(headline.querySelector("em")).toHaveTextContent("todo");
    expect(banner.querySelector(".kapi-auth__lead")).toHaveTextContent("Ingresa con tu correo.");
    expect(banner.querySelector(".kapi-auth__actions")).toContainElement(
      screen.getByRole("button", { name: "Tema" })
    );
    expect(banner.querySelector("h1, h2")).toBeNull();
    expect(screen.getByRole("main")).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(await axe(document.body, { rules: { region: { enabled: true } } })).toHaveNoViolations();
  });

  it("sin volanta, titular, bajada ni acciones no deja cajas vacías", () => {
    const { container } = renderKapi(<KapiAuthLayout>{form}</KapiAuthLayout>);
    for (const parte of ["top", "actions", "copy", "eyebrow", "headline", "lead"]) {
      expect(container.querySelector(`.kapi-auth__${parte}`)).toBeNull();
    }
  });

  it("`formSurface` pone el formulario sobre una tarjeta; por defecto queda plano", () => {
    const { container, rerender } = renderKapi(<KapiAuthLayout>{form}</KapiAuthLayout>);
    const forma = () => container.querySelector(".kapi-auth__form")!;
    expect(forma()).not.toHaveClass("kapi-auth__form--card");
    rerender(<KapiAuthLayout formSurface="card">{form}</KapiAuthLayout>);
    expect(forma()).toHaveClass("kapi-auth__form--card");
    expect(forma()).toHaveAttribute("data-slot", "authLayout-form");
  });

  it("`formTitle` y `formSubtitle` encabezan el formulario dentro del <main>, con un <h1> por defecto", async () => {
    const { container } = renderKapi(
      <KapiAuthLayout formSurface="card" formTitle="Ingresar" formSubtitle="Usa tu correo institucional.">
        <form aria-label="Acceso">
          <label>
            Correo <input type="email" />
          </label>
        </form>
      </KapiAuthLayout>
    );
    const titulo = screen.getByRole("heading", { level: 1, name: "Ingresar" });
    expect(titulo).toHaveClass("kapi-auth__title");
    expect(titulo).toHaveAttribute("data-slot", "authLayout-title");
    const forma = container.querySelector(".kapi-auth__form")!;
    expect(forma).toContainElement(titulo);
    expect(screen.getByRole("main")).toContainElement(titulo);
    const bajada = screen.getByText("Usa tu correo institucional.");
    expect(bajada.tagName).toBe("P");
    expect(bajada).toHaveClass("kapi-auth__subtitle");
    // El encabezado va antes del formulario: es lo primero que lee quien salta al contenido.
    const intro = container.querySelector(".kapi-auth__intro")!;
    expect(intro).toContainElement(titulo);
    expect(intro).toContainElement(bajada);
    expect(forma.firstElementChild).toBe(intro);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`formTitleAs` baja el nivel cuando el marco vive dentro de otra página", () => {
    renderKapi(
      <KapiAuthLayout mainAs="section" formTitle="Ingresar" formTitleAs="h2">
        {null}
      </KapiAuthLayout>
    );
    expect(screen.getByRole("heading", { level: 2, name: "Ingresar" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("sin `formTitle` ni `formSubtitle` no dibuja el encabezado; sólo la bajada no inventa un título", () => {
    const { container, rerender } = renderKapi(<KapiAuthLayout>{form}</KapiAuthLayout>);
    expect(container.querySelector(".kapi-auth__intro")).toBeNull();
    rerender(<KapiAuthLayout formSubtitle="Sólo la bajada">{form}</KapiAuthLayout>);
    expect(container.querySelector(".kapi-auth__title")).toBeNull();
    expect(container.querySelector(".kapi-auth__subtitle")).toHaveTextContent("Sólo la bajada");
  });
});
