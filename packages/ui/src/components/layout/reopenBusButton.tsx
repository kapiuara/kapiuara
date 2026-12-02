import { ChevronsLeft, ChevronsRight } from "lucide-react";
import type { KapiReopenInfo } from "./reopenBus";
import "../navigation/navigation.css";

type ReopenBusButtonProps = {
  /** Lo que publicó el slot. */
  info: KapiReopenInfo;
  /** Clase de la anfitriona (con `kapi-paneltoggle`, que es la que lo dibuja). */
  className?: string | undefined;
  /** `data-slot` de la parte, cuando la anfitriona la expone. */
  "data-slot"?: string | undefined;
};

/**
 * El botón de reabrir el panel plegado, tal como lo dibuja cualquier anfitriona del bus
 * (`KapiShell`, `KapiPageHeader`, `KapiAppBar`). Uno solo para que el contrato —`aria-expanded`
 * en falso, `aria-controls` al panel, la flecha hacia el contenido— no se escriba tres veces.
 * Interno: no sale del barril.
 */
export function ReopenBusButton({ info, className, "data-slot": dataSlot }: ReopenBusButtonProps) {
  const Icon = info.side === "right" ? ChevronsLeft : ChevronsRight;
  return (
    <button
      type="button"
      className={className}
      {...(dataSlot === undefined ? {} : { "data-slot": dataSlot })}
      onClick={info.expand}
      aria-label={info.label}
      aria-expanded={false}
      aria-controls={info.controls}
    >
      <Icon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
