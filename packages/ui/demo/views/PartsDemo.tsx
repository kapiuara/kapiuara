import { KapiBarChart, type KapiBarChartSeries } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos: esta pantalla entra a la regresión visual. */

const CARRERAS = [
  "Ingeniería en Sistemas",
  "Psicología",
  "Derecho",
  "Comunicación",
  "Medicina",
  "Arquitectura"
];

const INSCRIPTOS: KapiBarChartSeries[] = [
  { id: "insc", label: "Inscriptos", values: [1240, 980, 860, 640, 520, 410] }
];

/* La barra segmentada es el apilado con UNA categoría: no hace falta otro componente. */
const PARTES: KapiBarChartSeries[] = [
  { id: "presencial", label: "Presencial", values: [2180] },
  { id: "semi", label: "Semipresencial", values: [1340] },
  { id: "virtual", label: "Virtual", values: [890] },
  { id: "otros", label: "Otros", values: [240] }
];

export const PartsDemo = () => (
  <DemoPage
    title="Gráficos · partes de un total"
    subtitle="Las dos formas que responden lo que una torta intenta responder, y lo hacen legible."
  >
    <DemoCard title="Barras ordenadas: comparar las partes entre sí">
      <p className="kapi-muted chd-note">
        Acostadas y de mayor a menor. Comparamos longitudes sobre una base común mucho mejor que ángulos: acá
        el ranking se lee sin contar. Y acostadas porque los nombres son largos — en vertical se amontonan o
        se rotan, y una etiqueta rotada no se lee.
      </p>
      <KapiBarChart
        title="Inscriptos por carrera"
        categories={CARRERAS}
        series={INSCRIPTOS}
        horizontal
        sort="desc"
      />
    </DemoCard>

    <DemoCard title="Barra segmentada: cómo se parte un total">
      <p className="kapi-muted chd-note">
        Es el apilado con <b>una sola categoría</b>, así que no hace falta otro componente. Sirve para ver el
        reparto de un vistazo; si además hay que comparar las partes entre sí, van las barras de arriba. Hasta
        seis partes: el resto se agrupa en «Otros», porque una cola que nadie va a leer sólo agrega colores.
      </p>
      <KapiBarChart
        title="Matrícula por modalidad"
        categories={["2026"]}
        series={PARTES}
        stacked
        horizontal
      />
    </DemoCard>

    <DemoCard title="El orden por defecto no se toca">
      <p className="kapi-muted chd-note">
        Sin <code className="kapi-code">sort</code> las categorías quedan como vinieron, y es a propósito:
        cuando el eje significa algo —meses, pasos de un trámite— reordenar por tamaño destruye la información
        que el orden llevaba.
      </p>
      <KapiBarChart
        title="Trámites por mes"
        categories={["Marzo", "Abril", "Mayo", "Junio"]}
        series={[{ id: "t", label: "Trámites", values: [320, 180, 410, 260] }]}
      />
    </DemoCard>
  </DemoPage>
);
