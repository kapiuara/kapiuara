import { AlertTriangle } from "lucide-react";
import type { KapiSlotAttrs } from "../slotsLogic";

/**
 * El motivo por el que no se aceptó lo escrito, debajo de un campo de fecha que no tiene otro lugar donde
 * decirlo: un chip, uno nombrado con `aria-label` o el que está dentro de un `KapiField` de la app. Va adentro
 * del control para que aparecer no lo vuelva a montar, y ocupa lugar en vez de flotar sobre lo de abajo.
 */
export const RejectionReason = ({
  id,
  text,
  announce,
  attrs
}: {
  id: string;
  text: string;
  announce: boolean;
  /** Los atributos de la parte `reason` del campo que lo dibuja. */
  attrs: KapiSlotAttrs;
}) => (
  <span {...attrs} id={id} role={announce ? "alert" : undefined}>
    <AlertTriangle size={13} strokeWidth={2.2} />
    {text}
  </span>
);
