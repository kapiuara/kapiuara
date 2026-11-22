import type { CSSProperties } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiRoot } from "../layout/KapiRoot";
import { KapiIconTile } from "./KapiIconTile";
import { KapiStat } from "./KapiStat";
import { KapiSparkline } from "../data/KapiSparkline";
import { KapiAnnotation } from "./KapiAnnotation";
import { KapiProgress } from "../feedback/KapiProgress";
import { KapiSlider } from "../inputs/KapiSlider";
import { KapiTag } from "./KapiTag";

/*
 * UNA FAMILIA DE COLOR PROPIA ANDA EN TODOS, NO EN ALGUNOS.
 *
 * `toneFamilies` es el mecanismo con el que cada sistema pone SU color en la librería. Andaba en 5
 * componentes de 22: una marca servía en un badge y no en una etiqueta ni en un mosaico de ícono,
 * que son los que más se usan para mostrar identidad.
 *
 * Y lo que hacía antes era peor que rechazarla: emitía `kapi-<bloque>--<nombre>`, una clase que no
 * existe en ningún CSS. O sea que ACEPTABA la familia y no pintaba nada.
 */
const FAMILIAS = { ucuBlue: { color: "#0B2545" } };

const CASOS = [
  {
    nombre: "KapiTag",
    caja: ".kapi-tag",
    familia: "kapi-tag--family",
    render: (p: object) => <KapiTag {...p}>X</KapiTag>
  },
  {
    nombre: "KapiIconTile",
    caja: ".kapi-icontile",
    familia: "kapi-icontile--family",
    render: (p: object) => <KapiIconTile {...p} icon={null} aria-label="X" />
  },
  {
    nombre: "KapiStat",
    caja: ".kapi-statcard",
    familia: "kapi-statcard--family",
    render: (p: object) => <KapiStat {...p} label="Activos" value={7} />
  },
  {
    nombre: "KapiProgress",
    caja: ".kapi-progress",
    familia: "kapi-progress--family",
    render: (p: object) => <KapiProgress {...p} value={40} />
  },
  {
    nombre: "KapiAnnotation",
    caja: ".kapi-annotation",
    familia: "kapi-annotation--family",
    render: (p: object) => (
      <KapiAnnotation {...p} info="Qué es">
        término
      </KapiAnnotation>
    )
  },
  {
    nombre: "KapiSlider",
    caja: ".kapi-slider",
    familia: "kapi-slider--family",
    // La clase va en la raíz y las variables en el `<input type="range">`, que es lo que se pinta.
    cajaStyle: ".kapi-slider input",
    render: (p: object) => <KapiSlider {...p} aria-label="S" />
  }
];

describe("familias de tono propias de la app", () => {
  for (const { nombre, caja, familia, render, cajaStyle } of CASOS as Array<
    (typeof CASOS)[number] & { cajaStyle?: string }
  >) {
    it(`${nombre}: usa la clase de familia y emite sus variables`, () => {
      const { container } = renderKapi(
        <KapiRoot toneFamilies={FAMILIAS}>{render({ tone: "ucuBlue" })}</KapiRoot>
      );
      const el = container.querySelector(caja);
      expect(el, `no encontré ${caja}`).not.toBeNull();
      expect(el!.className).toContain(familia);
      expect(container.querySelector(cajaStyle ?? caja)!.getAttribute("style")).toContain("--kapi-tone");
    });

    it(`${nombre}: un tono de la librería sigue igual`, () => {
      const { container } = renderKapi(render({ tone: "danger" }));
      expect(container.querySelector(caja)!.className).not.toContain(familia);
    });

    /* La precedencia se prueba con una variable que COLISIONA: una cualquiera pasa en los dos órdenes. */
    it(`${nombre}: el \`style\` del consumidor gana en la MISMA variable`, () => {
      const { container } = renderKapi(
        <KapiRoot toneFamilies={FAMILIAS}>
          {render({ tone: "ucuBlue", style: { "--kapi-tone": "rgb(1, 2, 3)" } as CSSProperties })}
        </KapiRoot>
      );
      expect(container.querySelector(cajaStyle ?? caja)!.getAttribute("style")).toContain("rgb(1, 2, 3)");
    });
  }
});

/*
 * `KapiSparkline` no arma una clase: su tono arma `var(--kapi-<tono>)` para el trazo. Con una
 * familia eso daba `var(--kapi-miMarca)`, una variable que no existe, así que la línea se quedaba
 * sin color en vez de tomar el de la marca.
 */
describe("KapiSparkline con una familia", () => {
  it("el trazo usa la variable de la familia, no una inexistente", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={FAMILIAS}>
        <KapiSparkline values={[1, 4, 2, 7]} tone={"ucuBlue" as never} />
      </KapiRoot>
    );
    const caja = container.querySelector(".kapi-sparkline")!;
    expect(caja.getAttribute("style")).toContain("var(--kapi-tone)");
    expect(caja.getAttribute("style")).not.toContain("var(--kapi-ucuBlue)");
  });

  it("un tono de la librería sigue igual", () => {
    const { container } = renderKapi(<KapiSparkline values={[1, 4, 2, 7]} tone="danger" />);
    expect(container.querySelector(".kapi-sparkline")!.getAttribute("style")).toContain("var(--kapi-danger)");
  });
});
