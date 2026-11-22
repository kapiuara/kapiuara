import type { CSSProperties } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiRoot } from "../layout/KapiRoot";
import { KapiTag } from "./KapiTag";

/*
 * UNA FAMILIA DE COLOR PROPIA TIENE QUE ANDAR ACÁ TAMBIÉN.
 *
 * El conjunto de familias es de la app (`toneFamilies` en `KapiRoot`), y es el mecanismo con el que
 * cada sistema pone SU color en la librería. Andaba en cinco componentes de veintidós, así que una
 * marca propia servía en un badge y no en una etiqueta, que es su hermana directa.
 */
// `ucuBlue` es una de las familias que el repo declara en su ampliación de módulo.
const FAMILIAS = { ucuBlue: { color: "#0B2545" } };

describe("KapiTag con una familia de la app", () => {
  it("usa la clase de familia y emite sus variables de color", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={FAMILIAS}>
        <KapiTag tone="ucuBlue">Grado</KapiTag>
      </KapiRoot>
    );
    const tag = container.querySelector(".kapi-tag")!;
    expect(tag.className).toContain("kapi-tag--family");
    expect(tag.getAttribute("style")).toContain("--kapi-tone");
  });

  it("un tono de la librería sigue andando igual", () => {
    const { container } = renderKapi(<KapiTag tone="danger">Vencido</KapiTag>);
    const tag = container.querySelector(".kapi-tag")!;
    expect(tag.className).toContain("kapi-tag--danger");
    expect(tag.className).not.toContain("kapi-tag--family");
  });

  /* Un nombre sin registrar no puede romper ni pintar cualquier cosa: avisa y usa el default. */
  it("una familia SIN registrar avisa y se dibuja con el color por defecto", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = renderKapi(<KapiTag tone={"inventada" as never}>X</KapiTag>);
    expect(container.querySelector(".kapi-tag")!.className).not.toContain("kapi-tag--family");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("KapiTag"));
    warn.mockRestore();
  });

  /*
   * La precedencia se prueba con una variable que COLISIONA, no con una cualquiera: `opacity` pasa
   * en los dos órdenes y no prueba nada (lo descubrió una mutación que invirtió el spread).
   */
  it("el `style` del consumidor gana sobre el de la familia en la MISMA variable", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={FAMILIAS}>
        <KapiTag tone="ucuBlue" style={{ "--kapi-tone": "rgb(1, 2, 3)" } as CSSProperties}>
          Grado
        </KapiTag>
      </KapiRoot>
    );
    expect(container.querySelector(".kapi-tag")!.getAttribute("style")).toContain("rgb(1, 2, 3)");
  });
});
