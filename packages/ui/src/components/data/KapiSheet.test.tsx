import { createRef } from "react";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import {
  KapiSheet,
  KapiSheetBody,
  KapiSheetCell,
  KapiSheetFoot,
  KapiSheetHead,
  KapiSheetHeaderCell,
  KapiSheetRow
} from "./KapiSheet";

const Report = (props: Partial<React.ComponentProps<typeof KapiSheet>> = {}) => (
  <KapiSheet caption="Estado patrimonial" {...props}>
    <KapiSheetHead>
      <KapiSheetRow>
        <KapiSheetHeaderCell>Cuenta</KapiSheetHeaderCell>
        <KapiSheetHeaderCell align="end">Saldo</KapiSheetHeaderCell>
      </KapiSheetRow>
    </KapiSheetHead>
    <KapiSheetBody>
      <KapiSheetRow>
        <KapiSheetCell colSpan={2}>ACTIVO</KapiSheetCell>
      </KapiSheetRow>
      <KapiSheetRow>
        <KapiSheetHeaderCell>Caja</KapiSheetHeaderCell>
        <KapiSheetCell align="end">100</KapiSheetCell>
      </KapiSheetRow>
    </KapiSheetBody>
    <KapiSheetFoot>
      <KapiSheetRow>
        <KapiSheetHeaderCell>Total</KapiSheetHeaderCell>
        <KapiSheetCell align="end">100</KapiSheetCell>
      </KapiSheetRow>
    </KapiSheetFoot>
  </KapiSheet>
);

describe("KapiSheet", () => {
  it("dibuja la semántica real de una tabla: thead, tbody, tfoot, th y td", () => {
    renderKapi(<Report />);
    expect(screen.getByRole("table", { name: "Estado patrimonial" })).toBeInTheDocument();
    expect(screen.getAllByRole("rowgroup")).toHaveLength(3);
    expect(screen.getByRole("columnheader", { name: "Cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "ACTIVO" })).toHaveAttribute("colspan", "2");
  });

  it("reusa las clases de KapiTable en vez de inventar las suyas", () => {
    const { container } = renderKapi(<Report />);
    expect(container.querySelector(".kapi-tablewrap > table.kapi-table2")).not.toBeNull();
  });

  it("el `th` toma su `scope` del lugar donde está: col en el encabezado, row en el cuerpo y el pie", () => {
    renderKapi(<Report />);
    expect(screen.getByRole("columnheader", { name: "Saldo" })).toHaveAttribute("scope", "col");
    expect(screen.getByRole("rowheader", { name: "Caja" })).toHaveAttribute("scope", "row");
    expect(screen.getByRole("rowheader", { name: "Total" })).toHaveAttribute("scope", "row");
  });

  it("`scope` explícito gana", () => {
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetHeaderCell scope="col">Mandado</KapiSheetHeaderCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(screen.getByRole("columnheader", { name: "Mandado" })).toHaveAttribute("scope", "col");
  });

  it("`rowSpan` y `colSpan` pasan al elemento nativo", () => {
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell rowSpan={2}>A</KapiSheetCell>
            <KapiSheetCell>B</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetCell>C</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(screen.getByRole("cell", { name: "A" })).toHaveAttribute("rowspan", "2");
  });

  it("la leyenda es sólo para lectores de pantalla (recortada, no `display: none`)", () => {
    renderKapi(<Report />);
    const caption = screen.getByText("Estado patrimonial");
    expect(caption.tagName).toBe("CAPTION");
    expect(caption).toHaveClass("kapi-sr-only");
  });

  it("`maxHeight` acota el área con scroll, que es enfocable por teclado", () => {
    const { container } = renderKapi(<Report maxHeight={240} />);
    const wrap = container.querySelector(".kapi-tablewrap") as HTMLElement;
    expect(wrap.style.maxHeight).toBe("240px");
    expect(wrap).toHaveAttribute("tabindex", "0");
  });

  it("`layout` saca la semántica de datos: es una tabla de maquetación", () => {
    renderKapi(<Report layout />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getAllByRole("presentation").length).toBeGreaterThan(0);
  });

  it("`striped={false}` y `rowHover` son modificadores de clase de la tabla de la casa", () => {
    const { container } = renderKapi(<Report striped={false} rowHover density="card" />);
    const table = container.querySelector("table")!;
    expect(table).toHaveClass("kapi-table2--plain", "kapi-table2--hover", "kapi-table2--card");
  });

  it("`selected` marca la fila con la clase que ya usa KapiTable", () => {
    const { container } = renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow selected>
            <KapiSheetCell>A</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(container.querySelector("tr")).toHaveClass("is-selected");
  });

  it("`wrap` deja que la celda parta el texto en líneas", () => {
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell wrap>texto largo</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(screen.getByRole("cell")).toHaveClass("is-flex");
  });

  it("`shrink` ajusta la columna a su contenido en el encabezado y en la celda; por defecto no", () => {
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetHead>
          <KapiSheetRow>
            <KapiSheetHeaderCell>Nombre</KapiSheetHeaderCell>
            <KapiSheetHeaderCell shrink>Acciones</KapiSheetHeaderCell>
          </KapiSheetRow>
        </KapiSheetHead>
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell>Ana</KapiSheetCell>
            <KapiSheetCell shrink>Editar</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toHaveClass("is-shrink");
    expect(screen.getByRole("cell", { name: "Editar" })).toHaveClass("is-shrink");
    expect(screen.getByRole("columnheader", { name: "Nombre" })).not.toHaveClass("is-shrink");
    expect(screen.getByRole("cell", { name: "Ana" })).not.toHaveClass("is-shrink");
  });

  it("className, style, id y ref van a la superficie visible; el resto de atributos, a la tabla", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = renderKapi(
      <Report ref={ref} className="mia" id="rep" style={{ opacity: 0.9 }} data-x="1" aria-describedby="d" />
    );
    expect(ref.current).toBe(container.querySelector(".kapi-tablewrap"));
    expect(ref.current).toHaveClass("mia");
    expect(ref.current).toHaveAttribute("id", "rep");
    expect(container.querySelector("table")).toHaveAttribute("data-x", "1");
    expect(container.querySelector("table")).toHaveAttribute("aria-describedby", "d");
  });

  it("las filas y celdas aceptan className, ref y atributos nativos", () => {
    const rowRef = createRef<HTMLTableRowElement>();
    const cellRef = createRef<HTMLTableCellElement>();
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow ref={rowRef} className="r" data-r="1">
            <KapiSheetCell ref={cellRef} className="c" title="t">
              A
            </KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(rowRef.current).toHaveClass("r");
    expect(rowRef.current).toHaveAttribute("data-r", "1");
    expect(cellRef.current).toHaveClass("c");
    expect(cellRef.current).toHaveAttribute("title", "t");
  });

  it("la alineación lógica sigue la dirección del texto (`left`/`right` son alias)", () => {
    renderKapi(
      <KapiSheet caption="x">
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell align="end">R</KapiSheetCell>
            <KapiSheetCell align="center">C</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    );
    expect(screen.getByRole("cell", { name: "R" })).toHaveStyle({ textAlign: "end" });
    expect(screen.getByRole("cell", { name: "C" })).toHaveStyle({ textAlign: "center" });
  });

  it("un informe con celdas combinadas no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<Report />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("una tabla de maquetación tampoco", async () => {
    const { container } = renderKapi(<Report layout />);
    expect(await axe(container)).toHaveNoViolations();
  });
  describe("aviso de corte, igual que KapiTable", () => {
    /*
     * Una Sheet que desborda tiene que avisar que sigue a la derecha. Hasta 0.24.1 dibujaba la clase
     * `kapi-tablewrap` pero NO la lógica que le prende el difuminado, así que se cortaba a cuchillo en
     * el píxel del borde. La clase sale de `useTableEdges`, el mismo hook de `KapiTable`.
     */
    const conDesborde = (fn: () => void) => {
      const sw = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1000);
      try {
        fn();
      } finally {
        sw.mockRestore();
      }
    };
    const wrap = (container: HTMLElement) => container.querySelector(".kapi-tablewrap") as HTMLElement;

    it("difumina el borde cuando queda contenido a la derecha", () => {
      conDesborde(() => {
        const { container } = renderKapi(<Report />);
        expect(wrap(container)).toHaveClass("is-corta-derecha");
      });
    });

    it("no difumina cuando la tabla entra entera", () => {
      const { container } = renderKapi(<Report />);
      expect(wrap(container)).not.toHaveClass("is-corta-derecha");
    });

    it("la sombra del inicio se prende recién al scrollear", () => {
      conDesborde(() => {
        const { container } = renderKapi(<Report />);
        const el = wrap(container);
        expect(el).not.toHaveClass("is-shaded-start");
        Object.defineProperty(el, "scrollLeft", { configurable: true, value: 40 });
        fireEvent.scroll(el);
        expect(el).toHaveClass("is-shaded-start");
      });
    });

    it("el `ref` del consumidor sigue llegando al contenedor con scroll", () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = renderKapi(<Report ref={ref} />);
      expect(ref.current).toBe(wrap(container));
    });

    it("el `className` del consumidor se suma a las clases del contenedor", () => {
      const { container } = renderKapi(<Report className="mi-tabla" />);
      expect(wrap(container)).toHaveClass("mi-tabla");
      expect(wrap(container)).toHaveClass("kapi-tablewrap");
    });
  });
});
