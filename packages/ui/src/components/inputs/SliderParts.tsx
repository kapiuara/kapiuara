// Lo que dibujan igual `KapiSlider` y `KapiRangeSlider`: la fila de marcas y los rótulos de las puntas.
import type { ReactNode } from "react";
import type { KapiSlotAttrs } from "../slotsLogic";
import { percentOf } from "./sliderLogic";

/** Las props de una parte: su clase, las del consumidor y las que sume cada elemento. */
export type SliderPart = (
  name: "marks" | "mark" | "ends" | "end",
  ...extra: (string | false | undefined)[]
) => KapiSlotAttrs;

/** Marcas con su número. Ocultas al lector de pantalla: el control ya dice su valor, su mínimo y su máximo. */
export const SliderMarks = ({
  values,
  min,
  max,
  formatValue,
  part
}: {
  values: readonly number[];
  min: number;
  max: number;
  formatValue: ((value: number) => string) | undefined;
  part: SliderPart;
}) =>
  values.length === 0 ? null : (
    <div {...part("marks", values.length > 7 && "kapi-slider__marks--many")} aria-hidden="true">
      {values.map((mark) => {
        const at = percentOf(mark, min, max);
        const edge = at === 0 ? "kapi-slider__mark--start" : at === 100 && "kapi-slider__mark--end";
        return (
          <span key={mark} {...part("mark", edge)} style={{ insetInlineStart: `${at}%` }}>
            <span>{formatValue ? formatValue(mark) : mark}</span>
          </span>
        );
      })}
    </div>
  );

/** Rótulos bajo las puntas de la pista. */
export const SliderEnds = ({
  start,
  end,
  startId,
  endId,
  part
}: {
  start: ReactNode;
  end: ReactNode;
  startId: string;
  endId: string;
  part: SliderPart;
}) =>
  start == null && end == null ? null : (
    <div {...part("ends")}>
      {start != null && (
        <span id={startId} {...part("end", "kapi-slider__end--start")}>
          {start}
        </span>
      )}
      {end != null && (
        <span id={endId} {...part("end", "kapi-slider__end--end")}>
          {end}
        </span>
      )}
    </div>
  );
