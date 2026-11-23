import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSpinner } from "./KapiSpinner";

describe("KapiSpinner", () => {
  it("se anuncia por el CONTENIDO de una región viva, que es lo que lee el lector", () => {
    const { getByRole } = renderKapi(<KapiSpinner />);
    const status = getByRole("status");
    // `status` no toma el nombre del contenido: lo que se anuncia al aparecer es el texto de
    // adentro, así que lo que hay que fijar es eso y no un `aria-label`.
    expect(status).toHaveTextContent("Cargando");
  });

  it("NO lleva `aria-busy`, que suprimiría el anuncio", () => {
    // Sobre una región viva, `aria-busy="true"` le dice al lector que espere a que termine de
    // cambiar antes de anunciar. Ponerlo acá apagaría justo lo que el componente existe para hacer;
    // `aria-busy` va en la zona que carga (la tabla, el panel), no en el indicador.
    const { getByRole } = renderKapi(<KapiSpinner />);
    expect(getByRole("status")).not.toHaveAttribute("aria-busy");
  });

  it("el texto propio reemplaza al del locale y se ve en pantalla si se pide", () => {
    const { getByRole, getByText } = renderKapi(<KapiSpinner label="Buscando trámites" labelVisible />);
    expect(getByRole("status")).toHaveTextContent("Buscando trámites");
    expect(getByText("Buscando trámites")).toBeInTheDocument();
  });

  it("sin `labelVisible` el texto existe sólo para el lector de pantalla", () => {
    const { getByText } = renderKapi(<KapiSpinner />);
    // `.kapi-sr-only` recorta a 1px en vez de `display:none`, que lo sacaría del árbol de a11y.
    expect(getByText("Cargando")).toHaveClass("kapi-sr-only");
  });

  it("`decorative` lo saca del árbol de accesibilidad", () => {
    // Para cuando el estado de carga ya lo anuncia otra cosa (un botón con `loading`, una tabla):
    // dos anuncios del mismo hecho es ruido para quien usa lector de pantalla.
    const { queryByRole, container } = renderKapi(<KapiSpinner decorative />);
    expect(queryByRole("status")).toBeNull();
    expect(container.querySelector(".kapi-spinner")).toHaveAttribute("aria-hidden", "true");
  });

  it("usa las clases que ya dibuja la hoja base, sin CSS nuevo", () => {
    const { container, rerender } = renderKapi(<KapiSpinner />);
    expect(container.querySelector(".kapi-spinner")).not.toHaveClass("kapi-spinner--sm");
    rerender(<KapiSpinner size="sm" />);
    expect(container.querySelector(".kapi-spinner")).toHaveClass("kapi-spinner--sm");
  });

  it("acepta className y atributos nativos sin pisar lo propio", () => {
    const { getByRole } = renderKapi(<KapiSpinner className="mio" id="carga" data-x="1" />);
    const status = getByRole("status");
    expect(status).toHaveClass("mio");
    expect(status).toHaveAttribute("id", "carga");
    expect(status).toHaveAttribute("data-x", "1");
  });

  it("sin violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiSpinner label="Cargando el listado" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
