import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { Check, Copy } from "lucide-react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

import { KapiButton, type KapiButtonProps } from "./KapiButton";
import { copyText } from "./copyLogic";
import { present } from "./inputLogic";

export type KapiCopyButtonLabels = {
  /** Nombre del botón en reposo. */
  copy: string;
  /** Nombre y texto mientras muestra que copió. */
  copied: string;
};

export const DEFAULT_COPY_BUTTON_LABELS: KapiCopyButtonLabels = {
  copy: "Copiar",
  copied: "Copiado"
};

/** Cuánto dura el «Copiado» antes de volver al estado normal. */
export const COPY_FEEDBACK_MS = 2000;

/** Lo de `KapiButton` (tono, variante, tamaño, `render`…) más lo propio. */
export type KapiCopyButtonProps = Omit<KapiButtonProps, "onClick" | "children" | "icon"> & {
  /** Ref al `<button>`. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Lo que se copia. */
  value: string;
  /** Texto del botón. Sin esto queda sólo el ícono, con el nombre del locale. */
  children?: ReactNode;
  /**
   * Avisa el resultado REAL: `true` si el portapapeles aceptó, `false` si no había portapapeles o
   * rechazó. No es un «se intentó»: con `false` el botón tampoco confirma.
   */
  onCopy?: ((ok: boolean) => void) | undefined;
  /** Textos propios (`copy`, `copied`). */
  labels?: KapiLabelsOverride<KapiCopyButtonLabels> | undefined;
};

/**
 * Botón que copia un valor y **confirma sólo si copió de verdad**.
 *
 * Eso último es todo el componente. El portapapeles pide contexto seguro y permiso: en http sin
 * TLS `navigator.clipboard` ni existe, y la promesa puede rechazar. Un botón que dice «Copiado»
 * pase lo que pase es peor que uno que no dice nada, porque la persona se va creyendo que tiene el
 * valor y lo descubre al pegar.
 *
 * La confirmación vuelve sola a los 2 s (`COPY_FEEDBACK_MS`) y el temporizador se limpia al
 * desmontar.
 */
export function KapiCopyButton({ value, children, onCopy, labels, ref, ...rest }: KapiCopyButtonProps) {
  const tx = useLabels("copyButton", DEFAULT_COPY_BUTTON_LABELS, labels);
  const [copied, setCopied] = useState(false);
  const botonRef = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /*
   * Hace falta saber si seguimos montados, y no alcanza con limpiar el timer al desmontar.
   *
   * La limpieza corre UNA vez. Si el portapapeles resuelve después, la continuación igual tocaría
   * el estado y programaría un timer nuevo —ya sin nadie que lo limpie—, así que la promesa de
   * «se limpia al desmontar» sería falsa justo en el camino donde importa.
   */
  const montado = useRef(true);
  // El helper del repo, no un merge a mano: el propio hace bien la limpieza al desmontar.
  const refs = useMergedRefs(botonRef, ref);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const copiar = async () => {
    const ok = await copyText(value, botonRef.current);
    // Desmontado mientras la copia volaba: ni se avisa ni se toca el estado.
    if (!montado.current) return;
    onCopy?.(ok);
    if (!ok) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
  };

  /*
   * UNA sola decisión de «¿hay texto?» y UNA sola etiqueta.
   *
   * Antes eran tres expresiones sueltas y no coincidían: `children={false}` no dibuja nada —React
   * no pinta booleanos— pero no es `undefined`, así que el botón dejaba de ser sólo-ícono Y se
   * quedaba sin `aria-label`. O sea un botón sin nombre accesible.
   */
  const conTexto = present(children);
  const etiqueta = copied ? tx.copied : tx.copy;
  return (
    <KapiButton
      {...rest}
      ref={refs}
      icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      iconOnly={!conTexto}
      aria-label={conTexto && !copied ? undefined : etiqueta}
      onClick={() => void copiar()}
    >
      {conTexto ? (copied ? tx.copied : children) : undefined}
    </KapiButton>
  );
}
