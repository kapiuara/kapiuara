import { describe, expect, it } from "vitest";
import {
  DEFAULT_DRAG_SCROLL_TRIGGER,
  exceedsPrimaryThreshold,
  hasOverflow,
  isDragScrollInert,
  includesPrimary,
  isOutsideClientArea,
  isOwnDragTarget,
  resolveDragScrollTrigger,
  showsGrabCursor,
  startsPrimaryGesture,
  triggerAllowsButton
} from "./dragScrollLogic";

describe("disparador", () => {
  it("el default es el secundario: el gesto de siempre no cambia en silencio", () => {
    expect(DEFAULT_DRAG_SCROLL_TRIGGER).toBe("secondary");
    expect(resolveDragScrollTrigger(undefined, undefined)).toBe("secondary");
  });

  it("precedencia: default < provider < prop; un valor inválido se ignora", () => {
    expect(resolveDragScrollTrigger(undefined, "primary")).toBe("primary");
    expect(resolveDragScrollTrigger("both", "primary")).toBe("both");
    expect(resolveDragScrollTrigger("secondary", "primary")).toBe("secondary");
    expect(resolveDragScrollTrigger("nope", "nada")).toBe("secondary");
    expect(resolveDragScrollTrigger("nope", "primary")).toBe("primary");
  });

  it("qué botón dispara con cada valor", () => {
    expect([0, 1, 2].map((b) => triggerAllowsButton("secondary", b))).toEqual([false, false, true]);
    expect([0, 1, 2].map((b) => triggerAllowsButton("primary", b))).toEqual([true, false, false]);
    expect([0, 1, 2].map((b) => triggerAllowsButton("both", b))).toEqual([true, false, true]);
    expect(includesPrimary("secondary")).toBe(false);
    expect(includesPrimary("primary")).toBe(true);
    expect(includesPrimary("both")).toBe(true);
  });
});

describe("áreas de adhesión", () => {
  it("sin disparador ni de la raíz ni propio, están inertes", () => {
    expect(isDragScrollInert(true, undefined, undefined)).toBe(true);
    expect(isDragScrollInert(true, "nope", null)).toBe(true);
  });

  it("con uno de los dos (aunque sea el secundario explícito) dejan de estarlo", () => {
    expect(isDragScrollInert(true, "primary", undefined)).toBe(false);
    expect(isDragScrollInert(true, undefined, "secondary")).toBe(false);
  });

  it("un área que no es de adhesión nunca está inerte (el hook de la tabla no cambia)", () => {
    expect(isDragScrollInert(undefined, undefined, undefined)).toBe(false);
    expect(isDragScrollInert(false, undefined, undefined)).toBe(false);
  });
});

describe("umbral del primario", () => {
  it("hasta 5px (euclídeos) no es arrastre; más, sí", () => {
    expect(exceedsPrimaryThreshold(0, 0)).toBe(false);
    expect(exceedsPrimaryThreshold(5, 0)).toBe(false);
    expect(exceedsPrimaryThreshold(3, 4)).toBe(false);
    expect(exceedsPrimaryThreshold(0, -5.1)).toBe(true);
    expect(exceedsPrimaryThreshold(4, 4)).toBe(true);
  });
});

describe("dónde no se arranca", () => {
  const html = (markup: string) => {
    const host = document.createElement("div");
    host.innerHTML = markup;
    return host;
  };

  it("controles con arrastre propio", () => {
    const host = html(
      `<div draggable="true"><b id="a">x</b></div><div draggable="false"><b id="b">x</b></div>` +
        `<img id="c" alt="" /><span class="kapi-colresize"><i id="d"></i></span><p>texto</p>`
    );
    expect(isOwnDragTarget(host.querySelector("#a"))).toBe(true);
    expect(isOwnDragTarget(host.querySelector("#b"))).toBe(false);
    expect(isOwnDragTarget(host.querySelector("#c"))).toBe(true);
    expect(isOwnDragTarget(host.querySelector("#d"))).toBe(true);
    expect(isOwnDragTarget(host.querySelector("p"))).toBe(false);
    expect(isOwnDragTarget(null)).toBe(false);
  });

  it("doble click, triple click y modificadores son de la selección de texto", () => {
    const base = { detail: 1, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };
    expect(startsPrimaryGesture(base)).toBe(true);
    expect(startsPrimaryGesture({ ...base, detail: 2 })).toBe(false);
    expect(startsPrimaryGesture({ ...base, detail: 3 })).toBe(false);
    for (const key of ["shiftKey", "ctrlKey", "metaKey", "altKey"] as const)
      expect(startsPrimaryGesture({ ...base, [key]: true })).toBe(false);
  });

  it("la barra de scroll nativa queda fuera del área de contenido", () => {
    expect(isOutsideClientArea(50, 50, 100, 100)).toBe(false);
    expect(isOutsideClientArea(100, 50, 100, 100)).toBe(true);
    expect(isOutsideClientArea(50, 100, 100, 100)).toBe(true);
    expect(isOutsideClientArea(-1, 50, 100, 100)).toBe(true);
  });
});

describe("la manito", () => {
  const yes = { x: true, y: true };
  const no = { x: false, y: false };

  it("con el secundario nunca: el cursor no promete el botón izquierdo", () => {
    expect(showsGrabCursor("secondary", yes, yes)).toBe(false);
  });

  it("sin desborde real no promete nada, aunque el hook esté montado", () => {
    expect(showsGrabCursor("primary", no, yes)).toBe(false);
    expect(hasOverflow({ start: false, end: false })).toBe(false);
  });

  it("con desborde en un eje que el autor deja scrollear, sí", () => {
    expect(showsGrabCursor("primary", { x: true, y: false }, { x: true, y: false })).toBe(true);
    expect(showsGrabCursor("both", yes, yes)).toBe(true);
    expect(hasOverflow({ start: false, end: true })).toBe(true);
  });

  it("desborde en un eje `overflow: hidden` no cuenta", () => {
    expect(showsGrabCursor("primary", { x: true, y: false }, { x: false, y: true })).toBe(false);
  });
});
