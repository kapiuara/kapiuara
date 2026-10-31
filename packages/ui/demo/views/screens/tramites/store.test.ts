import { beforeEach, describe, expect, it } from "vitest";
import { TRAMITES_SEED, estadoDef, transicionesDe } from "../../mock/tramites";
import { bulkChangeEstado, changeEstado, derivar, getTramite, resetTramitesStore } from "./store";

const seedWhere = (pred: (t: (typeof TRAMITES_SEED)[number]) => boolean) => {
  const t = TRAMITES_SEED.find(pred);
  if (!t) throw new Error("No hay un trámite semilla para este caso");
  return t;
};

// Reglas del store del demo de Trámites (sin DOM): firmas al finalizar, pases de área y cambios masivos.
describe("store de Trámites", () => {
  beforeEach(() => resetTramitesStore());

  it("un rechazo deja las firmas sin firmar", () => {
    const t = seedWhere((x) => x.tipo === "CERT" && x.estado === "pendiente" && x.firmas.length > 0);
    changeEstado(t.id, "rechazado", "Falta el DNI");
    const after = getTramite(t.id)!;
    expect(after.estado).toBe("rechazado");
    expect(after.firmas.every((f) => !f.firmada && f.fecha === undefined)).toBe(true);
  });

  it("una aprobación final firma todas las firmas", () => {
    const aprobar = (x: (typeof TRAMITES_SEED)[number]) =>
      transicionesDe(x).find((tr) => estadoDef(x.tipo, tr.to).outcome === "approved");
    const t = seedWhere((x) => x.firmas.some((f) => !f.firmada) && !!aprobar(x));
    changeEstado(t.id, aprobar(t)!.to);
    expect(getTramite(t.id)!.firmas.every((f) => f.firmada && f.fecha instanceof Date)).toBe(true);
  });

  it("si está en el área del estado, el cambio lo pasa de área y registra el pase", () => {
    const t = seedWhere(
      (x) => x.tipo === "CERT" && x.estado === "pendiente" && x.area === "Evaluación de Entradas"
    );
    changeEstado(t.id, "en_proceso");
    const after = getTramite(t.id)!;
    expect(after.area).toBe("Administración");
    const pases = after.eventos.filter((e) => e.kind === "pase");
    expect(pases.at(-1)?.detalle).toBe("Evaluación de Entradas → Administración");
    expect(pases).toHaveLength(t.eventos.filter((e) => e.kind === "pase").length + 1);
  });

  it("si fue derivado a otra área, el cambio no lo mueve ni registra un pase", () => {
    const t = seedWhere(
      (x) => x.tipo === "CERT" && x.estado === "pendiente" && x.area === "Evaluación de Entradas"
    );
    derivar(t.id, "Decanato", "");
    const pasesAntes = getTramite(t.id)!.eventos.filter((e) => e.kind === "pase").length;
    changeEstado(t.id, "en_proceso");
    const after = getTramite(t.id)!;
    expect(after.area).toBe("Decanato");
    expect(after.eventos.filter((e) => e.kind === "pase")).toHaveLength(pasesAntes);
  });

  it("el cambio masivo solo aplica a los que admiten la transición", () => {
    const admite = TRAMITES_SEED.filter((x) => transicionesDe(x).some((tr) => tr.to === "rechazado"));
    const noAdmite = TRAMITES_SEED.filter((x) => !transicionesDe(x).some((tr) => tr.to === "rechazado"));
    const ids = [...admite.slice(0, 2), ...noAdmite.slice(0, 2)].map((x) => x.id);
    expect(bulkChangeEstado(ids, "rechazado", "Duplicado")).toBe(2);
    expect(ids.map((id) => estadoDef(getTramite(id)!.tipo, getTramite(id)!.estado).id)).toEqual([
      "rechazado",
      "rechazado",
      noAdmite[0]!.estado,
      noAdmite[1]!.estado
    ]);
  });

  it("resetTramitesStore vuelve a la semilla", () => {
    const t = TRAMITES_SEED[0]!;
    derivar(t.id, "Decanato", "");
    resetTramitesStore();
    expect(getTramite(t.id)).toBe(t);
  });
});
