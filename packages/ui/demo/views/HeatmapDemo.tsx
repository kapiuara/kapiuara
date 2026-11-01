import { KapiHeatmap } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos: esta pantalla entra a la regresión visual. */

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
const FRANJAS = ["8–10", "10–12", "12–14", "14–16", "16–18", "18–20"];

const OCUPACION = [
  [82, 140, 96, 118, 134, 61],
  [95, 152, 88, 126, 141, 73],
  [78, 133, 102, 131, 128, 58],
  [88, 147, 91, 122, 149, 66],
  [64, 108, 72, 94, 87, 31]
];

const CON_HUECOS = [[12, 34, 51], [8, 29], [21]];

export const HeatmapDemo = () => (
  <DemoPage
    title="Gráficos · mapa de calor"
    subtitle="Magnitud en una grilla, sobre la rampa secuencial de la paleta de datos."
  >
    <DemoCard title="Ocupación por día y franja">
      <p className="kapi-muted chd-note">
        La rampa va en <b>pasos discretos</b>, no en degradé: nadie distingue el 62% del 67% de un gradiente,
        y su leyenda sería una barra continua que tampoco se lee. Con pasos, la leyenda son cuadritos con su
        rango y el ojo compara contra ella.
      </p>
      <KapiHeatmap title="Salas ocupadas" rows={DIAS} columns={FRANJAS} values={OCUPACION} />
    </DemoCard>

    <DemoCard title="Sin dato no es cero">
      <p className="kapi-muted chd-note">
        Una celda sin valor se dibuja hueca, con el borde apenas marcado. Un cero <b>es</b> información —ahí
        no hubo nada— y un hueco es que no sabemos: pintarlos igual sería mentir.
      </p>
      <KapiHeatmap
        title="Trámites por sede y mes"
        rows={["Montevideo", "Salto", "Punta del Este"]}
        columns={["Marzo", "Abril", "Mayo"]}
        values={CON_HUECOS}
      />
    </DemoCard>

    <DemoCard title="Techo propio, para comparar dos mapas">
      <p className="kapi-muted chd-note">
        Sin <code className="kapi-code">max</code> la escala sale del mayor valor de cada grilla, así que dos
        mapas con datos distintos no se pueden comparar entre sí: el mismo color significa cosas distintas.
        Fijando el techo, sí.
      </p>
      <KapiHeatmap
        title="La misma grilla, techo 300"
        rows={DIAS.slice(0, 3)}
        columns={FRANJAS.slice(0, 4)}
        values={OCUPACION.slice(0, 3).map((f) => f.slice(0, 4))}
        max={300}
      />
    </DemoCard>
  </DemoPage>
);
