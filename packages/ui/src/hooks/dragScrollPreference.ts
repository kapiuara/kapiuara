import { createContext } from "react";
import type { KapiDragScrollTrigger } from "./dragScrollLogic";

/**
 * Disparador del arrastre para scrollear que fijó la raíz (`KapiRoot` / `KapiShell`). Sin raíz que lo
 * fije es `undefined`: cada área usa el default (o queda inerte si es de adhesión, ver `optIn`).
 */
export const DragScrollTriggerContext = createContext<KapiDragScrollTrigger | undefined>(undefined);
