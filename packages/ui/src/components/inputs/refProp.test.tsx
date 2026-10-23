import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraButton } from "./KapiuaraButton";
import { KapiuaraCheckbox } from "./KapiuaraCheckbox";
import { KapiuaraCheckCard } from "./KapiuaraCheckCard";
import { KapiuaraIconButton } from "./KapiuaraIconButton";
import { KapiuaraInput } from "./KapiuaraInput";
import { KapiuaraRadio } from "./KapiuaraRadio";
import { KapiuaraSlider } from "./KapiuaraSlider";
import { KapiuaraSwitch } from "./KapiuaraSwitch";
import { KapiuaraTextarea } from "./KapiuaraTextarea";

// `ref` es una prop común (React 19, sin envoltorio): llega al elemento nativo del control.
describe("ref como prop (DOM)", () => {
  it("botones: el ref apunta al <button>", () => {
    const button = createRef<HTMLButtonElement>();
    const icon = createRef<HTMLButtonElement>();
    renderKapiuara(
      <>
        <KapiuaraButton ref={button}>Guardar</KapiuaraButton>
        <KapiuaraIconButton ref={icon} aria-label="Más acciones" />
      </>
    );
    expect(button.current).toBeInstanceOf(HTMLButtonElement);
    expect(button.current).toHaveTextContent("Guardar");
    expect(icon.current).toHaveAccessibleName("Más acciones");
  });

  it("KapiuaraInput: <input> por defecto y <textarea> con multiline, también con adornos", () => {
    const input = createRef<HTMLInputElement>();
    const adorned = createRef<HTMLInputElement>();
    const area = createRef<HTMLTextAreaElement>();
    renderKapiuara(
      <>
        <KapiuaraInput ref={input} aria-label="Nombre" />
        <KapiuaraInput ref={adorned} aria-label="Monto" prefix="$" />
        <KapiuaraInput ref={area} multiline aria-label="Notas" />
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
    renderKapiuara(
      <>
        <KapiuaraTextarea ref={area} aria-label="Comentario" />
        <KapiuaraTextarea ref={(n) => void (callbackNode = n)} aria-label="Otro" />
        <KapiuaraCheckbox ref={check} label="Acepto" />
        <KapiuaraRadio ref={radio} label="Opción" />
        <KapiuaraSwitch ref={sw} aria-label="Avisos" />
        <KapiuaraCheckCard ref={card} label="Tarjeta" checked={false} onChange={() => {}} />
        <KapiuaraSlider ref={slider} aria-label="Volumen" value={10} onChange={() => {}} />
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

describe("ref como prop: callback en KapiuaraInput con adornos", () => {
  it("recibe el <input> al montar y null al desmontar", () => {
    const calls: Array<HTMLInputElement | null> = [];
    const { unmount } = renderKapiuara(
      <KapiuaraInput ref={(n: HTMLInputElement | null) => void calls.push(n)} aria-label="Monto" prefix="$" />
    );
    expect(calls[0]).toBeInstanceOf(HTMLInputElement);
    expect(calls[0]).toHaveAccessibleName("Monto");
    unmount();
    expect(calls.at(-1)).toBeNull();
  });
});
