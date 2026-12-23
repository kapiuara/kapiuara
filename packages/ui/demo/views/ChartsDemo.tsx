import { KapiBarChart, type KapiBarChartSeries } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos a propósito: la regresión visual fotografía esta pantalla, así que nada de
   Date.now() ni azar. Son números de inscripciones inventados, con la forma que tendrían. */

const MESES = ["Marzo", "Abril", "Mayo", "Junio"];

const DOS: KapiBarChartSeries[] = [
  { id: "inscriptos", label: "Inscriptos", values: [1240, 1680, 1430, 1890] },
  { id: "finalizados", label: "Finalizados", values: [320, 280, 410, 365] }
];

const UNA: KapiBarChartSeries[] = [
  { id: "tramites", label: "Trámites resueltos", values: [86, 124, 97, 142] }
];

const SEDES = ["Montevideo", "Salto", "Punta del Este"];

const CINCO: KapiBarChartSeries[] = [
  { id: "ing", label: "Tecnología", values: [420, 110, 95] },
  { id: "psi", label: "Atención", values: [380, 140, 70] },
  { id: "der", label: "Legales", values: [310, 90, 120] },
  { id: "med", label: "Operaciones", values: [260, 60, 40] },
  { id: "com", label: "Comunicación", values: [180, 75, 55] }
];

/* Porcentajes ya redondeados: la primera fila suma 100,1. */
const PREGUNTAS = ["La página es clara", "Encontré lo que buscaba", "Volvería a usarla"];
const ACUERDO: KapiBarChartSeries[] = [
  { id: "1", label: "Muy en desacuerdo", values: [5.3, 12.5, 7.5] },
  { id: "2", label: "En desacuerdo", values: [10.5, 17.5, 10] },
  { id: "3", label: "Neutral", values: [15.8, 20, 12.5] },
  { id: "4", label: "De acuerdo", values: [36.9, 30, 27.5] },
  { id: "5", label: "Muy de acuerdo", values: [31.6, 20, 42.5] }
];
const PASOS_8: KapiBarChartSeries[] = Array.from({ length: 8 }, (_, i) => ({
  id: `p${i + 1}`,
  label: `Paso ${i + 1}`,
  values: [12.5]
}));

const NOTAS = Array.from({ length: 11 }, (_, i) => String(i));
const RESPUESTAS = [0, 0, 1, 0, 2, 3, 4, 8, 12, 7, 3];
const NOTA: KapiBarChartSeries[] = [
  { id: "total", label: "Total", values: RESPUESTAS.map((n) => n * 2.5) },
  { id: "centro", label: "Centro", values: [0, 0, 0, 0, 0, 8.3, 8.3, 16.7, 33.3, 25, 8.4] }
];
const LARGAS = [
  "Desde una computadora",
  "Desde el teléfono, con la aplicación que instalé para hacer los trámites",
  "Otro"
];
const DESDE: KapiBarChartSeries[] = [{ id: "total", label: "Total", values: [14.7, 85.3, 100] }];

const decimal = (n: number) => `${n.toFixed(1).replace(".", ",")} %`;

const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const PASOS = [1, 2, 3, 4, 5] as const;

/** Catálogo de la paleta de datos: los ocho slots categóricos y los cinco pasos secuenciales. */
const Paleta = () => (
  <div className="chd-palette">
    <div>
      <div className="kapi-ct">Categórica · orden fijo</div>
      <ul className="chd-swatches" aria-label="Paleta categórica">
        {SLOTS.map((slot) => (
          <li key={slot} className="chd-swatch">
            <span className="chd-swatch__chip" style={{ background: `var(--kapi-series-${slot})` }} />
            <code className="kapi-code">series-{slot}</code>
          </li>
        ))}
      </ul>
    </div>
    <div>
      <div className="kapi-ct">Secuencial · un matiz, claro a oscuro</div>
      <ul className="chd-swatches" aria-label="Rampa secuencial">
        {PASOS.map((paso) => (
          <li key={paso} className="chd-swatch">
            <span className="chd-swatch__chip" style={{ background: `var(--kapi-seq-${paso})` }} />
            <code className="kapi-code">seq-{paso}</code>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

/** Pantalla de gráficos: el de barras y la paleta de la que sale su color. */
export const ChartsDemo = () => (
  <DemoPage
    title="Gráficos"
    subtitle="Barras agrupadas sobre la paleta de datos, con la vista de tabla incorporada."
  >
    <DemoCard title="Dos series: el valor va sólo en la más alta">
      <p className="kapi-muted chd-note">
        Ocho barras: una etiqueta al lado de cada marca deja de leerse. Funcionan <b>porque</b> son escasas,
        así que se escribe la que cuenta la historia.
      </p>
      <KapiBarChart title="Movimiento del período" categories={MESES} series={DOS} />
    </DemoCard>

    <DemoCard title="Apiladas: cómo se reparte un total">
      <p className="kapi-muted chd-note">
        El eje llega a la <b>suma</b> de cada categoría, no al mayor valor suelto.
      </p>
      <KapiBarChart title="Inscriptos por sede" categories={SEDES} series={CINCO} stacked />
    </DemoCard>

    <DemoCard title="Con pocas barras se escriben todas">
      <p className="kapi-muted chd-note">
        Hasta seis barras entran de un vistazo, así que <code className="kapi-code">auto</code> las escribe
        todas. El modo se fuerza con <code className="kapi-code">values</code>:{" "}
        <code className="kapi-code">all</code>, <code className="kapi-code">max</code> o{" "}
        <code className="kapi-code">none</code>.
      </p>
      <KapiBarChart title="Finalizados por sede" categories={SEDES} series={[CINCO[0]!]} />
    </DemoCard>

    <DemoCard title="Una sola serie, sin leyenda">
      <p className="kapi-muted chd-note">Con una serie la leyenda sobra: el título ya la nombra.</p>
      <KapiBarChart title="Trámites resueltos por mes" categories={MESES} series={UNA} />
    </DemoCard>

    <DemoCard title="Cinco series, con leyenda">
      <p className="kapi-muted chd-note">
        Con cinco series la leyenda pasa a ser obligatoria: el color solo ya no dice cuál es cuál. El orden es
        fijo, la serie N toma siempre el slot N, así filtrar series no repinta a las que quedan.
      </p>
      <KapiBarChart title="Inscriptos por especialidad y sede" categories={SEDES} series={CINCO} />
    </DemoCard>

    <DemoCard title="Arranca en la tabla">
      <p className="kapi-muted chd-note">
        La vista es estado controlable (<code className="kapi-code">view</code> /{" "}
        <code className="kapi-code">defaultView</code> / <code className="kapi-code">onViewChange</code>), así
        una app puede recordar en cuál lo dejó cada usuario.
      </p>
      <KapiBarChart
        title="Inscriptos por especialidad y sede"
        categories={SEDES}
        series={CINCO}
        defaultView="table"
      />
    </DemoCard>

    <DemoCard title="La paleta">
      <p className="kapi-muted chd-note">
        Los colores de los gráficos son familia propia y no reusan los de estado: una serie pintada de{" "}
        <code className="kapi-code">danger</code> diría «esto está mal» cuando no lo está. El slot 1 es{" "}
        <code className="kapi-code">var(--kapi-primary)</code>, así que sigue al acento del tema. Los pares
        adyacentes se verifican bajo daltonismo en el gate de <code className="kapi-code">pnpm check</code>.
      </p>
      <Paleta />
    </DemoCard>

    <DemoCard title="Los pasos de una escala, con el eje hasta 100">
      <p className="kapi-muted chd-note">
        Con <code className="kapi-code">palette="ordinal"</code> las series son un solo matiz que se aleja del
        fondo en cada paso, así el orden se lee sin mirar la leyenda. Con{" "}
        <code className="kapi-code">max</code> el eje termina donde dices: la primera fila suma 100,1 por el
        redondeo y no lo estira hasta 150.
      </p>
      <KapiBarChart
        title="Acuerdo por afirmación"
        categories={PREGUNTAS}
        series={ACUERDO}
        palette="ordinal"
        max={100}
        horizontal
        stacked
        values="all"
        unit={(n) => `${n} %`}
      />
      <KapiBarChart
        title="Las mismas respuestas, desde el centro"
        categories={PREGUNTAS}
        series={ACUERDO}
        palette="ordinal"
        max={100}
        tickCount={2}
        diverging
        values="all"
        unit={(n) => `${n} %`}
      />
      <KapiBarChart
        title="Ocho pasos, el máximo"
        categories={["Escala"]}
        series={PASOS_8}
        palette="ordinal"
        max={100}
        horizontal
        stacked
      />
    </DemoCard>

    <DemoCard title="Etiquetas cortas y valores enteros">
      <p className="kapi-muted chd-note">
        Acostado, el valor va siempre después de la barra: el gráfico le guarda lugar al más largo. Con{" "}
        <code className="kapi-code">fitLabels</code> la columna de las categorías se ajusta a la etiqueta más
        larga, hasta <code className="kapi-code">labelWidth</code>.
      </p>
      <KapiBarChart
        title="¿Cuánto la recomendarías?"
        categories={NOTAS}
        series={NOTA}
        horizontal
        fitLabels
        values="all"
        unit={(n) => `${n} %`}
        formatValue={(value) => `${decimal(value)} (${Math.round(value * 0.4)})`}
      />
      <KapiBarChart
        title="¿Desde dónde respondiste?"
        categories={LARGAS}
        series={DESDE}
        max={100}
        horizontal
        fitLabels
        values="all"
        axisLabel="Porcentaje de respuestas"
        unit={(n) => `${n} %`}
        formatValue={(value) => `${decimal(value)} (157 respuestas)`}
      />
    </DemoCard>
  </DemoPage>
);
