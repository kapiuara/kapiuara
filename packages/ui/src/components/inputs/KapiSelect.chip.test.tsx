import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { Filter } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiSelect, selectClasses } from "./KapiSelect";

const options = [
  { value: "activo", label: "Activo" },
  { value: "baja", label: "Baja" }
];

describe("selectClasses con chip", () => {
  it("el chip usa la caja del chip de filtro del sistema y no la del campo", () => {
    const cls = selectClasses({ chip: true, open: true, disabled: true, className: "extra" }).split(" ");
    expect(cls).toEqual(
      expect.arrayContaining([
        "kapi-filterchip",
        "kapisel--chip",
        "kapisel--open",
        "kapisel--disabled",
        "extra"
      ])
    );
    expect(cls).not.toContain("kapisel");
    expect(cls).not.toContain("kapisel--md");
  });

  it("sin chip no cambia", () => {
    expect(selectClasses({})).toBe("kapisel kapisel--md");
  });
});

describe('KapiSelect variant="chip"', () => {
  it("dibuja ícono y rótulo dentro del chip, con búsqueda, y el rótulo nombra al control", () => {
    const { container } = renderKapi(
      <KapiSelect
        variant="chip"
        chipLabel="Estado"
        icon={<Filter size={14} data-testid="ico" />}
        options={options}
        defaultValue="activo"
      />
    );
    const combo = screen.getByRole("combobox", { name: "Estado" });
    expect(combo.tagName).toBe("INPUT");
    const root = container.querySelector(".kapisel--chip")!;
    expect(root).toHaveClass("kapi-filterchip");
    expect(root).toContainElement(screen.getByTestId("ico"));
    expect(root.querySelector(".kapisel__chiplabel")).toHaveTextContent("Estado:");
    expect(root.querySelector(".kapisel__single")).toHaveTextContent("Activo");
  });

  it("elige con el teclado y avisa con el valor", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSelect variant="chip" label="Estado" options={options} defaultValue="activo" onChange={onChange} />
    );
    screen.getByRole("combobox", { name: "Estado" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("baja");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("searchable explícito sigue mandando", () => {
    const { container } = renderKapi(
      <KapiSelect variant="chip" label="Estado" searchable options={options} />
    );
    expect(container.querySelector("input[type=text]")).not.toBeNull();
  });

  it("dentro de un KapiField, el rótulo del campo gana", () => {
    renderKapi(
      <KapiField label="Situación">
        <KapiSelect variant="chip" chipLabel="Estado" options={options} />
      </KapiField>
    );
    expect(screen.getByRole("combobox", { name: "Situación" })).toBeInTheDocument();
  });

  it("dentro de un KapiField SIN rótulo, chipLabel sigue nombrando al control (regresión)", async () => {
    const { container } = renderKapi(
      <KapiField help="Filtra la lista">
        <KapiSelect variant="chip" chipLabel="Estado" options={options} />
      </KapiField>
    );
    expect(screen.getByRole("combobox", { name: "Estado" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el ícono y el rótulo sólo se dibujan en el chip", () => {
    const { container } = renderKapi(
      <KapiSelect label="Estado" aria-label="Estado" icon={<span data-testid="ico" />} options={options} />
    );
    expect(container.querySelector(".kapisel__chiplabel")).toBeNull();
    expect(screen.queryByTestId("ico")).toBeNull();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapi(
      <KapiSelect variant="chip" label="Estado" options={options} defaultValue="activo" />
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("combobox", { name: "Estado" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});

/*
 * El ícono del chip lo pinta el DESIGN SYSTEM, no cada pantalla.
 *
 * `KapiSearchChip` ya lo hace: su CSS dice que la lupa en primario «la pone el design system, no
 * cada pantalla» porque `color="var(--kapi-primary)"` era un literal repetido a mano. El chip de
 * `KapiSelect` quedó del otro lado, así que los dos chips de UNA MISMA fila de filtros se pintaban
 * distinto salvo que el consumidor se acordara de pasar el color.
 *
 * Y no se acordaban: en el propio demo, 4 de los chips con ícono no lo pasaban.
 */
describe("ícono del chip", () => {
  it("va envuelto para que el design system pueda pintarlo", () => {
    const { container } = renderKapi(
      <KapiSelect
        variant="chip"
        chipLabel="Sede"
        icon={<Filter />}
        options={[{ value: "a", label: "A" }]}
        value="a"
      />
    );
    const envoltorio = container.querySelector(".kapisel__icon");

    expect(envoltorio).not.toBeNull();
    expect(envoltorio?.querySelector("svg")).not.toBeNull();
  });

  it("sin ícono no deja el envoltorio vacío ocupando lugar", () => {
    const { container } = renderKapi(
      <KapiSelect variant="chip" chipLabel="Sede" options={[{ value: "a", label: "A" }]} value="a" />
    );

    expect(container.querySelector(".kapisel__icon")).toBeNull();
  });

  /*
   * jsdom no resuelve `var()` ni aplica hojas, así que el color se verifica en la FUENTE. Lo que
   * se pinta de verdad lo cubre `visual/a11y.spec.ts`, que corre en Chromium con los estilos
   * puestos; acá lo que se fija es que nadie cambie el token por un color suelto.
   */
  it("el CSS lo pinta con el token primario, igual que la lupa de `KapiSearchChip`", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiSelect.css"), "utf8");
    const regla = /\.kapisel__icon\s*\{[^}]*\}/.exec(css)?.[0] ?? "";

    expect(regla, "falta la regla de `.kapisel__icon`").not.toBe("");
    expect(regla).toContain("color: var(--kapi-primary)");
  });
});

/*
 * Etiquetas largas: el menú ENVUELVE y el chip RECORTA, y las dos mitades se fijan acá.
 *
 * MEDIDO con una carrera real de 206 caracteres, en Chromium a 1440px:
 *  - el menú quedaba en 1379px y su borde derecho caía en x=2161, o sea 721px FUERA de la pantalla;
 *  - el chip quedaba en 1038px —toda la fila de filtros— y la fila crecía a 107px de alto.
 *
 * Después: menú 430px con la etiqueta en tres líneas, chip 320px con elipsis.
 *
 * jsdom no hace layout ni resuelve `var()`, así que esto se verifica en la FUENTE; lo que se pinta
 * de verdad lo cubre Chromium en `visual/`.
 */
describe("etiquetas largas", () => {
  const css = readFileSync(join(import.meta.dirname, "KapiSelect.css"), "utf8");
  /** El bloque de declaraciones del selector, buscado por texto para no pelear con el escapado. */
  const regla = (selector: string) => {
    const desde = css.indexOf(`${selector} {`);
    if (desde === -1) return "";
    return css.slice(desde, css.indexOf("}", desde) + 1);
  };

  /*
   * El techo va en la OPCIÓN y NO en `.kapisel__menu--hug`, y no es una preferencia de estilo:
   * `min-width` le gana a `max-width` (el valor usado es `max(min-width, min(max-width, width))`),
   * así que un `max-width` al lado del `min-width: max-content` no hace NADA. Medido: con el tope
   * puesto en el menú, seguía en 1379px, idéntico a no tener nada.
   */
  it("el techo del menú está en la opción, que es donde surte efecto", () => {
    expect(regla(".kapisel__menu--hug .kapisel__opt")).toContain("max-width");

    const menu = regla(".kapisel__menu--hug");
    expect(menu).toContain("min-width: max-content");
    // Lo único que puede llevar acá es el recorte al viewport; cualquier otro techo es inútil.
    const techos = [...menu.matchAll(/max-width:\s*([^;]+);/g)].map((m) => m[1]?.trim());
    expect(
      techos,
      "un `max-width` acá no hace nada mientras esté el `min-width: max-content`: va en la opción"
    ).toEqual(["calc(100vw - 16px)"]);
  });

  it("la opción envuelve, no recorta: la diferencia suele estar al final de la etiqueta", () => {
    expect(regla(".kapisel__menu--hug .kapisel__opt")).not.toContain("text-overflow");
  });

  /* `.kapisel__single` ya tenía la elipsis; lo que faltaba era el techo que la activa. */
  it("el chip tiene techo propio, no sólo el de su contenedor", () => {
    const chip = regla(".kapisel--chip.kapi-filterchip");

    expect(chip).toContain("max-width: min(100%,");
    expect(css).toContain("text-overflow: ellipsis");
  });
});

describe("KapiSelect chip · valor largo y rótulo", () => {
  it("el valor lleva el texto entero en `title`, para cuando la elipsis lo corta", () => {
    const largo = [{ value: "s2", label: "Segundo cuatrimestre 2026 · Plan 2019" }];
    const { container } = renderKapi(
      <KapiSelect variant="chip" chipLabel="Período lectivo" options={largo} value="s2" onChange={() => {}} />
    );
    expect(container.querySelector(".kapisel__single")).toHaveAttribute(
      "title",
      "Segundo cuatrimestre 2026 · Plan 2019"
    );
  });

  it("el rótulo del chip no parte línea", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiSelect.css"), "utf8");
    const rule = css.slice(
      css.indexOf(".kapisel__chiplabel {"),
      css.indexOf("}", css.indexOf(".kapisel__chiplabel {"))
    );
    expect(rule).toContain("white-space: nowrap");
  });
});

/*
 * Un chip con valor cuya opción todavía no llegó (las opciones se cargan después, la página abrió con
 * `?carrera=126`) mostraba el valor crudo, angosto, y al llegar el nombre crecía hasta su techo: los
 * filtros de al lado se corrían 172px. Mientras el valor no tiene opción, el chip reserva su techo.
 */
describe("KapiSelect chip con un valor sin opción todavía", () => {
  it("se marca pendiente mientras su opción no llegó, y deja de estarlo cuando llega", () => {
    const { container, rerender } = renderKapi(
      <KapiSelect variant="chip" chipLabel="Carrera" options={[]} value="126" onChange={() => {}} />
    );
    const chip = container.querySelector(".kapisel--chip")!;
    expect(chip).toHaveClass("kapisel--pending");
    rerender(
      <KapiSelect
        variant="chip"
        chipLabel="Carrera"
        options={[{ value: "126", label: "Abogacía" }]}
        value="126"
        onChange={() => {}}
      />
    );
    expect(container.querySelector(".kapisel--chip")).not.toHaveClass("kapisel--pending");
  });

  it("sin valor, o fuera del chip, no se marca", () => {
    const { container } = renderKapi(
      <>
        <KapiSelect variant="chip" chipLabel="Plan" options={[]} value="" onChange={() => {}} />
        <KapiSelect label="Carrera" options={[]} value="126" onChange={() => {}} />
      </>
    );
    expect(container.querySelector(".kapisel--pending")).toBeNull();
  });

  it("el pendiente reserva el techo del chip con un ancho sin porcentaje, que su campo también mide", () => {
    const css = readFileSync(join(__dirname, "KapiSelect.css"), "utf8");
    const at = css.indexOf(".kapisel--chip.kapisel--pending {");
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(at, css.indexOf("}", at))).toContain("width: var(--kapi-select-chip-max, 20rem);");
  });
});

/* El chip busca, como todos los selects (decisión del dueño): `searchable={false}` lo apaga. */
describe("KapiSelect chip con búsqueda", () => {
  const sedes = [
    { value: "1", label: "Sede Norte" },
    { value: "2", label: "Sede Concepción del Uruguay" }
  ];

  it("busca por defecto: el combobox es un campo de texto y filtra al tipear", async () => {
    const { user } = renderKapi(<KapiSelect variant="chip" chipLabel="Sede" options={sedes} />);
    const combo = screen.getByRole("combobox", { name: "Sede" });
    expect(combo.tagName).toBe("INPUT");
    await user.click(combo);
    await user.keyboard("conc");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Sede Concepción del Uruguay"]);
    await user.keyboard("{Enter}");
    expect(combo).toHaveValue("");
  });

  it("searchable={false} lo deja sin búsqueda", () => {
    renderKapi(<KapiSelect variant="chip" chipLabel="Sede" searchable={false} options={sedes} />);
    expect(screen.getByRole("combobox", { name: "Sede" }).tagName).not.toBe("INPUT");
  });

  it("con loadOptions busca en el servidor con lo tipeado", async () => {
    const load = vi.fn(async (q: string) => sedes.filter((s) => s.label.toLowerCase().includes(q)));
    const { user } = renderKapi(
      <KapiSelect variant="chip" chipLabel="Sede" loadOptions={load} loadDelay={0} />
    );
    await user.click(screen.getByRole("combobox", { name: "Sede" }));
    await user.keyboard("norte");
    expect(await screen.findByRole("option", { name: "Sede Norte" })).toBeInTheDocument();
    expect(load).toHaveBeenLastCalledWith("norte", expect.anything());
  });

  it("es accesible con la búsqueda", async () => {
    const { container } = renderKapi(<KapiSelect variant="chip" chipLabel="Sede" options={sedes} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el campo de búsqueda no aporta ancho al chip, ni vacío ni con texto", () => {
    const css = readFileSync(join(__dirname, "KapiSelect.css"), "utf8");
    const at = css.indexOf(".kapisel--chip .kapisel__input {");
    expect(at).toBeGreaterThan(-1);
    const rule = css.slice(at, css.indexOf("}", at));
    expect(rule).toContain("contain: inline-size;");
    expect(rule).toContain("min-width: 0;");
    // `field-sizing: content` hacía crecer el chip letra a letra al tipear.
    expect(css).not.toMatch(/field-sizing:\s*content;/);
  });
});
