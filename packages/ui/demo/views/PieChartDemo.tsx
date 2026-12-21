import { KapiPieChart, KapiSeriesSwatch, type KapiPieChartSlice } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./charts-demo.css";

/* Datos fijos: esta pantalla entra a la regresión visual. Importes inventados. */

const GASTOS: KapiPieChartSlice[] = [
  { id: "sueldos", label: "Sueldos", value: 612000 },
  { id: "alquiler", label: "Alquiler", value: 184000 },
  { id: "servicios", label: "Servicios", value: 96500 },
  { id: "insumos", label: "Insumos", value: 58200 }
];

const ACTIVO: KapiPieChartSlice[] = [
  { id: "caja", label: "Caja y bancos", value: 320 },
  { id: "creditos", label: "Créditos", value: 210 },
  { id: "bienes", label: "Bienes de uso", value: 470 }
];

/** Diez rubros: de la novena porción en adelante se suman en «Otros». */
const RUBROS: KapiPieChartSlice[] = [
  { id: "r1", label: "Ventas", value: 340 },
  { id: "r2", label: "Servicios", value: 210 },
  { id: "r3", label: "Intereses", value: 120 },
  { id: "r4", label: "Alquileres", value: 90 },
  { id: "r5", label: "Comisiones", value: 70 },
  { id: "r6", label: "Regalías", value: 55 },
  { id: "r7", label: "Subsidios", value: 40 },
  { id: "r8", label: "Donaciones", value: 30 },
  { id: "r9", label: "Recuperos", value: 20 },
  { id: "r10", label: "Diversos", value: 10 }
];

const pesos = (n: string) => `$ ${n}`;

export const PieChartDemo = () => (
  <DemoPage title="Gráficos · torta" subtitle="Cómo se reparte un total entre pocas partes.">
    <DemoCard title="Anillo con el total al centro">
      <p className="kapi-muted chd-note">
        La leyenda escribe el porcentaje de cada porción y los porcentajes suman exactamente 100. El valor
        exacto, con su unidad, está en la tabla.
      </p>
      <KapiPieChart title="Gastos del mes" slices={GASTOS} variant="donut" unit={pesos} />
    </DemoCard>

    <DemoCard title="Torta">
      <p className="kapi-muted chd-note">
        La porción N toma siempre <code className="kapi-code">--kapi-series-N</code>, empezando arriba y en el
        sentido del reloj.
      </p>
      <KapiPieChart title="Composición del activo" slices={ACTIVO} />
    </DemoCard>

    <DemoCard title="Más de ocho porciones">
      <p className="kapi-muted chd-note">
        La paleta tiene ocho colores y no cicla: de la novena en adelante se suman en «Otros», con el color
        neutro. Pásalas ordenadas de mayor a menor para que se agrupen las chicas.
      </p>
      <KapiPieChart title="Ingresos por rubro" slices={RUBROS} variant="donut" defaultView="table" />
    </DemoCard>

    <DemoCard title="Muestra de color suelta">
      <p className="kapi-muted chd-note">
        <code className="kapi-code">KapiSeriesSwatch</code> dibuja el color de la serie N fuera de un gráfico,
        para una leyenda propia. Si la pantalla ya lista las partes,{" "}
        <code className="kapi-code">legend={"{false}"}</code> saca la leyenda del gráfico para no repetir los
        nombres.
      </p>
      <KapiPieChart title="Gastos del mes" slices={GASTOS} variant="donut" unit={pesos} legend={false} />
      <ul className="chd-swatches" aria-label="Leyenda propia">
        {GASTOS.map((g, i) => (
          <li key={g.id}>
            <KapiSeriesSwatch series={i + 1} label={g.label} />
          </li>
        ))}
      </ul>
    </DemoCard>
  </DemoPage>
);
