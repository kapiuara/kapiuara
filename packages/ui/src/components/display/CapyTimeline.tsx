import type { ReactNode } from "react";
import { showConnector, timelineDotClass, type CapyTimelineTone } from "./timelineLogic";
import "./display.css";

export type CapyTimelineItem = {
  text: ReactNode;
  date?: ReactNode;
  tone?: CapyTimelineTone;
};

export type CapyTimelineProps = {
  items: CapyTimelineItem[];
  className?: string;
};

/** Línea de tiempo vertical (historial). El último ítem no dibuja conector. */
export function CapyTimeline({ items, className }: CapyTimelineProps) {
  return (
    <ol className={["capy-timeline", className].filter(Boolean).join(" ")}>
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

export default CapyTimeline;
