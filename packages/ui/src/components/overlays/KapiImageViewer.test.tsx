import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiImageViewer } from "./KapiImageViewer";

/*
 * El componente no tenía ni un test de comportamiento: lo único que lo tocaba era la entrada del
 * inventario de refs. O sea que la vuelta del carrusel, el contador, el acotado de un índice fuera
 * de rango, el `onIndexChange` controlado, las razones de cierre y el no dibujar nada cerrado
 * estaban todos sin probar, en un componente que ya se publica.
 */

const IMAGENES = [
  { src: "/a.jpg", alt: "Primera", width: 400, height: 300 },
  { src: "/b.jpg", alt: "Segunda", width: 400, height: 300 },
  { src: "/c.jpg", alt: "Tercera", width: 400, height: 300 }
];

describe("KapiImageViewer", () => {
  it("cerrado no dibuja nada", () => {
    const { container } = renderKapi(<KapiImageViewer open={false} onClose={vi.fn()} images={IMAGENES} />);
    expect(container.querySelector(".kapi-imgviewer")).toBeNull();
  });

  it("el contador interpola la posición y el total, y el diálogo se llama como la imagen", () => {
    renderKapi(<KapiImageViewer open onClose={vi.fn()} images={IMAGENES} defaultIndex={1} />);
    expect(screen.getByText("2 de 3")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Segunda");
  });

  it("con una sola imagen no hay contador ni flechas", () => {
    renderKapi(<KapiImageViewer open onClose={vi.fn()} images={[IMAGENES[0]!]} />);
    expect(screen.queryByText("1 de 1")).toBeNull();
    expect(screen.queryByRole("button", { name: "Imagen siguiente" })).toBeNull();
  });

  it("siguiente y anterior dan la vuelta por los dos lados", () => {
    const onIndexChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiImageViewer open onClose={vi.fn()} images={IMAGENES} index={2} onIndexChange={onIndexChange} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Imagen siguiente" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    rerender(
      <KapiImageViewer open onClose={vi.fn()} images={IMAGENES} index={0} onIndexChange={onIndexChange} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("un índice fuera de rango se acota en vez de romper", () => {
    renderKapi(<KapiImageViewer open onClose={vi.fn()} images={IMAGENES} index={99} />);
    expect(screen.getByText("3 de 3")).toBeInTheDocument();
  });

  it("la X y Escape informan razones DISTINTAS", async () => {
    // Ojo con lo que este test NO prueba. `useDismiss` se cableaba con `() => onClose("escape")`,
    // tirando la razón que trae; ahora se reenvía. Pero eso no se puede fijar desde acá: el visor
    // es un elemento fijo que ocupa toda la pantalla y es su propia y única zona de descarte, así
    // que `"outside"` no es alcanzable hoy y las dos versiones dan `"escape"` para Escape. Lo que
    // sí fija es que la X no se confunda con el descarte.
    const onClose = vi.fn();
    const { user } = renderKapi(<KapiImageViewer open onClose={onClose} images={IMAGENES} />);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar el visor" }));
    expect(onClose).toHaveBeenLastCalledWith("close-button");
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenLastCalledWith("escape");
  });

  it("al cambiar de imagen por un `index` controlado, olvida el tamaño natural de la anterior", () => {
    // El tamaño natural se limpiaba sólo en el handler interno de anterior/siguiente. Moviendo un
    // `index` controlado, la imagen nueva se dibujaba con las medidas de la anterior —tamaño del
    // contenido y límites del arrastre equivocados— hasta que llegara su `onLoad`, y para siempre
    // si estaba cacheada y el evento no llegaba.
    const sinMedidas = [
      { src: "/a.jpg", alt: "Primera" },
      { src: "/b.jpg", alt: "Segunda" }
    ];
    const { container, rerender } = renderKapi(
      <KapiImageViewer open onClose={vi.fn()} images={sinMedidas} index={0} />
    );
    const stage = () => container.querySelector<HTMLElement>(".kapi-viewport__stage")!;
    const imagen = container.querySelector("img")!;
    Object.defineProperty(imagen, "naturalWidth", { configurable: true, value: 800 });
    Object.defineProperty(imagen, "naturalHeight", { configurable: true, value: 600 });
    fireEvent.load(imagen);
    expect(stage().style.width).toBe("800px");

    rerender(<KapiImageViewer open onClose={vi.fn()} images={sinMedidas} index={1} />);
    expect(stage().style.width).not.toBe("800px");
  });

  it("sin violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiImageViewer open onClose={vi.fn()} images={IMAGENES} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
