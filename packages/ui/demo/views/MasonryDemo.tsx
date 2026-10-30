import { KapiBadge, KapiCard, KapiMasonry } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const FRASE = "El carpincho pasta junto al agua y descansa en grupo.";

/* Cantidad de frases por tarjeta: fija y arbitraria, así las alturas son distintas y deterministas
   (la regresión visual no tolera azar ni fechas). */
const LARGOS = [1, 4, 2, 6, 1, 3, 5, 2, 1, 4, 3, 2];

const tarjetas = (cantidad: number) =>
  LARGOS.slice(0, cantidad).map((frases, i) => ({
    id: i + 1,
    texto: Array.from({ length: frases }, () => FRASE).join(" ")
  }));

const Tarjeta = ({ id, texto }: { id: number; texto: string }) => (
  <KapiCard title={`Tarjeta ${id}`} actions={<KapiBadge variant="primary">{id}</KapiBadge>}>
    <p className="demo-doc">{texto}</p>
  </KapiCard>
);

export const MasonryDemo = () => (
  <DemoPage
    title="Masonry"
    subtitle="KapiMasonry: tarjetas de alto distinto en columnas sin huecos, con el orden del DOM igual al visual."
  >
    <DemoCard title="Columnas por ancho mínimo">
      <KapiMasonry>
        {tarjetas(12).map((t) => (
          <Tarjeta key={t.id} {...t} />
        ))}
      </KapiMasonry>
      <span className="kapi-muted">
        Se lee por filas (1, 2, 3 / 4, 5, 6): es una sola grilla y el DOM no se reordena, así que el tabulador
        y el lector de pantalla siguen el mismo orden.
      </span>
    </DemoCard>

    <DemoCard title="Tres columnas, gap 20 y grano de 4px">
      <KapiMasonry cols={3} gap={20} rowUnit={4}>
        {tarjetas(7).map((t) => (
          <Tarjeta key={t.id} {...t} />
        ))}
      </KapiMasonry>
      <span className="kapi-muted">
        Props: <code>cols</code>, <code>gap</code> y <code>rowUnit</code> (el grano del empaque).
      </span>
    </DemoCard>
  </DemoPage>
);
