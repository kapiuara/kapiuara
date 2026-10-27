import type { ReactNode } from "react";

/** Contexto que el demo le pasa a las pantallas (navegación + chrome del demo). */
export type ScreenCtx = {
  go: (group: string, section: string, param?: string) => void;
  demoChrome: ReactNode;
};

export const SCREEN_GROUP = "pantallas";
