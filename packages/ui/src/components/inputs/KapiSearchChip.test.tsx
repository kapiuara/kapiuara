import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSearchChip, type KapiSearchChipProps } from "./KapiSearchChip";
import { KapiSelect } from "./KapiSelect";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import type { KapiLabelOverrides } from "../locale/labelRegistry";

const PLACEHOLDER = "Buscar por mesa, materia o fecha…";

type ChipProps = Partial<Omit<KapiSearchChipProps, "value" | "onChange">>;

const Controlled = ({
  onText,
  initial = "",
  ...props
}: ChipProps & { onText?: (t: string) => void; initial?: string }) => {
  const [value, setValue] = useState(initial);
  return (
    <KapiSearchChip
      placeholder={PLACEHOLDER}
      {...props}
      value={value}
      onChange={(event) => {
        onText?.(event.target.value);
        setValue(event.target.value);
      }}
    />
  );
};

const field = (name: string | RegExp = "Buscar por mesa, materia o fecha") =>
  screen.getByRole("searchbox", { name });
const clearButton = () => screen.queryByRole("button", { name: "Limpiar la búsqueda" });

describe("KapiSearchChip (DOM)", () => {
  it("refleja el valor que le pasan y avisa cada tecla con el evento del input", async () => {
    const onText = vi.fn();
    const { user } = renderKapi(<Controlled onText={onText} />);
    expect(field()).toHaveValue("");
    await user.type(field(), "ana");
    expect(onText.mock.calls.map(([t]) => t)).toEqual(["a", "an", "ana"]);
    expect(field()).toHaveValue("ana");
  });

  it("el valor viene de la prop: sin onChange que lo guarde, el campo no cambia", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSearchChip value="fijo" onChange={onChange} placeholder={PLACEHOLDER} />
    );
    await user.type(field(), "x");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field()).toHaveValue("fijo");
  });

  // El nombre accesible NO puede depender del placeholder: desaparece justo cuando hay texto.
  it("se nombra con el placeholder sin su elipsis, y el nombre sobrevive al texto tipeado", async () => {
    const { user } = renderKapi(<Controlled />);
    expect(field()).toHaveAttribute("aria-label", "Buscar por mesa, materia o fecha");
    await user.type(field(), "ana");
    expect(field()).toBeInTheDocument();
    expect(field()).toHaveAttribute("placeholder", PLACEHOLDER);
  });

  it("un aria-label propio le gana al derivado", () => {
    renderKapi(<Controlled aria-label="Buscar mesas de examen" />);
    expect(screen.getByRole("searchbox", { name: "Buscar mesas de examen" })).toBeInTheDocument();
  });

  it("sin placeholder usa los textos por defecto para la pista y para el nombre", () => {
    renderKapi(<Controlled placeholder={undefined} />);
    const input = screen.getByRole("searchbox", { name: "Buscar" });
    expect(input).toHaveAttribute("placeholder", "Buscar…");
  });

  it("el botón de limpiar aparece sólo con texto, vacía el campo y deja el foco en el input", async () => {
    const onText = vi.fn();
    const { user } = renderKapi(<Controlled onText={onText} />);
    expect(clearButton()).not.toBeInTheDocument();

    await user.type(field(), "ana");
    expect(clearButton()).toBeInTheDocument();

    await user.click(clearButton()!);
    expect(onText).toHaveBeenLastCalledWith("");
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    expect(clearButton()).not.toBeInTheDocument();
  });

  it("el botón de limpiar se alcanza con el teclado", async () => {
    const { user } = renderKapi(<Controlled initial="ana" />);
    field().focus();
    await user.tab();
    expect(clearButton()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(field()).toHaveValue("");
  });

  it("deshabilitado: el input no recibe texto, no se ofrece limpiar y la caja se pinta apagada", async () => {
    const onText = vi.fn();
    const { user, container } = renderKapi(<Controlled initial="ana" disabled onText={onText} />);
    expect(field()).toBeDisabled();
    expect(clearButton()).not.toBeInTheDocument();
    await user.type(field(), "x");
    expect(onText).not.toHaveBeenCalled();
    expect(field()).toHaveValue("ana");
    expect(container.querySelector(".kapi-searchchip")).toHaveClass("is-disabled");
  });

  it("de sólo lectura tampoco ofrece limpiar", () => {
    renderKapi(<Controlled initial="ana" readOnly />);
    expect(clearButton()).not.toBeInTheDocument();
  });

  // Lo único que el componente promete: la caja es la MISMA que la del chip de KapiSelect.
  it("usa la caja `.kapi-filterchip` del chip de KapiSelect, no una propia", () => {
    const { container } = renderKapi(
      <div className="kapi-filters">
        <Controlled />
        <KapiSelect
          variant="chip"
          value="Todos"
          options={[
            { value: "Todos", label: "Todos" },
            { value: "Activos", label: "Activos" }
          ]}
          chipLabel="Estado"
        />
      </div>
    );
    const boxes = container.querySelectorAll(".kapi-filterchip");
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toHaveClass("kapi-searchchip");
  });

  it("un clic en la caja (la lupa, el padding) enfoca el input", async () => {
    const { user, container } = renderKapi(<Controlled />);
    await user.click(container.querySelector(".kapi-searchchip")!);
    expect(field()).toHaveFocus();
  });

  it("con onSubmit, Enter lo llama con el texto y no envía el form que lo contiene", async () => {
    const onSubmit = vi.fn();
    const onFormSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onFormSubmit}>
        <Controlled onSubmit={onSubmit} initial="ana" />
      </form>
    );
    await user.type(field(), "{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("ana");
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  it("sin onSubmit, Enter queda como lo deja el navegador (envía el form)", async () => {
    const onFormSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <form onSubmit={onFormSubmit}>
        <Controlled initial="ana" />
      </form>
    );
    await user.type(field(), "{Enter}");
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it("el onKeyDown del consumidor corre primero y con preventDefault se saltea el onSubmit", async () => {
    const onSubmit = vi.fn();
    const { user } = renderKapi(
      <Controlled initial="ana" onSubmit={onSubmit} onKeyDown={(e) => e.preventDefault()} />
    );
    await user.type(field(), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("pasa los atributos nativos al input y className/style a la caja visible", () => {
    const { container } = renderKapi(
      <Controlled name="q" required className="scr__search" style={{ flex: 1 }} data-testid="q" />
    );
    const input = field();
    expect(input).toHaveAttribute("name", "q");
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("data-testid", "q");
    const box = container.querySelector(".kapi-searchchip") as HTMLElement;
    expect(box).toHaveClass("scr__search");
    expect(box).toHaveStyle({ flexGrow: "1" });
    expect(input).not.toHaveClass("scr__search");
  });

  it("onBlur y ref llegan al input, que es el enfocable", async () => {
    const onBlur = vi.fn();
    let node: HTMLInputElement | null = null;
    const { user } = renderKapi(
      <>
        <Controlled onBlur={onBlur} ref={(el: HTMLInputElement | null) => void (node = el)} />
        <button type="button">Otro</button>
      </>
    );
    expect(node).toBe(field());
    await user.click(field());
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("los textos salen del provider y la prop labels le gana", () => {
    const EN: KapiLabelOverrides = {
      searchChip: { placeholder: "Search…", search: "Search", clear: "Clear search" }
    };
    const { unmount } = renderKapi(
      <KapiLocaleProvider locale="en" labels={EN}>
        <Controlled placeholder={undefined} initial="ana" />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveAttribute("placeholder", "Search…");
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
    unmount();

    renderKapi(
      <KapiLocaleProvider locale="en" labels={EN}>
        <Controlled placeholder={undefined} initial="ana" labels={{ clear: "Reset" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (vacío, con texto y deshabilitado)", async () => {
    const { user, container } = renderKapi(<Controlled />);
    expect(await axe(container)).toHaveNoViolations();
    await user.type(field(), "ana");
    expect(await axe(container)).toHaveNoViolations();
    const off = renderKapi(<Controlled initial="ana" disabled />);
    expect(await axe(off.container)).toHaveNoViolations();
  });
});

describe("KapiSearchChip con una búsqueda en curso (`loading`)", () => {
  const spinner = (c: HTMLElement) => c.querySelector(".kapi-searchchip .kapi-spinner");
  const lens = (c: HTMLElement) => c.querySelector("svg.kapi-searchchip__icon");

  it("cambia la lupa por el disco, lo avisa y deja seguir escribiendo y limpiar", async () => {
    const { user, container } = renderKapi(<Controlled loading initial="an" />);
    // Como `KapiInput`: recién a los 150 ms, para que una respuesta rápida no parpadee.
    expect(spinner(container)).toBeNull();
    await waitFor(() => expect(spinner(container)).not.toBeNull());
    expect(lens(container)).toBeNull();
    expect(field()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Buscando…");
    await user.type(field(), "a");
    expect(field()).toHaveValue("ana");
    expect(clearButton()).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin la prop sigue la lupa y no hay región de estado", () => {
    const { container } = renderKapi(<Controlled />);
    expect(spinner(container)).toBeNull();
    expect(lens(container)).not.toBeNull();
    expect(field()).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("el aviso sale de `labels`", async () => {
    renderKapi(<Controlled loading labels={{ searching: "Consultando" }} />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Consultando"));
  });
});

describe("el campo encoge en una fila angosta", () => {
  /*
   * ES UN GATE DE CSS Y NO DE COMPORTAMIENTO, y por eso se chequea el archivo y no el DOM: jsdom no
   * aplica hojas de estilo, así que montar el componente y leer el computado devolvería el default
   * del navegador falso y pasaría con el bug puesto.
   *
   * El bug: la regla declaraba `min-width: 120px` mientras su propio comentario decía que
   * `min-width: 0` lo deja encogerse. Un flex item no baja de su `min-width`, así que en una fila
   * de filtros angosta el chip empujaba a los de al lado en vez de ceder. Lo encontró la revisión,
   * con dos lentes distintas señalando lo mismo desde dos ángulos: una vio el comentario que
   * contradice su regla, la otra vio que el campo no puede encoger.
   */
  it("`min-width` del input es 0, como dice su comentario", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiSearchChip.css"), "utf8");
    const regla = /\.kapi-searchchip__input\s*\{([^}]*)\}/.exec(css);
    expect(regla, "no se encontró la regla del input").not.toBeNull();
    expect(regla![1]).toMatch(/min-width:\s*0\s*;/);
  });
});
