import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../../test/renderSuave";
import { CapyButton } from "./CapyButton";
import { CapyCheckbox } from "./CapyCheckbox";
import { CapyCheckCard } from "./CapyCheckCard";
import { CapyIconButton } from "./CapyIconButton";
import { CapyInput } from "./CapyInput";
import { CapyRadio } from "./CapyRadio";
import { CapySlider } from "./CapySlider";
import { CapySwitch } from "./CapySwitch";
import { CapyTextarea } from "./CapyTextarea";

// `ref` es una prop común (React 19, sin envoltorio): llega al elemento nativo del control.
describe("ref como prop (DOM)", () => {
  it("botones: el ref apunta al <button>", () => {
    const button = createRef<HTMLButtonElement>();
    const icon = createRef<HTMLButtonElement>();
    renderSuave(
      <>
        <CapyButton ref={button}>Guardar</CapyButton>
        <CapyIconButton ref={icon} aria-label="Más acciones" />
      </>
    );
    expect(button.current).toBeInstanceOf(HTMLButtonElement);
    expect(button.current).toHaveTextContent("Guardar");
    expect(icon.current).toHaveAccessibleName("Más acciones");
  });

  it("CapyInput: <input> por defecto y <textarea> con multiline, también con adornos", () => {
    const input = createRef<HTMLInputElement>();
    const adorned = createRef<HTMLInputElement>();
    const area = createRef<HTMLTextAreaElement>();
    renderSuave(
      <>
        <CapyInput ref={input} aria-label="Nombre" />
        <CapyInput ref={adorned} aria-label="Monto" prefix="$" />
        <CapyInput ref={area} multiline aria-label="Notas" />
      </>
    );
    expect(input.current).toBeInstanceOf(HTMLInputElement);
    expect(adorned.current).toHaveAccessibleName("Monto");
    expect(area.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("controles de selección, slider y textarea: el ref apunta al control nativo", () => {
    const area = createRef<HTMLTextAreaElement>();
    const check = createRef<HTMLInputElement>();
    const radio = createRef<HTMLInputElement>();
    const sw = createRef<HTMLInputElement>();
    const card = createRef<HTMLInputElement>();
    const slider = createRef<HTMLInputElement>();
    // Callback ref: también sigue funcionando.
    let callbackNode: HTMLTextAreaElement | null = null;
    renderSuave(
      <>
        <CapyTextarea ref={area} aria-label="Comentario" />
        <CapyTextarea ref={(n) => void (callbackNode = n)} aria-label="Otro" />
        <CapyCheckbox ref={check} label="Acepto" />
        <CapyRadio ref={radio} label="Opción" />
        <CapySwitch ref={sw} aria-label="Avisos" />
        <CapyCheckCard ref={card} label="Tarjeta" checked={false} onChange={() => {}} />
        <CapySlider ref={slider} aria-label="Volumen" value={10} onChange={() => {}} />
      </>
    );
    expect(area.current).toBeInstanceOf(HTMLTextAreaElement);
    expect(callbackNode).toBeInstanceOf(HTMLTextAreaElement);
    expect(check.current?.type).toBe("checkbox");
    expect(radio.current?.type).toBe("radio");
    expect(sw.current).toHaveAttribute("role", "switch");
    expect(card.current?.type).toBe("checkbox");
    expect(slider.current?.type).toBe("range");
  });
});

describe("ref como prop: callback en CapyInput con adornos", () => {
  it("recibe el <input> al montar y null al desmontar", () => {
    const calls: Array<HTMLInputElement | null> = [];
    const { unmount } = renderSuave(
      <CapyInput ref={(n: HTMLInputElement | null) => void calls.push(n)} aria-label="Monto" prefix="$" />
    );
    expect(calls[0]).toBeInstanceOf(HTMLInputElement);
    expect(calls[0]).toHaveAccessibleName("Monto");
    unmount();
    expect(calls.at(-1)).toBeNull();
  });
});
