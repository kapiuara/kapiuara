import { act, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTooltip } from "./KapiTooltip";

/**
 * `target` es el modo que pide la migración de los fronts Bootstrap: `UncontrolledTooltip
 * target={id}` tiene ~50 usos y NO envuelve a su disparador, así que envolverlo cambiaría el
 * layout de cada uno de esos lugares.
 */
describe("KapiTooltip · por id (`target`)", () => {
  it("se describe al elemento del id sin envolverlo", () => {
    const { container } = renderKapi(
      <>
        <button id="guardar" type="button">
          Guardar
        </button>
        <KapiTooltip target="guardar" label="Guarda y cierra" />
      </>
    );
    const boton = container.querySelector("#guardar")!;
    const burbuja = container.querySelector(".kapi-tip__bubble")!;

    expect(boton.getAttribute("aria-describedby")).toBe(burbuja.id);
    // Lo que importa de este modo: el botón sigue donde estaba, sin un `<span>` nuevo alrededor.
    expect(boton.parentElement).not.toHaveClass("kapi-tip");
  });

  it("suma el id al `aria-describedby` que el disparador ya tenía", () => {
    const { container } = renderKapi(
      <>
        <span id="ayuda">Formato: 20-12345678-9</span>
        <button id="cuit" type="button" aria-describedby="ayuda">
          CUIT
        </button>
        <KapiTooltip target="cuit" label="Sin puntos ni guiones" />
      </>
    );
    const boton = container.querySelector("#cuit")!;
    const burbuja = container.querySelector(".kapi-tip__bubble")!;
    expect(boton.getAttribute("aria-describedby")).toBe(`ayuda ${burbuja.id}`);
  });

  it("abre con el mouse sobre el disparador y cierra al salir", () => {
    const { container } = renderKapi(
      <>
        <button id="b" type="button">
          B
        </button>
        <KapiTooltip target="b" label="Hola" />
      </>
    );
    const boton = container.querySelector("#b")!;
    const tip = container.querySelector(".kapi-tip")!;

    expect(tip).not.toHaveAttribute("data-open");
    act(() => void boton.dispatchEvent(new MouseEvent("mouseenter", { bubbles: false })));
    expect(tip).toHaveAttribute("data-open");

    act(() => void boton.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false })));
    expect(tip).not.toHaveAttribute("data-open");
  });

  it("Escape lo descarta, como en el modo que envuelve (WCAG 1.4.13)", () => {
    const { container } = renderKapi(
      <>
        <button id="b" type="button">
          B
        </button>
        <KapiTooltip target="b" label="Hola" />
      </>
    );
    const boton = container.querySelector("#b")!;
    const tip = container.querySelector(".kapi-tip")!;
    act(() => void boton.dispatchEvent(new MouseEvent("mouseenter", { bubbles: false })));
    act(() => void boton.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(tip).toHaveAttribute("data-dismissed");
  });

  it("limpia el `aria-describedby` que puso al desmontarse", () => {
    const { container, rerender } = renderKapi(
      <>
        <button id="b" type="button">
          B
        </button>
        <KapiTooltip target="b" label="Hola" />
      </>
    );
    const boton = container.querySelector("#b")!;
    expect(boton).toHaveAttribute("aria-describedby");

    rerender(
      <>
        <button id="b" type="button">
          B
        </button>
      </>
    );
    // Si no limpiara, el botón quedaría apuntando a un id que ya no existe: un `aria-describedby`
    // roto es peor que ninguno, porque el lector anuncia el nombre y después nada.
    expect(boton).not.toHaveAttribute("aria-describedby");
  });

  it("un `target` que no existe no rompe ni tira", () => {
    expect(() => renderKapi(<KapiTooltip target="no-existe" label="Hola" />)).not.toThrow();
  });

  it("sigue al disparador si el id cambia", () => {
    const { container, rerender } = renderKapi(
      <>
        <button id="uno" type="button">
          Uno
        </button>
        <button id="dos" type="button">
          Dos
        </button>
        <KapiTooltip target="uno" label="Hola" />
      </>
    );
    expect(container.querySelector("#uno")).toHaveAttribute("aria-describedby");

    rerender(
      <>
        <button id="uno" type="button">
          Uno
        </button>
        <button id="dos" type="button">
          Dos
        </button>
        <KapiTooltip target="dos" label="Hola" />
      </>
    );
    expect(container.querySelector("#uno")).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector("#dos")).toHaveAttribute("aria-describedby");
  });

  it("sin violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <>
        <button id="b" type="button">
          Guardar
        </button>
        <KapiTooltip target="b" label="Guarda y cierra" />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiTooltip · disabled, openDelay y opened", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("`disabled` no abre y no describe al disparador", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Hola" disabled>
        <button type="button">B</button>
      </KapiTooltip>
    );
    const tip = container.querySelector(".kapi-tip")!;
    act(() => void fireEvent.mouseEnter(tip));
    expect(tip).not.toHaveAttribute("data-open");
    // Y el disparador no apunta a una burbuja que nunca se va a ver.
    expect(container.querySelector("button")).not.toHaveAttribute("aria-describedby");
  });

  it("`openDelay` espera antes de abrir, y salir antes cancela", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Hola" openDelay={400}>
        <button type="button">B</button>
      </KapiTooltip>
    );
    const tip = container.querySelector(".kapi-tip")!;

    act(() => void fireEvent.mouseEnter(tip));
    expect(tip).not.toHaveAttribute("data-open");
    act(() => void vi.advanceTimersByTime(399));
    expect(tip).not.toHaveAttribute("data-open");
    act(() => void vi.advanceTimersByTime(1));
    expect(tip).toHaveAttribute("data-open");

    // Pasar por encima y seguir de largo no deja un tooltip colgado.
    act(() => void fireEvent.mouseLeave(tip));
    act(() => void fireEvent.mouseEnter(tip));
    act(() => void fireEvent.mouseLeave(tip));
    act(() => void vi.advanceTimersByTime(1000));
    expect(tip).not.toHaveAttribute("data-open");
  });

  it("`opened` manda: abierto sin mouse, y el mouse no lo cierra", () => {
    const { container, rerender } = renderKapi(
      <KapiTooltip label="Hola" opened>
        <button type="button">B</button>
      </KapiTooltip>
    );
    const tip = container.querySelector(".kapi-tip")!;
    expect(tip).toHaveAttribute("data-open");

    act(() => void fireEvent.mouseLeave(tip));
    expect(tip).toHaveAttribute("data-open");

    rerender(
      <KapiTooltip label="Hola" opened={false}>
        <button type="button">B</button>
      </KapiTooltip>
    );
    expect(tip).not.toHaveAttribute("data-open");
    // Y controlado, el hover tampoco lo abre: el dueño del estado es el consumidor.
    act(() => void fireEvent.mouseEnter(tip));
    expect(tip).not.toHaveAttribute("data-open");
  });

  it("`multiline` deja que el texto corte; sin la prop va en una sola línea", () => {
    const { container, rerender } = renderKapi(
      <KapiTooltip label="Un texto largo que no entra en una línea sola de ninguna manera">
        <button type="button">B</button>
      </KapiTooltip>
    );
    expect(container.querySelector(".kapi-tip__bubble")).not.toHaveClass("kapi-tip__bubble--multiline");

    rerender(
      <KapiTooltip label="Un texto largo que no entra en una línea sola de ninguna manera" multiline>
        <button type="button">B</button>
      </KapiTooltip>
    );
    expect(container.querySelector(".kapi-tip__bubble")).toHaveClass("kapi-tip__bubble--multiline");
  });

  it("acepta un `label` que no es texto", () => {
    const { container } = renderKapi(
      <KapiTooltip
        label={
          <>
            <strong>Ctrl+S</strong> para guardar
          </>
        }
      >
        <button type="button">B</button>
      </KapiTooltip>
    );
    expect(container.querySelector(".kapi-tip__bubble")).toHaveTextContent("Ctrl+S para guardar");
  });
});
