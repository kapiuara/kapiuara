import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiInput } from "./KapiInput";

/* Tamaño del campo en una fila de filtros sin `style` inline: `width`, `minWidth` y `grow`. */
const field = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi-field")!;

describe("KapiField · tamaño", () => {
  it("minWidth y width: un número va en px, un string pasa tal cual", () => {
    const { container } = renderKapi(
      <KapiField label="Carrera" minWidth={320} width="20rem">
        <KapiInput />
      </KapiField>
    );
    expect(field(container).style.minWidth).toBe("320px");
    expect(field(container).style.width).toBe("20rem");
  });

  it("grow: `true` reparte el espacio libre (flex 1), un número es la proporción", () => {
    const { container } = renderKapi(
      <>
        <KapiField label="A" grow>
          <KapiInput />
        </KapiField>
        <KapiField label="B" grow={2}>
          <KapiInput />
        </KapiField>
      </>
    );
    const [a, b] = Array.from(container.querySelectorAll<HTMLElement>(".kapi-field"));
    expect(a!.style.flexGrow).toBe("1");
    expect(a!.style.flexBasis).toBe("0%");
    expect(b!.style.flexGrow).toBe("2");
  });

  it("el `style` del consumidor se suma y gana en la misma propiedad", () => {
    const { container } = renderKapi(
      <KapiField label="A" minWidth={200} style={{ minWidth: 50, color: "red" }}>
        <KapiInput />
      </KapiField>
    );
    expect(field(container).style.minWidth).toBe("50px");
    expect(field(container).style.color).toBe("red");
  });

  it("sin props de tamaño no escribe estilo (como antes)", () => {
    const { container } = renderKapi(
      <KapiField label="A" grow={false}>
        <KapiInput />
      </KapiField>
    );
    expect(field(container).getAttribute("style")).toBeNull();
  });
});
