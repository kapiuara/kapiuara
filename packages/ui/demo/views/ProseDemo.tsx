import { KapiCallout, KapiCodeBlock } from "@kapiuara/ui";
import "../../src/styles/prose.css";
import { DemoPage } from "./DemoPage";

const COMANDO = `pnpm --filter @kapiuara/ui build
pnpm --filter @kapiuara/ui check:package`;

/** Un artículo de wiki con la capa de prosa: notas de los cuatro tonos y código con la barra compacta. */
export const ProseDemo = () => (
  <DemoPage
    title="Prosa y notas"
    subtitle="Un documento con prose.css: notas de los cuatro tonos y un bloque de código con la barra compacta."
  >
    <article className="kapi-prose kapi-prose--ruled">
      <h2>Publicar una versión</h2>
      <p>
        El release lo corta un tag. Antes de taggear, el paquete tiene que pasar el gate entero en la máquina
        que publica.
      </p>
      <ul>
        <li>
          <input type="checkbox" checked disabled aria-label="Hecho" /> Gate verde en la máquina que publica.
        </li>
        <li>
          <input type="checkbox" disabled aria-label="Pendiente" /> Tag con la versión del paquete.
        </li>
      </ul>
      <table>
        <thead>
          <tr>
            <th>Paso</th>
            <th align="center">Quién</th>
            <th align="right">Minutos</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Gate</td>
            <td align="center">CI</td>
            <td align="right">12</td>
          </tr>
          <tr>
            <td>Publicar</td>
            <td align="center">Release</td>
            <td align="right">3</td>
          </tr>
        </tbody>
      </table>
      <KapiCallout title="Qué entra en cada versión">
        <p>
          Lo dice el <code>CHANGELOG.md</code> del paquete, bajo su número.
        </p>
      </KapiCallout>
      <KapiCallout tone="success" title="Consejo">
        Corre un solo gate a la vez: dos suites en paralelo fallan por tiempo, no por aserción.
      </KapiCallout>
      <KapiCallout tone="warning" title="Antes de taggear">
        <ul>
          <li>La versión del tag coincide con la del paquete.</li>
          <li>Esa versión no está publicada todavía.</li>
        </ul>
      </KapiCallout>
      <KapiCallout tone="danger" title="No muevas un tag publicado">
        Un tag es de un solo uso: si hace falta corregir, se corta la versión siguiente.
      </KapiCallout>
      <KapiCodeBlock code={COMANDO} lang="sh" title="gate.sh" size="sm" />
    </article>
  </DemoPage>
);

const FILAS = [
  ["Inscripción", "Alumno", "Bedelía", "3 días hábiles", "Portal", "Sí", "No", "Res. 12/24", "TRM-INS-0001"],
  [
    "Equivalencias",
    "Alumno",
    "Secretaría Académica",
    "30 días",
    "Mesa de Entradas",
    "No",
    "Sí",
    "Res. 4/23",
    "TRM-EQV-0002"
  ],
  [
    "Certificado de alumno regular",
    "Alumno",
    "Bedelía",
    "1 día hábil",
    "Portal",
    "Sí",
    "No",
    "—",
    "TRM-CER-0003"
  ],
  [
    "Cambio de plan",
    "Alumno",
    "Consejo Directivo",
    "45 días",
    "Mesa de Entradas",
    "No",
    "Sí",
    "Res. 9/22",
    "TRM-PLN-0004"
  ]
];
const COLUMNAS = ["Trámite", "Inicia", "Resuelve", "Plazo", "Canal", "En línea", "Firma", "Norma", "Código"];
/** La ancha suma dos columnas de identificadores largos, que no se parten: su mínimo pasa la columna. */
const ANCHAS = ["Expediente modelo", "Plantilla de resolución"];
const anchas = (fila: string[]) => [`EXP-2026-${fila[8]}-0000001`, `resolucion-${fila[8]}-plantilla.docx`];

/* La ancha scrollea, y un marco que scrollea tiene que poder tomar foco: `tabIndex` + nombre. */
const Tabla = ({ ancha = false, enfocable = false }: { ancha?: boolean; enfocable?: boolean }) => (
  <table {...(enfocable ? { tabIndex: 0, "aria-label": "Trámites y sus plantillas" } : {})}>
    <thead>
      <tr>
        {(ancha ? [...COLUMNAS, ...ANCHAS] : COLUMNAS).map((c) => (
          <th key={c}>{c}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {FILAS.map((fila) => (
        <tr key={fila[0]}>
          {(ancha ? [...fila, ...anchas(fila)] : fila).map((celda, i) => (
            <td key={i}>{celda}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

/** Tablas de un documento: la ancha scrollea dentro de la columna; rayada y densa son opt-in. */
export const ProseTablesDemo = () => (
  <DemoPage
    title="Tablas en prosa"
    subtitle="Por defecto la tabla ocupa el ancho entero. Una ancha scrollea con el envoltorio o con el opt-in del contenedor."
  >
    <article className="kapi-prose">
      <h2>Ancha, con envoltorio</h2>
      {/* El marco que scrollea es el div: toma el foco y lleva el nombre. */}
      <div className="kapi-prose-table" tabIndex={0} role="region" aria-label="Trámites y sus plantillas">
        <Tabla ancha />
      </div>
    </article>
    <article className="kapi-prose kapi-prose--scroll-tables">
      <h2>Ancha, Markdown sin envolver</h2>
      <Tabla ancha enfocable />
    </article>
    <article className="kapi-prose kapi-prose--striped">
      <h2>Por defecto, rayada</h2>
      <Tabla />
    </article>
    <article className="kapi-prose kapi-prose--striped kapi-prose--dense">
      <h2>Rayada y densa</h2>
      <Tabla />
    </article>
  </DemoPage>
);
