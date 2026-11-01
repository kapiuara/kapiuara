/* Store en memoria del demo de Trámites: lo comparten las tres pantallas y el panel, así un cambio
   de estado o un comentario se ve al navegar entre ellas. Se reinicia al recargar la página. */
import { useSyncExternalStore } from "react";
import {
  ME,
  NOTIFICACIONES_SEED,
  TIPOS,
  TRAMITES_NOW,
  TRAMITES_SEED,
  estadoDef,
  isAprobacion,
  solicitanteDe,
  transicionesDe,
  type Adjunto,
  type Area,
  type DatosTramite,
  type TipoId,
  type Tramite,
  type TramiteNotification
} from "../../mock/tramites";

export const CARPETAS = ["Urgentes", "Para firmar", "Revisar con Decanato"] as const;

export type TramitesState = {
  tramites: Tramite[];
  notificaciones: TramiteNotification[];
  /** Simula que el listado no se puede cargar (toggle del panel). */
  simulateError: boolean;
  carpetas: Record<string, string[]>;
  /** Reloj del demo: `TRAMITES_NOW` más un minuto por acción. Las fechas relativas se calculan contra él. */
  now: Date;
};

const initialState = (): TramitesState => ({
  tramites: TRAMITES_SEED,
  notificaciones: NOTIFICACIONES_SEED,
  simulateError: false,
  carpetas: Object.fromEntries(CARPETAS.map((c) => [c, []])),
  now: TRAMITES_NOW
});

let state: TramitesState = initialState();

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const setState = (patch: Partial<TramitesState>) => {
  state = { ...state, ...patch, now: clock() };
  listeners.forEach((fn) => fn());
};

export const useTramitesStore = (): TramitesState =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );

/* Reloj del demo: cada acción avanza un minuto desde el "ahora" fijo (determinista). */
let minutes = 0;
const clock = () => new Date(TRAMITES_NOW.getTime() + minutes * 60_000);
const tick = () => {
  minutes++;
  return clock();
};
let seq = 0;
const uid = (p: string) => `${p}-${++seq}`;

const patchTramite = (id: string, fn: (t: Tramite) => Tramite) =>
  setState({ tramites: state.tramites.map((t) => (t.id === id ? fn(t) : t)) });

export const getTramite = (id: string): Tramite | undefined => state.tramites.find((t) => t.id === id);

/* Latencia simulada: la primera acción de la sesión falla para mostrar el error dentro del confirm. */
let failNext = true;
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
export const mockRequest = async (ms = 700): Promise<void> => {
  await wait(ms);
  if (failNext) {
    failNext = false;
    throw new Error("El servidor no respondió. Reintenta en unos segundos.");
  }
};
/** Hace que la próxima `mockRequest` falle (`true`) o no (`false`). Los tests fijan su precondición con esto. */
export const setFailNextRequest = (fail: boolean) => {
  failNext = fail;
};
/** Igual que `mockRequest` pero nunca falla (cargas y altas). */
export const mockDelay = (ms = 700) => wait(ms);

/**
 * Cambia el estado de un trámite. Regla del pase de área (una sola, mover y registrar van juntos):
 * si el trámite está en el área del estado de origen y el destino es de otra área, pasa al área del
 * destino y se registra un "Pase de área"; si alguien lo derivó a otra área, se queda donde está y no
 * hay pase. Un final de aprobación (`isAprobacion`) firma las firmas pendientes; un rechazo no.
 */
export const changeEstado = (id: string, to: string, motivo?: string) =>
  patchTramite(id, (t) => {
    const prev = estadoDef(t.tipo, t.estado);
    const next = estadoDef(t.tipo, to);
    const fecha = tick();
    const pasa = t.area === prev.area && next.area !== t.area;
    const pase = pasa
      ? [
          {
            id: uid("ev"),
            fecha,
            kind: "pase" as const,
            texto: "Pase de área",
            autor: ME,
            detalle: `${t.area} → ${next.area}`
          }
        ]
      : [];
    return {
      ...t,
      estado: to,
      estadoDesde: fecha,
      actualizado: fecha,
      area: pasa ? next.area : t.area,
      firmas: isAprobacion(next)
        ? t.firmas.map((f) => ({ ...f, firmada: true, fecha: f.fecha ?? fecha }))
        : t.firmas,
      eventos: [
        ...t.eventos,
        ...pase,
        {
          id: uid("ev"),
          fecha,
          kind: "estado",
          texto: "Cambio de estado",
          autor: ME,
          detalle: `${prev.label} → ${next.label}${motivo ? ` · Motivo: ${motivo}` : ""}`
        }
      ]
    };
  });

/** Cambia el estado de varios a la vez; devuelve cuántos admitían el cambio. */
export const bulkChangeEstado = (ids: string[], to: string, motivo?: string): number => {
  let n = 0;
  for (const id of ids) {
    const t = getTramite(id);
    if (t && transicionesDe(t).some((x) => x.to === to)) {
      changeEstado(id, to, motivo);
      n++;
    }
  }
  return n;
};

export const derivar = (id: string, destino: Area, motivo: string) =>
  patchTramite(id, (t) => {
    const fecha = tick();
    return {
      ...t,
      area: destino,
      actualizado: fecha,
      eventos: [
        ...t.eventos,
        {
          id: uid("ev"),
          fecha,
          kind: "pase",
          texto: "Pase de área",
          autor: ME,
          detalle: `${t.area} → ${destino}${motivo ? ` · ${motivo}` : ""}`
        }
      ]
    };
  });

export const addAdjunto = (id: string, file: File, tipoDoc: string) =>
  patchTramite(id, (t) => {
    const fecha = tick();
    const adjunto: Adjunto = {
      id: uid("adj"),
      nombre: file.name,
      tipoDoc,
      mime: file.type || "application/octet-stream",
      size: file.size,
      antivirus: "pendiente",
      subidoPor: ME,
      fecha,
      file
    };
    return {
      ...t,
      actualizado: fecha,
      adjuntos: [...t.adjuntos, adjunto],
      eventos: [
        ...t.eventos,
        { id: uid("ev"), fecha, kind: "documento", texto: "Documento adjuntado", autor: ME, detalle: tipoDoc }
      ]
    };
  });

/** El "antivirus" termina de revisar un adjunto subido. */
export const markAdjuntoLimpio = (id: string, adjuntoId: string) =>
  patchTramite(id, (t) => ({
    ...t,
    adjuntos: t.adjuntos.map((a) => (a.id === adjuntoId ? { ...a, antivirus: "limpio" } : a))
  }));

export const addComentario = (id: string, texto: string) =>
  patchTramite(id, (t) => {
    const fecha = tick();
    return {
      ...t,
      actualizado: fecha,
      comentarios: [...t.comentarios, { id: uid("com"), fecha, autor: ME, texto }]
    };
  });

export const addToCarpeta = (carpeta: string, ids: string[]) =>
  setState({
    carpetas: {
      ...state.carpetas,
      [carpeta]: Array.from(new Set([...(state.carpetas[carpeta] ?? []), ...ids]))
    }
  });

export const setSimulateError = (simulateError: boolean) => setState({ simulateError });

export const markNotificacion = (id: string) =>
  setState({ notificaciones: state.notificaciones.map((n) => (n.id === id ? { ...n, read: true } : n)) });
export const markAllNotificaciones = () =>
  setState({ notificaciones: state.notificaciones.map((n) => ({ ...n, read: true })) });

const NUM_BASE: Record<TipoId, number> = { CERT: 900, EQUIV: 300, LIC: 200, PLANILLA: 100 };

export type NuevoTramiteInput = { tipo: TipoId; asunto: string; area: Area; datos: DatosTramite };

/** Alta de un trámite (queda en el primer estado de su circuito). */
export const createTramite = ({ tipo, asunto, area, datos }: NuevoTramiteInput): Tramite => {
  const fecha = tick();
  const n = NUM_BASE[tipo] + state.tramites.filter((t) => t.tipo === tipo).length;
  const numero = `${tipo}-2026-${String(n).padStart(6, "0")}`;
  const first = TIPOS[tipo].camino[0] ?? "";
  const t: Tramite = {
    id: numero.toLowerCase(),
    numero,
    asunto,
    tipo,
    estado: first,
    solicitante: solicitanteDe(datos),
    area,
    creado: fecha,
    actualizado: fecha,
    estadoDesde: fecha,
    misRoles: ["revisor"],
    adjuntos: [],
    eventos: [{ id: uid("ev"), fecha, kind: "creado", texto: "Trámite creado", autor: ME }],
    comentarios: [],
    firmas: [],
    datos
  };
  setState({ tramites: [t, ...state.tramites] });
  return t;
};

/**
 * Vuelve todo al estado inicial: semilla, reloj del demo, ids y la falla de la primera acción.
 * Exportado para los tests (cada uno arranca igual, sin depender del orden).
 */
export const resetTramitesStore = () => {
  minutes = 0;
  seq = 0;
  failNext = true;
  setState(initialState());
};

export const firmar = (id: string, firmaId: string) =>
  patchTramite(id, (t) => {
    const fecha = tick();
    const firma = t.firmas.find((x) => x.id === firmaId);
    return {
      ...t,
      actualizado: fecha,
      firmas: t.firmas.map((x) => (x.id === firmaId ? { ...x, firmada: true, fecha } : x)),
      eventos: [
        ...t.eventos,
        {
          id: uid("ev"),
          fecha,
          kind: "firma",
          texto: "Firma registrada",
          autor: ME,
          detalle: firma?.rol ?? ""
        }
      ]
    };
  });
