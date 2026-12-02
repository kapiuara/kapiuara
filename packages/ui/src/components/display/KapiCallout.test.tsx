import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiCallout, type KapiCalloutTone } from "./KapiCallout";

describe("KapiCallout", () => {
  it("es una nota estática: `role=note`, sin región viva ni anuncio de alerta", async () => {
    const { container } = renderKapi(
      <KapiCallout title="Antes de empezar">Necesitas el legajo.</KapiCallout>
    );
    const nota = screen.getByRole("note");
    expect(nota.tagName).toBe("DIV");
    expect(nota).toHaveTextContent("Antes de empezar");
    expect(nota).toHaveTextContent("Necesitas el legajo.");
    // Contenido de documentación: no interrumpe al lector de pantalla ni se anuncia al montar.
    expect(nota).not.toHaveAttribute("aria-live");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("default `info`, y el tono se lee también sin color: un prefijo sólo para lectores", () => {
    renderKapi(<KapiCallout>Texto</KapiCallout>);
    const nota = screen.getByRole("note");
    expect(nota.className).toContain("kapi-callout--info");
    expect(nota.querySelector(".kapi-sr-only")?.textContent).toBe("Nota: ");
  });

  it.each<[KapiCalloutTone, string]>([
    ["info", "Nota: "],
    ["success", "Consejo: "],
    ["warning", "Atención: "],
    ["danger", "Peligro: "]
  ])("tono %s: su clase, su ícono y su prefijo", (tone, prefijo) => {
    renderKapi(<KapiCallout tone={tone}>x</KapiCallout>);
    const nota = screen.getByRole("note");
    expect(nota.className).toContain(`kapi-callout--${tone}`);
    expect(nota.querySelector(".kapi-callout__ico svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(nota.querySelector(".kapi-sr-only")?.textContent).toBe(prefijo);
  });

  it("`icon={false}` lo oculta y un nodo propio lo reemplaza, decorativo", () => {
    const { rerender } = renderKapi(<KapiCallout icon={false}>x</KapiCallout>);
    expect(screen.getByRole("note").querySelector(".kapi-callout__ico")).toBeNull();
    rerender(<KapiCallout icon={<span data-testid="propio">★</span>}>x</KapiCallout>);
    const ico = screen.getByTestId("propio").parentElement;
    expect(ico?.className).toContain("kapi-callout__ico");
    expect(ico?.getAttribute("aria-hidden")).toBe("true");
  });

  it("`labels` pisa el prefijo del tono", () => {
    renderKapi(
      <KapiCallout tone="warning" labels={{ warning: "Ojo" }}>
        x
      </KapiCallout>
    );
    expect(screen.getByRole("note").querySelector(".kapi-sr-only")?.textContent).toBe("Ojo: ");
  });

  it("passthrough, `classNames` por parte y `ref` al `<div>`", () => {
    const ref = createRef<HTMLDivElement>();
    renderKapi(
      <KapiCallout
        ref={ref}
        id="c1"
        data-x="1"
        className="mia"
        title="T"
        classNames={{ root: "r", icon: "i", body: "b", title: "t", content: "c" }}
      >
        x
      </KapiCallout>
    );
    const nota = screen.getByRole("note");
    expect(ref.current).toBe(nota);
    expect(nota.id).toBe("c1");
    expect(nota.dataset.x).toBe("1");
    expect(nota.className).toContain("mia");
    expect(nota.className).toContain("r");
    expect(nota.querySelector(".kapi-callout__title")?.className).toContain("t");
    expect(nota.querySelector(".kapi-callout__content")?.className).toContain("c");
  });

  it("contenido rico de documento dentro de `.kapi-prose` sigue siendo accesible", async () => {
    const { container } = renderKapi(
      <article className="kapi-prose">
        <KapiCallout tone="danger" title="No borres el legajo">
          <p>
            Antes, exporta con <code>pnpm export</code> y revisa la <a href="#guia">guía</a>.
          </p>
          <ul>
            <li>Uno</li>
            <li>Dos</li>
          </ul>
        </KapiCallout>
      </article>
    );
    expect(screen.getByRole("note").querySelector("ul")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});
