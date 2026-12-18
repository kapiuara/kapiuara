import { useLayoutEffect, useRef, useState } from "react";
import { KapiButton, KapiInput, KapiPageHeader, KapiRoot, KapiSelect, type KapiDensity } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import "./density-demo.css";

const PERIODS = [
  { value: "a", label: "Otoño" },
  { value: "b", label: "Primavera" },
  { value: "c", label: "Verano" }
];

const DENSITIES: { density: KapiDensity; title: string; note: string }[] = [
  {
    density: "compact",
    title: "compact",
    note: "Pantallas administrativas: más filas y campos por pantalla."
  },
  { density: "default", title: "default", note: "La escala de siempre. No escribe nada en el DOM." },
  {
    density: "comfortable",
    title: "comfortable",
    note: "Portales públicos y uso táctil: más aire alrededor del dedo."
  }
];

/** El alto real del botón, medido en el navegador (en jsdom no hay layout: no se muestra). */
const MeasuredHeight = ({ target }: { target: React.RefObject<HTMLElement | null> }) => {
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    setHeight(Math.round(target.current?.getBoundingClientRect().height ?? 0));
  }, [target]);
  return height > 0 ? <span className="density-demo__measure">Alto de los controles: {height}px</span> : null;
};

/** LA MISMA pantalla, sin una sola prop de tamaño: lo único que cambia es la `density` de la raíz. */
const Ficha = ({ density }: { density: KapiDensity }) => {
  const [term, setTerm] = useState<string | null>("a");
  const button = useRef<HTMLButtonElement>(null);
  return (
    <KapiRoot density={density} className="density-demo__root">
      <KapiPageHeader title="Cursos" subtitle="El relleno de la cabecera también sigue a la densidad." />
      <form className="density-demo__form" onSubmit={(e) => e.preventDefault()}>
        <KapiInput aria-label={`Nombre (${density})`} placeholder="Nombre del curso" />
        <KapiSelect aria-label={`Período (${density})`} options={PERIODS} value={term} onChange={setTerm} />
        <div className="density-demo__actions">
          <KapiButton type="button">Cancelar</KapiButton>
          <KapiButton type="submit" tone="primary" ref={button}>
            Guardar
          </KapiButton>
        </div>
        <MeasuredHeight target={button} />
      </form>
    </KapiRoot>
  );
};

export const DensityDemo = () => (
  <DemoPage
    title="Densidad"
    subtitle="La misma pantalla en las tres densidades. Se elige una vez, en la raíz, con la prop `density`."
  >
    <div className="density-demo__grid">
      {DENSITIES.map(({ density, title, note }) => (
        <section key={density} className="density-demo__col" aria-label={`Densidad ${title}`}>
          <h2 className="kapi-subtitle">
            <code className="kapi-code">density=&quot;{title}&quot;</code>
          </h2>
          <p className="kapi-muted">{note}</p>
          <Ficha density={density} />
        </section>
      ))}
    </div>
  </DemoPage>
);
