// Los ids que crea el armador. Son permanentes (la clave de las respuestas), así que el de algo que
// se quitó no tiene que volver a salir para otra cosa: por eso los del paquete son al azar y no el
// primer número libre.
import { KAPI_FORM_OTHER_ID } from "../model";
import { validateQuestionnaire } from "../schemaLogic";
import type { KapiBuilderCreateId, KapiBuilderIdKind } from "./types";

/** Si un texto cumple la regla de los ids del modelo. La decide `validateQuestionnaire`: acá no hay otra copia. */
export const isFormId = (id: unknown): id is string =>
  !validateQuestionnaire(
    { schemaVersion: 1, title: "", sections: [{ id: id as string, title: "", questions: [] }] },
    { draft: true }
  ).some((issue) => issue.code === "invalid_id");

/** Las opciones de `createBuilderIds`. */
export type KapiBuilderIdsOptions = {
  /** Con qué empieza cada id. Sin valor, o si daría un id inválido: `s_`, `q_`, `o_` o `r_`. */
  prefix?: string | undefined;
  /** La fuente de azar, entre 0 y 1. Sin valor, `Math.random`. */
  random?: (() => number) | undefined;
};

const PREFIXES: Record<KapiBuilderIdKind, string> = {
  section: "s_",
  question: "q_",
  option: "o_",
  row: "r_"
};
const SUFFIX_LENGTH = 8;
const ATTEMPTS = 10;

/** El creador de ids del paquete: un prefijo y ocho letras o números al azar, sin repetir los usados. */
export const createBuilderIds = (options: KapiBuilderIdsOptions = {}): KapiBuilderCreateId => {
  const random = options.random ?? Math.random;
  const suffix = (): string =>
    Array.from({ length: SUFFIX_LENGTH }, () => Math.min(Math.floor(random() * 36), 35).toString(36)).join(
      ""
    );
  return ({ kind, taken }) => {
    const own = options.prefix;
    const prefix =
      own !== undefined && isFormId(own + "0".repeat(SUFFIX_LENGTH)) ? own : (PREFIXES[kind] ?? "q_");
    for (let i = 0; i < ATTEMPTS; i++) {
      const id = prefix + suffix();
      if (!taken.has(id)) return id;
    }
    // Una fuente que repite siempre lo mismo no puede dejar esto dando vueltas.
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
};

const createDefaultId = createBuilderIds();

/** Un id nuevo: el de la app si sirve, o uno del paquete. En una opción, `other` está reservado. */
export const nextId = (
  kind: KapiBuilderIdKind,
  taken: ReadonlySet<string>,
  createId: KapiBuilderCreateId = createDefaultId
): string => {
  const used =
    kind === "option" && !taken.has(KAPI_FORM_OTHER_ID) ? new Set([...taken, KAPI_FORM_OTHER_ID]) : taken;
  const id = createId({ kind, taken: used });
  return isFormId(id) && !used.has(id) ? id : createDefaultId({ kind, taken: used });
};
