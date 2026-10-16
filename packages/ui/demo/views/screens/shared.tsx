import type { ReactNode } from "react";
import type { Tone } from "../mock/types";

export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={`capy-pill capy-pill--${tone}`}>{children}</span>
);

/** Contexto que el demo le pasa a las pantallas (navegación + toggle del rail). */
export type ScreenCtx = {
  go: (group: string, section: string, param?: string) => void;
  railToggle: ReactNode;
};

export const SCREEN_GROUP = "pantallas";
