import type { ReactNode } from "react";
import { CapyCluster, CapyGrid, CapyStack } from "@capy/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

/** Caja de muestra para que se vea el acomodo de cada primitiva. */
const Box = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      background: "var(--capy-primary-bg)",
      color: "var(--capy-primary-fg)",
      borderRadius: "var(--capy-radius)",
      padding: "12px 16px",
      fontWeight: 600,
      textAlign: "center"
    }}
  >
    {children}
  </div>
);

export const LayoutPrimitivesDemo = () => (
  <DemoPage
    title="Primitivas de layout"
    subtitle="Stack, Cluster y Grid: componer sin CSS a mano. Layout intrínseco, nada de grilla de 12 columnas."
  >
    <DemoCard title="CapyStack · columna con gap">
      <CapyStack gap={10}>
        <Box>Primero</Box>
        <Box>Segundo</Box>
        <Box>Tercero</Box>
      </CapyStack>
      <span className="capy-muted">
        Apila en vertical. Props: <code>gap</code> (número = px, string = CSS) y <code>align</code>.
      </span>
    </DemoCard>

    <DemoCard title="CapyCluster · fila que envuelve">
      <CapyCluster gap={10} justify="between">
        <Box>Acción A</Box>
        <Box>Acción B</Box>
        <Box>Acción C</Box>
      </CapyCluster>
      <span className="capy-muted">
        Fila horizontal con <code>wrap</code> (envuelve en pantallas chicas). Props: <code>gap</code>,{" "}
        <code>justify</code>, <code>align</code>, <code>wrap</code>.
      </span>
    </DemoCard>

    <DemoCard title="CapyGrid · responsive por ancho mínimo">
      <CapyGrid min={160} gap={12}>
        <Box>1</Box>
        <Box>2</Box>
        <Box>3</Box>
        <Box>4</Box>
        <Box>5</Box>
        <Box>6</Box>
      </CapyGrid>
      <span className="capy-muted">
        Con <code>min</code> arma columnas de ese ancho mínimo y re-fluye solo (auto-fit). Con{" "}
        <code>cols</code> fijás la cantidad. <code>cols</code> gana sobre <code>min</code>.
      </span>
    </DemoCard>

    <DemoCard title="CapyGrid · columnas fijas">
      <CapyGrid cols={3} gap={12}>
        <Box>A</Box>
        <Box>B</Box>
        <Box>C</Box>
        <Box>D</Box>
        <Box>E</Box>
        <Box>F</Box>
      </CapyGrid>
    </DemoCard>
  </DemoPage>
);
