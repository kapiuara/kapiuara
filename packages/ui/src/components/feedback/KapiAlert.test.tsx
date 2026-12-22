import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { alertRole, KapiAlert } from "./KapiAlert";

describe("alertRole", () => {
  it("danger es alert (asertivo); el resto status (cortés)", () => {
    expect(alertRole("danger")).toBe("alert");
    expect(alertRole("warning")).toBe("status");
    expect(alertRole("info")).toBe("status");
    expect(alertRole("success")).toBe("status");
  });
  it("el override gana", () => {
    expect(alertRole("warning", "alert")).toBe("alert");
    expect(alertRole("danger", "status")).toBe("status");
    expect(alertRole("danger", "none")).toBeUndefined();
  });
});

describe("KapiAlert (DOM)", () => {
  it("danger se anuncia como alert", () => {
    renderKapi(<KapiAlert tone="danger" title="Error al guardar" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error al guardar");
  });

  it("info/success/warning son status", () => {
    renderKapi(
      <>
        <KapiAlert tone="info">Info</KapiAlert>
        <KapiAlert tone="success">Ok</KapiAlert>
        <KapiAlert tone="warning">Ojo</KapiAlert>
      </>
    );
    expect(screen.getAllByRole("status")).toHaveLength(3);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("role se puede pisar (incluido 'none' para contenido estático)", () => {
    renderKapi(
      <>
        <KapiAlert tone="warning" role="alert">
          Sesión por vencer
        </KapiAlert>
        <KapiAlert tone="info" role="none">
          Ayuda estática
        </KapiAlert>
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sesión por vencer");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiAlert tone="danger" title="Error" />
        <KapiAlert tone="info">Info</KapiAlert>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiAlert: icon y onClose (DOM)", () => {
  it("sin `icon` dibuja el ícono del tono (comportamiento previo)", () => {
    const { container } = renderKapi(<KapiAlert tone="success">Ok</KapiAlert>);
    expect(container.querySelector("svg.kapi-alert__ico")).not.toBeNull();
  });

  it("`icon={false}` oculta el ícono", () => {
    const { container } = renderKapi(
      <KapiAlert tone="info" icon={false}>
        Sin ícono
      </KapiAlert>
    );
    expect(container.querySelector(".kapi-alert__ico")).toBeNull();
  });

  it("`icon` propio reemplaza al del tono", () => {
    const { container } = renderKapi(
      <KapiAlert tone="info" icon={<span data-testid="propio">★</span>}>
        Propio
      </KapiAlert>
    );
    const ico = container.querySelector(".kapi-alert__ico");
    expect(ico).not.toBeNull();
    expect(ico).toContainElement(screen.getByTestId("propio"));
    expect(container.querySelector("svg.kapi-alert__ico")).toBeNull();
  });

  it("`onClose` dibuja un botón de cierre nombrado que lo llama", async () => {
    const onClose = vi.fn();
    const { user, container } = renderKapi(
      <KapiAlert tone="warning" title="Atención" onClose={onClose}>
        Revisa los datos
      </KapiAlert>
    );
    await user.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin `onClose` no hay botón de cierre", () => {
    renderKapi(<KapiAlert tone="warning">Revisa</KapiAlert>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("`labels.close` cambia el nombre del botón", () => {
    renderKapi(
      <KapiAlert onClose={() => {}} labels={{ close: "Descartar" }}>
        Aviso
      </KapiAlert>
    );
    expect(screen.getByRole("button", { name: "Descartar" })).toBeInTheDocument();
  });

  it("la X reporta `close-button`, su único camino de cierre", async () => {
    // KapiAlert está exento de la regla que exige más de una razón justamente porque tiene un solo
    // camino: no tiene fondo ni escucha Escape. El test fija que ése sea el que reporta.
    const onClose = vi.fn();
    const { user } = renderKapi(<KapiAlert tone="info" title="Guardado" onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(onClose).toHaveBeenLastCalledWith("close-button");
  });

  it("`className` se une a las clases propias", () => {
    renderKapi(
      <KapiAlert tone="danger" className="extra" role="alert">
        Error
      </KapiAlert>
    );
    expect(screen.getByRole("alert")).toHaveClass("kapi-alert", "kapi-alert--danger", "extra");
  });
});

/* `tone="neutral"`: a note that is not news (a page's rules, how a form works). Consumers used
   `info`, which paints blue and says «something happened». */
describe('KapiAlert tone="neutral"', () => {
  it("is a status with the neutral background and the muted icon", async () => {
    const { container } = renderKapi(<KapiAlert tone="neutral">Cómo funciona</KapiAlert>);
    const root = screen.getByRole("status");
    expect(root).toHaveClass("kapi-alert--neutral");
    expect(alertRole("neutral")).toBe("status");
    expect(container.querySelector(".kapi-alert__ico")?.getAttribute("stroke")).toBe("var(--kapi-muted)");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiAlert titleAs", () => {
  it("sin titleAs el título no es un encabezado; con titleAs entra en el esquema de la página", async () => {
    const { rerender, container } = renderKapi(<KapiAlert title="Inscripción cerrada">x</KapiAlert>);
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(
      <KapiAlert title="Inscripción cerrada" titleAs="h2">
        x
      </KapiAlert>
    );
    const h = screen.getByRole("heading", { level: 2, name: "Inscripción cerrada" });
    expect(h).toHaveClass("kapi-alert__title");
    expect(h.parentElement).toHaveClass("kapi-alert__body");
    expect(screen.getByRole("status")).toHaveTextContent("Inscripción cerrada");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("titleAs sin title no dibuja nada", () => {
    renderKapi(<KapiAlert titleAs="h3">Solo mensaje</KapiAlert>);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

describe("KapiAlert · acción", () => {
  it("la acción va en su propia caja, después del texto y antes de la X", () => {
    renderKapi(
      <KapiAlert
        title="Hay actas sin cerrar"
        action={<button type="button">Ver actas</button>}
        onClose={() => {}}
      >
        Ciérralas antes del lunes.
      </KapiAlert>
    );
    const box = screen.getByRole("button", { name: "Ver actas" }).parentElement!;
    expect(box).toHaveClass("kapi-alert__action");
    expect(box.previousElementSibling).toHaveClass("kapi-alert__body");
    expect(box.nextElementSibling).toHaveClass("kapi-alert__close");
  });

  it("sin acción no hay caja vacía", () => {
    const { container } = renderKapi(<KapiAlert title="Listo" />);
    expect(container.querySelector(".kapi-alert__action")).toBeNull();
  });

  it("en un aviso angosto la acción baja bajo el texto (container query de 480px)", () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiAlert.css"), "utf8");
    expect(css).toMatch(
      /@container kapi-alert \(max-width: 479px\)\s*\{\s*\.kapi \.kapi-alert__action\s*\{[^}]*flex: 1 1 100%/
    );
  });
});
