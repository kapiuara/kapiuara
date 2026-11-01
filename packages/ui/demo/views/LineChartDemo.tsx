import { KapiLineChart, KapiSparkline, KapiStat, type KapiLineChartSeries } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos: esta pantalla entra a la regresión visual. */

const MESES = ["Mar", "Abr", "May", "Jun", "Jul", "Ago"];

const UNA: KapiLineChartSeries[] = [
  { id: "sesiones", label: "Sesiones", values: [820, 940, 1100, 1040, 1260, 1380] }
];

const TRES: KapiLineChartSeries[] = [
  { id: "ing", label: "Tecnología", values: [320, 345, 410, 395, 460, 505] },
  { id: "psi", label: "Atención", values: [280, 300, 290, 340, 355, 370] },
  { id: "der", label: "Legales", values: [210, 195, 230, 260, 245, 280] }
];

const CORTA: KapiLineChartSeries[] = [{ id: "uno", label: "Un solo dato", values: [42] }];

export const LineChartDemo = () => (
  <DemoPage
    title="Gráficos · líneas"
    subtitle="Tendencia en el tiempo, sobre la misma paleta de datos y con la misma vista de tabla."
  >
    <DemoCard title="Una serie, con área">
      <p className="kapi-muted chd-note">
        El área se rellena <b>sólo</b> con una serie: dos rellenos encima se tapan y dejan de poder
        compararse, así que con más de una se ignora y quedan las líneas. Con una sola serie tampoco hay
        leyenda, porque el título ya la nombra.
      </p>
      <KapiLineChart title="Sesiones por mes" categories={MESES} series={UNA} area />
    </DemoCard>

    <DemoCard title="Sparkline: tendencia al lado de un número">
      <p className="kapi-muted chd-note">
        Sin ejes ni leyenda: no es un gráfico que se lee, es contexto al lado de un número que sí se lee. Se
        nombra solo con el dato («Tendencia: sube, de 820 a 1380»), porque obligar a escribir ese texto sería
        el camino seguro a que quede sin nombre.
      </p>
      <div className="kapi-statgrid">
        <KapiStat
          label="Sesiones"
          value="1380"
          note={<KapiSparkline values={[820, 940, 1100, 1040, 1260, 1380]} />}
          tone="success"
        />
        <KapiStat
          label="Trámites demorados"
          value="41"
          note={<KapiSparkline values={[12, 18, 24, 31, 36, 41]} tone="danger" area />}
          tone="danger"
        />
        <KapiStat
          label="Promedio de especialidad"
          value="7,4"
          note={<KapiSparkline values={[7.1, 7.3, 7.2, 7.4, 7.4, 7.4]} slot={3} />}
        />
      </div>
    </DemoCard>

    <DemoCard title="Tres series, con el nombre en el extremo">
      <p className="kapi-muted chd-note">
        El nombre va escrito donde termina cada línea, que es donde aterriza el ojo: así se sabe cuál es cuál
        sin ir y volver a la leyenda a comparar colores.
      </p>
      <KapiLineChart title="Inscriptos por especialidad" categories={MESES} series={TRES} />
    </DemoCard>

    <DemoCard title="Un solo punto">
      <p className="kapi-muted chd-note">
        Una línea de un punto es un punto, y va al medio: pegarlo al borde izquierdo se leería como «empieza
        acá y se corta», que no es lo que dice un único valor.
      </p>
      <KapiLineChart title="Medición única" categories={["Agosto"]} series={CORTA} />
    </DemoCard>

    <DemoCard title="Los mismos datos, en tabla">
      <p className="kapi-muted chd-note">
        Igual que en las barras, la tabla no es un extra: es lo que hace legible el gráfico cuando el color no
        alcanza, y es lo que recorre un lector de pantalla.
      </p>
      <KapiLineChart
        title="Inscriptos por especialidad"
        categories={MESES}
        series={TRES}
        defaultView="table"
      />
    </DemoCard>
  </DemoPage>
);
