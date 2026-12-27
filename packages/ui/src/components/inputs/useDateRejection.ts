import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { formatValue, type KapiCalendarLabels, type KapiDatePattern } from "./datePickerLogic";

type RejectReason = "invalid" | "out-of-range";

type UseDateRejectionOptions = {
  /** El campo dibuja su propio envoltorio: hay dónde escribir el motivo. */
  active: boolean;
  tx: Pick<KapiCalendarLabels, "inputInvalid" | "inputOutOfRange">;
  min: Date | undefined;
  max: Date | undefined;
  pattern: KapiDatePattern;
};

/**
 * Lo escrito que el campo no aceptó. Queda a la vista (`held`) marcado como inválido hasta que se corrige:
 * volver solo al valor anterior hacía que se guardara un dato que la persona no eligió.
 */
export const useDateRejection = ({ active, tx, min, max, pattern }: UseDateRejectionOptions) => {
  const [rejected, setRejected] = useState<{ text: string; reason: RejectReason } | null>(null);
  const reason = !rejected
    ? ""
    : rejected.reason === "invalid"
      ? tx.inputInvalid(rejected.text)
      : tx.inputOutOfRange(formatValue(min, "date", pattern), formatValue(max, "date", pattern));
  return {
    reject: (text: string, why: RejectReason) => setRejected({ text, reason: why }),
    held: rejected !== null,
    clear: () => setRejected(null),
    /** El motivo, para la validación nativa del formulario. */
    reason,
    /** El motivo, para mostrarlo como el error del campo propio. */
    message: (active && reason ? reason : undefined) as ReactNode
  };
};

/**
 * Le cuenta al formulario que el campo tiene un texto sin aceptar: al nativo con `setCustomValidity`, que
 * frena el envío, y a la app con `onInvalidChange`, también si el campo se desmonta con el texto sin corregir.
 */
export const useRejectionNotice = (
  inputRef: RefObject<HTMLInputElement | null>,
  { held, reason }: { held: boolean; reason: string },
  onInvalidChange: ((invalid: boolean, why?: "unmounted") => void) | undefined
) => {
  const notify = useRef(onInvalidChange);
  useEffect(() => {
    notify.current = onInvalidChange;
  });
  useEffect(() => {
    const input = inputRef.current;
    if (!held || !input) return;
    // Un texto propio puede venir vacío, y con `""` el navegador da el campo por válido.
    input.setCustomValidity(reason || input.value);
    return () => input.setCustomValidity("");
  }, [inputRef, held, reason]);
  const told = useRef(false);
  useEffect(() => {
    if (told.current === held) return;
    told.current = held;
    notify.current?.(held);
  }, [held]);
  useEffect(
    () => () => {
      if (told.current) notify.current?.(false, "unmounted");
      told.current = false;
    },
    []
  );
};
