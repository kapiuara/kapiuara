import {
  KapiRangeAxis,
  KapiRangeBar,
  KapiRangeLegend,
  type KapiRangeLegendItem,
  type KapiRangeSegment
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MIN = 6;
const MAX = 20;
const TICKS = [6, 9, 13, 17, 20];
const hour = (v: number) => `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, "0")}`;

const LEGEND: KapiRangeLegendItem[] = [
  { label: "Horario teórico", variant: "soft" },
  { label: "Fichado", variant: "solid" },
  { label: "Sin salida", variant: "open", tone: "danger" }
];

type Day = {
  day: string;
  planned?: [number, number];
  clocked?: [number, number];
  open?: number;
  note: string;
};

const DAYS: Day[] = [
  { day: "Lunes 1", planned: [8, 15], clocked: [7.9, 15.1], note: "7 h 12 min" },
  { day: "Martes 2", planned: [8, 15], clocked: [8.5, 14], note: "5 h 30 min" },
  { day: "Miércoles 3", planned: [8, 15], open: 8.1, note: "Sin salida" },
  { day: "Jueves 4", planned: [13, 19], clocked: [12.9, 19.2], note: "6 h 18 min" },
  { day: "Viernes 5", planned: [8, 12], note: "Ausente" },
  { day: "Sábado 6", note: "Sin horario" }
];

const segmentsOf = (d: Day): KapiRangeSegment[] => [
  ...(d.planned
    ? [{ from: d.planned[0], to: d.planned[1], variant: "soft" as const, label: "Horario" }]
    : []),
  ...(d.clocked ? [{ from: d.clocked[0], to: d.clocked[1], label: "Fichado" }] : []),
  ...(d.open !== undefined
    ? [{ from: d.open, variant: "open" as const, tone: "danger" as const, label: "Sin salida desde" }]
    : [])
];

const cell = {
  padding: "8px 12px",
  borderBottom: "1px solid var(--kapi-line)",
  verticalAlign: "middle"
} as const;

export const RangeBarDemo = () => (
  <DemoPage
    title="Barra de rangos"
    subtitle="Rangos sobre una misma pista: el horario previsto, lo que pasó y lo que quedó abierto. Con leyenda y eje para la cabecera de una columna."
  >
    <DemoCard title="Asistencia · una fila por día">
      <div style={{ overflowX: "auto" }}>
        <table
          style={{ width: "100%", minWidth: 480, borderCollapse: "collapse", fontSize: "var(--kapi-fs-sm)" }}
        >
          <thead>
            <tr>
              <th style={{ ...cell, textAlign: "start", width: 140 }}>Día</th>
              <th style={{ ...cell, textAlign: "start" }}>
                <div style={{ display: "grid", gap: 6 }}>
                  <KapiRangeLegend items={LEGEND} />
                  <KapiRangeAxis min={MIN} max={MAX} ticks={TICKS} format={(v) => `${v} h`} />
                </div>
              </th>
              <th style={{ ...cell, textAlign: "end", width: 120 }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {DAYS.map((d) => (
              <tr key={d.day}>
                <td style={cell}>{d.day}</td>
                <td style={cell}>
                  <KapiRangeBar
                    min={MIN}
                    max={MAX}
                    format={hour}
                    segments={segmentsOf(d)}
                    {...(segmentsOf(d).length ? {} : { "aria-label": d.note })}
                  />
                </td>
                <td style={{ ...cell, textAlign: "end" }}>{d.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DemoCard>

    <DemoCard title="Tonos · reservas de un aula">
      <div style={{ display: "grid", gap: 10, maxWidth: 560 }}>
        <KapiRangeAxis min={8} max={22} ticks={[8, 12, 16, 22]} format={(v) => `${v} h`} />
        <KapiRangeBar
          min={8}
          max={22}
          format={hour}
          segments={[
            { from: 8, to: 10, tone: "info", label: "Clase" },
            { from: 10.5, to: 12, tone: "success", label: "Taller" },
            { from: 14, to: 17, tone: "warning", label: "Examen" },
            { from: 18, to: 21.5, tone: "neutral", label: "Mantenimiento" }
          ]}
        />
        <KapiRangeLegend
          items={[
            { label: "Clase", tone: "info" },
            { label: "Taller", tone: "success" },
            { label: "Examen", tone: "warning" },
            { label: "Mantenimiento", tone: "neutral" }
          ]}
        />
      </div>
    </DemoCard>
  </DemoPage>
);
