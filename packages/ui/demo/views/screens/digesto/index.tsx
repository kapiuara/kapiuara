import type { ReactNode } from "react";
import type { ScreenCtx } from "../screenCtx";
import { BuscadorView } from "./BuscadorView";
import { DigestoPanel } from "./DigestoPanel";
import { DIGESTO_SECTIONS } from "./routes";

/** Pantallas del Digesto, o `null` si la sección no es suya. */
export const renderDigesto = (
  section: string,
  _param: string,
  ctx: ScreenCtx
): { panel: ReactNode; content: ReactNode } | null =>
  section === DIGESTO_SECTIONS.buscador
    ? { panel: <DigestoPanel ctx={ctx} />, content: <BuscadorView ctx={ctx} /> }
    : null;
