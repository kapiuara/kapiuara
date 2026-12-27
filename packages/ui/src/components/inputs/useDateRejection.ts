import { useState, type ReactNode } from "react";
import { formatValue, type KapiCalendarLabels, type KapiDatePattern } from "./datePickerLogic";

type RejectReason = "invalid" | "out-of-range";

/**
 * El motivo por el que el campo volvió al valor anterior, para mostrarlo como su error hasta que se
 * vuelve a escribir o cambia el valor. Sólo si el campo dibuja su propio envoltorio (`active`): sin él no hay dónde escribirlo.
 */
export const useDateRejection = (active: boolean) => {
  const [rejected, setRejected] = useState<{ text: string; reason: RejectReason } | null>(null);
  return {
    reject: (text: string, reason: RejectReason) => setRejected({ text, reason }),
    clear: () => setRejected(null),
    message: (
      tx: Pick<KapiCalendarLabels, "inputInvalid" | "inputOutOfRange">,
      min: Date | undefined,
      max: Date | undefined,
      pattern: KapiDatePattern
    ): ReactNode => {
      if (!active || !rejected) return undefined;
      return rejected.reason === "invalid"
        ? tx.inputInvalid(rejected.text)
        : tx.inputOutOfRange(formatValue(min, "date", pattern), formatValue(max, "date", pattern));
    }
  };
};
