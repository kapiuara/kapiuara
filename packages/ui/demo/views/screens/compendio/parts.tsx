import { Check, Copy } from "lucide-react";
import { KapiButton, KapiTooltip, type KapiButtonProps } from "@kapiuara/ui";
import { useCopiar } from "./acciones";
import { VIGENCIA_DEF } from "./compendioLogic";
import type { Vigencia } from "./mock";

type CopiarProps = Omit<KapiButtonProps, "onClick" | "children"> & {
  texto: string;
  /** Lo que dice el botón antes de copiar. */
  etiqueta: string;
  /** Lo que dice después. */
  hecho: string;
  /** Qué se copia, para distinguir varios botones iguales: «Copiar cita completa» / «Copiado: cita completa». */
  contexto?: string;
};

/** Botón que copia `texto` y pasa a decir `hecho` un instante. */
export const CopiarButton = ({ texto, etiqueta, hecho, contexto, icon, ...rest }: CopiarProps) => {
  const { copiado, copiar } = useCopiar(texto);
  return (
    <KapiButton
      {...rest}
      {...(contexto ? { "aria-label": copiado ? `${hecho}: ${contexto}` : `${etiqueta} ${contexto}` } : {})}
      icon={icon ?? (copiado ? <Check size={14} strokeWidth={2} /> : <Copy size={14} strokeWidth={2} />)}
      onClick={copiar}
    >
      {copiado ? hecho : etiqueta}
    </KapiButton>
  );
};

/** Punto de color + estado de la política, con un tooltip que explica qué significa. */
export const EstadoVigencia = ({ vigencia }: { vigencia: Vigencia }) => {
  const def = VIGENCIA_DEF[vigencia];
  return (
    <KapiTooltip label={def.ayuda}>
      <span className="dg-estado" tabIndex={0}>
        <span className={`dg-dot dg-dot--${def.tono}`} aria-hidden="true" />
        {def.label}
      </span>
    </KapiTooltip>
  );
};
