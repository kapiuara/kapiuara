import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPanelItem, KapiPanelLabel, KapiPanelList, KapiPanelSearch } from "./KapiPanelParts";

describe("KapiPanelItem (DOM)", () => {
  it("sin `icon` el contenido queda igual que antes: hijos y luego `trailing`", () => {
    renderKapi(<KapiPanelItem trailing={<span data-testid="t">3</span>}>Bandeja</KapiPanelItem>);
    const button = screen.getByRole("button", { name: /^Bandeja/ });
    expect(button.querySelector(".kapi-ctxitem__icon")).toBeNull();
    expect(button.firstChild).toHaveTextContent("Bandeja");
    expect(button.lastChild).toBe(screen.getByTestId("t"));
  });

  it("`icon` va adelante en un contenedor aria-hidden y no cambia el nombre accesible", async () => {
    const { container } = renderKapi(
      <KapiPanelList>
        <KapiPanelItem active icon={<svg data-testid="ico" />} trailing={<span>3</span>}>
          Mi trabajo
        </KapiPanelItem>
      </KapiPanelList>
    );
    const button = screen.getByRole("button", { name: /^Mi trabajo/ });
    const icon = screen.getByTestId("ico").parentElement!;
    expect(icon).toHaveClass("kapi-ctxitem__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector(".kapi-ctxitem__lead")?.firstChild).toBe(icon);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiPanelSearch", () => {
  /*
   * Existe porque el panel tenía TODAS sus piezas como componente —lista, ítem, divisor, etiqueta,
   * ayuda— menos el buscador: ése sólo salía de `KapiContextSections`, el componente que toma los
   * ítems como datos. Quien componía el panel a mano con `KapiPanelItem` no tenía forma de llegar a
   * él, así que escribía `className="kapi-ctxsearch kapi-ctxsearch--input"` a dedo. Pasó en una app
   * real, y el síntoma de que algo faltaba es que el consumidor sabe el nombre de una clase interna.
   */
  it("se dibuja con la caja del panel", () => {
    const { container } = renderKapi(<KapiPanelSearch placeholder="Buscar persona…" />);
    const campo = container.querySelector("input");

    expect(campo).toHaveClass("kapi-ctxsearch", "kapi-ctxsearch--input");
    expect(campo).toHaveAttribute("type", "search");
  });

  /*
   * El nombre accesible sale del placeholder, con la MISMA regla que `KapiSearchChip`
   * (`searchChipName`): el marcado a mano escribía la frase dos veces —`placeholder="Buscar
   * persona…"` y `aria-label="Buscar persona"`— y dos strings que dicen lo mismo se desincronizan
   * en cuanto alguien edita uno.
   */
  it("deriva el nombre accesible del placeholder, sin la elipsis", () => {
    renderKapi(<KapiPanelSearch placeholder="Buscar persona…" />);

    expect(screen.getByRole("searchbox", { name: "Buscar persona" })).toBeInTheDocument();
  });

  it("un `aria-label` explícito le gana al placeholder", () => {
    renderKapi(<KapiPanelSearch placeholder="Buscar persona…" aria-label="Buscar en el área" />);

    expect(screen.getByRole("searchbox", { name: "Buscar en el área" })).toBeInTheDocument();
  });

  it("sin placeholder ni `aria-label` igual tiene nombre", () => {
    renderKapi(<KapiPanelSearch />);

    expect(screen.getByRole("searchbox", { name: "Buscar" })).toBeInTheDocument();
  });

  it("pasa el evento del input, como el resto de los envoltorios nativos", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiPanelSearch placeholder="Buscar…" onChange={onChange} />);

    await user.type(screen.getByRole("searchbox"), "a");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]?.target?.value).toBe("a");
  });
});

describe("KapiPanelList con títulos de grupo", () => {
  it("dos grupos con título en una lista comparten UN indicador, que es el que viaja entre grupos", () => {
    const { container } = renderKapi(
      <KapiPanelList>
        <KapiPanelLabel>Trabajo</KapiPanelLabel>
        <KapiPanelItem active>Firmas</KapiPanelItem>
        <KapiPanelLabel>Administración</KapiPanelLabel>
        <KapiPanelItem>Usuarios</KapiPanelItem>
      </KapiPanelList>
    );
    expect(container.querySelectorAll(".kapi-ctxlist")).toHaveLength(1);
    expect(container.querySelectorAll(".kapi-ctxlist__indicator")).toHaveLength(1);
  });

  it("el título que no es el primero, o que sigue a otra lista, lleva margen superior de un token; el primero no", () => {
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "../navigation/ctxList.css"),
      "utf8"
    );
    expect(css).toMatch(
      /\.kapi-ctxlist > :not\(\.kapi-ctxlist__indicator\) ~ \.kapi-ct,\s*\.kapi-ctxlist \+ \.kapi-ctxlabel\s*\{\s*margin-block-start: var\(--kapi-space-\d+\);/
    );
  });
});
