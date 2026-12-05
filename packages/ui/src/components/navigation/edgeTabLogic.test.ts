import { describe, expect, it } from "vitest";

import { EDGE_TAB_DEFAULT_OFFSET, edgeTabVars } from "./edgeTabLogic";

describe("edgeTabVars", () => {
  it("un offset numérico sale en px y uno de texto pasa tal cual", () => {
    expect(edgeTabVars(120)["--kapi-edgetab-offset"]).toBe("120px");
    expect(edgeTabVars("50%")["--kapi-edgetab-offset"]).toBe("50%");
    expect(edgeTabVars("var(--kapi-space-8)")["--kapi-edgetab-offset"]).toBe("var(--kapi-space-8)");
  });

  it("el cero sale con unidad", () => {
    // Un largo sin unidad lo descarta el CSSOM en silencio; `0` es donde más tienta escribirlo
    // suelto, y acá dejaría el marcador sin posición vertical.
    expect(edgeTabVars(0)["--kapi-edgetab-offset"]).toBe("0px");
  });
  /*
   * La red del default. Antes era un `?? "50%"` inalcanzable: `lengthValue` sólo devuelve
   * `undefined` para `undefined`, que la firma no acepta. Con `||` la rama existe de verdad, y lo
   * que la alcanza es lo que de verdad puede llegar desde JS sin tipos: un string vacío.
   */
  it("un offset vacío cae al default en vez de dejar la variable sin valor", () => {
    expect(edgeTabVars("")["--kapi-edgetab-offset"]).toBe(EDGE_TAB_DEFAULT_OFFSET);
  });
});
