import { useEffect, useRef, useState } from "react";
import {
  KapiBadge,
  KapiButton,
  KapiCard,
  KapiCardList,
  KapiCluster,
  KapiSkeleton,
  KapiStack,
  KapiSwitch,
  KapiText
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Curso = { id: string; nombre: string; area: string; inscriptos: number };

const AREAS = ["Tecnología", "Economía", "Humanidades"];
const TOTAL = 40;
const PAGINA = 6;
const CURSOS: Curso[] = Array.from({ length: TOTAL }, (_, i) => ({
  id: `curso-${i + 1}`,
  nombre: `Curso ${i + 1}`,
  area: AREAS[i % AREAS.length] ?? "",
  inscriptos: 12 + ((i * 7) % 60)
}));

/* Lo cargado vive fuera de la vista, como la caché de una app: sin eso no habría a dónde volver. */
const cache = { cantidad: PAGINA };

const Tarjeta = ({ curso }: { curso: Curso }) => (
  <KapiCard title={curso.nombre} actions={<KapiBadge>{curso.area}</KapiBadge>}>
    <KapiText muted>{curso.inscriptos} inscriptos</KapiText>
  </KapiCard>
);

const Silueta = () => (
  <KapiCard>
    <KapiStack density="compact">
      <KapiSkeleton width="50%" />
      <KapiSkeleton width="30%" height={12} />
    </KapiStack>
  </KapiCard>
);

const DePartes = () => {
  const [cantidad, setCantidad] = useState(cache.cantidad);
  const [pidiendo, setPidiendo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [fallar, setFallar] = useState(false);
  const [sola, setSola] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  useEffect(() => {
    cache.cantidad = cantidad;
  }, [cantidad]);

  const pedir = () => {
    setPidiendo(true);
    setFallo(false);
    espera.current = setTimeout(() => {
      setPidiendo(false);
      if (fallar) setFallo(true);
      else setCantidad((n) => Math.min(TOTAL, n + PAGINA));
    }, 700);
  };

  return (
    <KapiStack>
      <KapiCluster>
        <KapiSwitch label="Cargar al bajar" checked={sola} onChange={(e) => setSola(e.target.checked)} />
        <KapiSwitch
          label="Que falle la próxima"
          checked={fallar}
          onChange={(e) => setFallar(e.target.checked)}
        />
        <KapiButton size="sm" onClick={() => setCantidad(PAGINA)}>
          Empezar de nuevo
        </KapiButton>
      </KapiCluster>
      <KapiCardList
        aria-label="Cursos"
        items={CURSOS.slice(0, cantidad)}
        getId={(curso) => curso.id}
        renderItem={(curso) => <Tarjeta curso={curso} />}
        min="sm"
        total={TOTAL}
        hasMore={cantidad < TOTAL}
        onLoadMore={pedir}
        loadingMore={pidiendo}
        autoLoad={sola}
        error={fallo ? "Sin conexión." : undefined}
        positionKey="demo-cursos"
      />
    </KapiStack>
  );
};

export const CardListDemo = () => (
  <DemoPage
    title="Lista de tarjetas"
    subtitle="KapiCardList: tarjetas que cargan de a partes, con un botón o al llegar al final."
  >
    <DemoCard title="Cargar más · anuncia cuántas llegaron y sigue en la primera nueva">
      <DePartes />
    </DemoCard>
    <DemoCard title="Carga inicial · con la silueta de la tarjeta">
      <KapiCardList
        aria-label="Cursos"
        items={[] as Curso[]}
        getId={(curso) => curso.id}
        renderItem={(curso) => <Tarjeta curso={curso} />}
        min="sm"
        loading
        skeletonCount={3}
        skeleton={<Silueta />}
      />
    </DemoCard>
    <DemoCard title="Actualizando · las tarjetas quedan, atenuadas">
      <KapiCardList
        aria-label="Cursos"
        items={CURSOS.slice(0, 3)}
        getId={(curso) => curso.id}
        renderItem={(curso) => <Tarjeta curso={curso} />}
        min="sm"
        stale
      />
    </DemoCard>
  </DemoPage>
);
