import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: string; name: string };
const columns = [{ key: "name" as const, label: "Nombre" }];
const filasDeCarga = (container: HTMLElement) => container.querySelectorAll("tbody tr").length;

/*
 * El esqueleto tiene que ocupar el lugar de lo que viene, no un número fijo.
 *
 * MEDIDO en una app real, con 20 filas por página y la tabla en modo `fill`: el `tbody` pasaba de
 * 1240px con datos a 200px cargando. La tarjeta mantiene su alto —eso lo sostiene `fill`— pero
 * adentro el área se vacía, el scroll interno desaparece y vuelve, y al llegar los datos todo
 * salta. Se ve como «cuatro o cinco filas grises y después la tabla entera».
 *
 * El número correcto no es una constante mejor elegida: es el `pageSize`, porque es exactamente lo
 * que la página siguiente va a dibujar. Con eso el alto antes y después es el mismo y no hay salto.
 */
describe("filas del esqueleto", () => {
  it("por defecto son tantas como las de la página que viene", () => {
    const { container } = renderKapi(
      <KapiTable<Row>
        columns={columns}
        rows={[]}
        loading
        pagination={{ page: 1, pageSize: 20, total: 400, onPageChange: vi.fn() }}
      />
    );

    expect(filasDeCarga(container)).toBe(20);
  });

  it("sin paginado se queda en el default chico, que es lo único que se puede saber", () => {
    const { container } = renderKapi(<KapiTable<Row> columns={columns} rows={[]} loading />);

    expect(filasDeCarga(container)).toBe(5);
  });

  it("`loadingRows` explícito le gana al tamaño de página", () => {
    const { container } = renderKapi(
      <KapiTable<Row>
        columns={columns}
        rows={[]}
        loading
        loadingRows={3}
        pagination={{ page: 1, pageSize: 20, total: 400, onPageChange: vi.fn() }}
      />
    );

    expect(filasDeCarga(container)).toBe(3);
  });

  /* `0` sigue significando «en vez del esqueleto, el mensaje de carga», y el paginado no lo pisa. */
  it("`loadingRows={0}` sigue mostrando el mensaje, no veinte filas", () => {
    const { container } = renderKapi(
      <KapiTable<Row>
        columns={columns}
        rows={[]}
        loading
        loadingRows={0}
        pagination={{ page: 1, pageSize: 20, total: 400, onPageChange: vi.fn() }}
      />
    );

    expect(filasDeCarga(container)).toBe(1);
    expect(container.querySelector("tbody .kapi-sk")).toBeNull();
  });
});

/*
 * Sin filas, la tabla ocupa el alto que le dejaron, para que el estado vacío quede CENTRADO.
 *
 * MEDIDO con la tabla en `fill` y sin resultados: el área de filas medía 657px y el mensaje ocupaba
 * 45px arriba de todo, con 600px de blanco debajo. Poner un `KapiEmpty` —con su ícono y su título,
 * que es lo que corresponde— se veía igual de desamparado: el problema no era el contenido sino
 * que la celda no tenía alto. Con la regla, la celda pasa a 616px, que es el área menos el
 * encabezado.
 *
 * jsdom no hace layout, así que esto se verifica en la FUENTE; lo pintado lo cubre Chromium.
 */
describe("alto del estado vacío", () => {
  const css = readFileSync(join(import.meta.dirname, "KapiTable.css"), "utf8");

  it("la tabla ocupa el alto sólo cuando dibuja una fila de estado", () => {
    expect(css).toContain(".kapi-table2:has(.kapi-table-staterow)");

    /*
     * El acote es lo importante, no el `height`. Un `height: 100%` sin `:has` estira las FILAS de
     * verdad: medido con tres filas, cada una se repartía el alto en vez de quedarse en sus 62px.
     */
    const sinAcotar = /\.kapi-table2\s*\{[^}]*height:\s*100%/.test(css);
    expect(sinAcotar, "`height: 100%` sin el `:has` estira las filas de una tabla con datos").toBe(false);
  });

  it("la celda de estado se centra en ese alto", () => {
    const regla = css.slice(css.indexOf(".kapi-table2 .kapi-table-state {"));
    expect(regla.slice(0, regla.indexOf("}"))).toContain("vertical-align: middle");
  });
});

/*
 * `clamp`: una celda de listado tiene un alto CONOCIDO.
 *
 * MEDIDO en una app real, con nombres de carrera largos y la columna en `flex`: una fila quedaba
 * en 296px al lado de otras de 62. Un listado es para RECORRER, y una fila que crece sola rompe el
 * recorrido de forma impredecible — el alto de la tabla pasa a depender de qué le tocó a esa
 * página.
 *
 * POR QUÉ LO DECIDE LA COLUMNA Y NO LA APP. Esa app lo había resuelto con una clase propia en su
 * CSS, y una limpieza no relacionada se la llevó puesta sin que nada lo cazara: las filas
 * volvieron a crecer y todo seguía «viéndose normal». Que una celda no pueda estirar su fila sin
 * límite es una propiedad de la TABLA; dejarla afuera obliga a cada consumidor a redescubrirla.
 */
describe("clamp de celda", () => {
  const columnas = [{ key: "name" as const, label: "Nombre", clamp: 2 }];
  const filas = [{ id: "r1", name: "x".repeat(400) }];

  it("acota la celda a las líneas pedidas", () => {
    const { container } = renderKapi(
      <KapiTable<{ id: string; name: string }> columns={columnas} rows={filas} keyField="id" />
    );
    const celda = container.querySelector("tbody .kapi-cell-clamp");

    expect(celda).not.toBeNull();
    expect((celda as HTMLElement).style.getPropertyValue("--kapi-cell-lines")).toBe("2");
  });

  it("sin `clamp` no envuelve la celda: una columna corta no paga nada", () => {
    const { container } = renderKapi(
      <KapiTable<{ id: string; name: string }>
        columns={[{ key: "name", label: "Nombre" }]}
        rows={filas}
        keyField="id"
      />
    );

    expect(container.querySelector(".kapi-cell-clamp")).toBeNull();
  });

  it("el CSS acota por líneas y recorta lo que sobra", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiTable.css"), "utf8");
    const regla = css.slice(css.indexOf(".kapi-cell-clamp {"));
    const cuerpo = regla.slice(0, regla.indexOf("}"));

    expect(cuerpo).toContain("-webkit-line-clamp: var(--kapi-cell-lines");
    expect(cuerpo).toContain("overflow: hidden");
  });
});

describe("KapiTable stale: recarga en segundo plano", () => {
  const filas: Row[] = [
    { id: "1", name: "Ana" },
    { id: "2", name: "Beto" }
  ];

  it("conserva las filas, las marca viejas y avisa aria-busy; sin stale, nada", () => {
    const { container, rerender } = renderKapi(<KapiTable rows={filas} columns={columns} />);
    const shell = () => container.querySelector(".kapi-table-shell");
    expect(shell()).not.toHaveClass("kapi-table-shell--stale");
    expect(shell()).not.toHaveAttribute("aria-busy");
    rerender(<KapiTable rows={filas} columns={columns} stale />);
    expect(shell()).toHaveClass("kapi-table-shell--stale");
    expect(shell()).toHaveAttribute("aria-busy", "true");
    expect(filasDeCarga(container)).toBe(2);
    expect(container.textContent).toContain("Beto");
  });

  it("el CSS atenúa el cuerpo, no la cabecera", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiTable.css"), "utf8");
    expect(css).toMatch(/\.kapi-table-shell--stale \.kapi-table2 > tbody\s*\{\s*filter:\s*grayscale\(0\.7\)/);
  });
});
