import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { TRAMITES_SEED, estadoDef, isDemorado, isFinal, transicionesDe } from "../../mock/tramites";
import { avisosDe, bandejasDe, useTramitesAvisos } from "./avisos";
import { changeEstado, resetTramitesStore } from "./store";

// Una sola fuente para la bandeja, el panel y el rail: los avisos se derivan del store y se recalculan solos.
describe("avisos de Trámites", () => {
  beforeEach(() => resetTramitesStore());

  it("los avisos son el largo de las bandejas de Mi trabajo", () => {
    const b = bandejasDe(TRAMITES_SEED);
    expect(avisosDe(TRAMITES_SEED)).toEqual({ pendientes: b.toca.length, demorados: b.demorados.length });
    expect(avisosDe(TRAMITES_SEED).demorados).toBeGreaterThan(0);
  });

  it("cerrar un trámite demorado baja el aviso sin que nadie toque la navegación", () => {
    const t = TRAMITES_SEED.find(
      (x) => isDemorado(x) && !isFinal(x) && transicionesDe(x).some((tr) => estadoDef(x.tipo, tr.to).final)
    );
    if (!t) throw new Error("No hay un trámite demorado que se pueda cerrar");
    const final = transicionesDe(t).find((tr) => estadoDef(t.tipo, tr.to).final)!;
    const { result } = renderHook(() => useTramitesAvisos());
    const antes = result.current.demorados;
    act(() => {
      changeEstado(t.id, final.to);
    });
    expect(result.current.demorados).toBe(antes - 1);
  });
});
