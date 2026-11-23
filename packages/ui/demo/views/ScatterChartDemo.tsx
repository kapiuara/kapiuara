import { KapiScatterChart, type KapiScatterSeries } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos: esta pantalla entra a la regresión visual. */

const CARRERAS: KapiScatterSeries[] = [
  {
    id: "grado",
    label: "Grado",
    points: [
      { x: 820, y: 96, label: "Sistemas" },
      { x: 640, y: 71, label: "Civil" },
      { x: 410, y: 58, label: "Industrial" },
      { x: 950, y: 120, label: "Contador" },
      { x: 300, y: 25, label: "Letras" },
      { x: 520, y: 64, label: "Psicología" }
    ]
  },
  {
    id: "posgrado",
    label: "Posgrado",
    points: [
      { x: 120, y: 38, label: "MBA" },
      { x: 90, y: 31, label: "Esp. Tributaria" },
      { x: 60, y: 14, label: "Mg. Educación" }
    ]
  }
];

/** Sueldos: lejos del origen, que es donde se ve por qué el eje NO arranca en cero. */
const SUELDOS: KapiScatterSeries[] = [
  {
    id: "2026",
    label: "2026",
    points: [
      { x: 2, y: 1180000, label: "Junior" },
      { x: 5, y: 1640000, label: "Semi" },
      { x: 9, y: 2250000, label: "Senior" },
      { x: 14, y: 2610000, label: "Lead" }
    ]
  }
];

export const ScatterChartDemo = () => (
  <DemoPage
    title="Gráficos · dispersión"
    subtitle="Dos ejes numéricos: una nube de puntos, no una serie contra categorías."
  >
    <DemoCard title="Dos series">
      <p className="kapi-muted chd-note">
        Es una <b>forma nueva y no una prop</b> de otra: todas las demás llevan un eje categórico (
        <code className="kapi-code">categories</code>) y una serie de valores contra él. Acá cada punto tiene
        dos números y no hay categorías.
      </p>
      <KapiScatterChart
        title="Inscriptos contra egresados"
        series={CARRERAS}
        xLabel="Inscriptos"
        yLabel="Egresados"
      />
    </DemoCard>

    <DemoCard title="El eje NO arranca en cero, y es a propósito">
      <p className="kapi-muted chd-note">
        El eje de una <b>barra</b> tiene que arrancar en cero, porque el largo de la barra ES el valor y
        truncarlo miente sobre las proporciones. El de una dispersión es una <b>ventana</b> sobre los datos:
        forzarlo a cero aplastaría la nube contra una esquina. Son dos reglas distintas, no la misma escrita
        dos veces.
      </p>
      <KapiScatterChart
        title="Sueldo por años de experiencia"
        series={SUELDOS}
        xLabel="Años"
        yLabel="Sueldo"
      />
    </DemoCard>

    <DemoCard title="Los mismos datos, en tabla">
      <p className="kapi-muted chd-note">
        Una fila <b>por punto</b>, con sus dos coordenadas. El modelo categoría × serie del resto de los
        gráficos tendría que tirar una de las dos.
      </p>
      <KapiScatterChart
        title="Inscriptos contra egresados"
        series={CARRERAS}
        xLabel="Inscriptos"
        yLabel="Egresados"
        defaultView="table"
      />
    </DemoCard>
  </DemoPage>
);

export default ScatterChartDemo;
