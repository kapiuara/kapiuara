import type { HTMLAttributes, ReactNode } from "react";
import { showConnector, timelineDotClass, type CapyTimelineTone } from "./timelineLogic";
import "./display.css";

export type CapyTimelineItem = {
  text: ReactNode;
  date?: ReactNode;
  tone?: CapyTimelineTone;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<ol>`. */
export type CapyTimelineProps = Omit<HTMLAttributes<HTMLOListElement>, "children"> & {
  /** Eventos en orden de aparición; cada uno con texto, fecha y tono opcionales. */
  items: CapyTimelineItem[];
};

/** Línea de tiempo vertical (historial). El último ítem no dibuja conector. */
export function CapyTimeline({ items, className, ...rest }: CapyTimelineProps) {
  return (
    <ol {...rest} className={["capy-timeline", className].filter(Boolean).join(" ")}>
      {items.map((it, i) => (
        <li key={i} className="capy-timeline__item">
          <div className="capy-timeline__rail" aria-hidden>
            <span className={timelineDotClass(it.tone)} />
            {showConnector(i, items.length) && <span className="capy-tl-line" />}
          </div>
          <div className="capy-timeline__body">
            <div className="capy-strong">{it.text}</div>
            {it.date != null && <div className="capy-muted">{it.date}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
