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
  </DemoPage>
);
