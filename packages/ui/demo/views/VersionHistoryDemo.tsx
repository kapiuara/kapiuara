import { useEffect, useRef, useState } from "react";
import { KapiVersionHistory, type KapiVersion } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const NOW = new Date(2026, 11, 23, 12);
const VERSIONS: KapiVersion[] = [
  {
    id: "5",
    label: "Versión 5",
    author: "Ana Ríos",
    date: new Date(2026, 11, 23, 10),
    note: "Suma el lugar de retiro."
  },
  { id: "4", label: "Versión 4", author: "Luis Vega", date: new Date(2026, 11, 21, 9) },
  {
    id: "3",
    label: "Versión 3",
    author: "Ana Ríos",
    date: new Date(2026, 11, 12, 17),
    note: "Texto más corto, a pedido del equipo de atención."
  },
  { id: "2", label: "Versión 2", author: "Luis Vega", date: new Date(2026, 10, 30, 11) },
  {
    id: "1",
    label: "Versión 1",
    author: "Ana Ríos",
    date: new Date(2026, 10, 2, 8),
    note: "Primera versión."
  }
];
const TEXTS: Record<string, string> = {
  "5": "Hola {{nombre}}:\n\nYa puedes retirar tu pedido en {{retiro}}.\n\nGracias por tu compra.",
  "4": "Hola {{nombre}}:\n\nYa puedes retirar tu pedido.\n\nGracias por tu compra.",
  "3": "Hola {{nombre}}:\n\nTu pedido está listo.\n\nGracias por tu compra.",
  "2": "Estimada persona:\n\nLe informamos que su pedido está listo para ser retirado.\n\nSaludos.",
  "1": "Su pedido está listo."
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const loadText = async (version: KapiVersion) => {
  await wait(250);
  return TEXTS[version.id] ?? "";
};

/** La app guarda la elegida como actual; la versión 1 falla, para ver el error en el diálogo. */
const Simulated = () => {
  const [currentId, setCurrentId] = useState("5");
  const [count, setCount] = useState(3);
  const [loadingMore, setLoadingMore] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <KapiVersionHistory
      versions={VERSIONS.slice(0, count)}
      currentId={currentId}
      now={NOW}
      loadText={loadText}
      onRestore={async (version) => {
        await wait(700);
        if (version.id === "1")
          throw new Error("Otra persona está editando la plantilla. Prueba en un rato.");
        setCurrentId(version.id);
      }}
      hasMore={count < VERSIONS.length}
      loadingMore={loadingMore}
      onLoadMore={() => {
        setLoadingMore(true);
        timer.current = window.setTimeout(() => {
          setLoadingMore(false);
          setCount(VERSIONS.length);
        }, 700);
      }}
    />
  );
};

export const VersionHistoryDemo = () => (
  <DemoPage
    title="Historial de versiones"
    subtitle="Quién, cuándo y qué cambió. Se puede ver una versión, comparar dos y restaurar con confirmación."
  >
    <DemoCard title="Plantilla del aviso">
      <Simulated />
    </DemoCard>
    <DemoCard title="Cargando">
      <KapiVersionHistory versions={[]} loading />
    </DemoCard>
    <DemoCard title="Vacío">
      <KapiVersionHistory versions={[]} />
    </DemoCard>
    <DemoCard title="Error">
      <KapiVersionHistory versions={[]} error="Revisa la conexión." onRetry={() => {}} />
    </DemoCard>
  </DemoPage>
);
