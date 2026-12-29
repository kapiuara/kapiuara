import type { ReactNode } from "react";
import {
  KapiAvatar,
  KapiBadge,
  KapiBox,
  KapiCard,
  KapiCluster,
  KapiField,
  KapiGrid,
  KapiInput,
  KapiSelect,
  KapiSplit,
  KapiSplitFallback,
  KapiStack,
  KapiVisible
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";
import { ColumnGridSections } from "./ColumnGridDemo";

/** Caja de muestra para que se vea el acomodo de cada primitiva. */
const Box = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      background: "var(--kapi-primary-bg)",
      color: "var(--kapi-primary-ink)",
      borderRadius: "var(--kapi-radius)",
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
    <DemoCard title="KapiBox · maxWidth, grow y shrink">
      <KapiStack gap="sm">
        <KapiBox maxWidth="32.5rem">
          <KapiBadge tone="info">Medida de 32.5rem: ocupa el ancho hasta ahí</KapiBadge>
        </KapiBox>
        <KapiCluster gap="sm" wrap={false}>
          <KapiBox grow>
            <KapiBadge>grow: toma el ancho libre</KapiBadge>
          </KapiBox>
          <KapiBox shrink={false}>
            <KapiBadge tone="success">shrink=false</KapiBadge>
          </KapiBox>
        </KapiCluster>
      </KapiStack>
    </DemoCard>
    <DemoCard title="KapiCluster minHeight · una fila con piso, centrada">
      <KapiCluster minHeight={64} gap="sm" className="kapi-card">
        <KapiBadge>Estado</KapiBadge>
        La fila mide al menos 64px y su contenido queda centrado.
      </KapiCluster>
    </DemoCard>
    <DemoCard title="KapiBox padTop · padBottom · minHeight">
      <KapiBox pad="md" padTop="xl" padBottom="xs" minHeight={120} className="kapi-card">
        Arriba más aire que abajo, y 120px de alto reservado aunque el contenido sea corto.
      </KapiBox>
    </DemoCard>
    <DemoCard title="KapiVisible print · en papel (prueba imprimir la página)">
      <KapiCluster gap="sm">
        <KapiVisible print="hide">
          <KapiBadge tone="info">Sólo en pantalla</KapiBadge>
        </KapiVisible>
        <KapiVisible print="only">
          <KapiBadge tone="success">Sólo en papel</KapiBadge>
        </KapiVisible>
      </KapiCluster>
    </DemoCard>
    <DemoCard title="KapiVisible · según el ancho de la ventana">
      <KapiCluster gap="sm">
        <KapiVisible below="md">
          <KapiBadge tone="info">Celular (menos de 768px)</KapiBadge>
        </KapiVisible>
        <KapiVisible from="md" below="lg">
          <KapiBadge tone="warning">Tableta (768 a 991px)</KapiBadge>
        </KapiVisible>
        <KapiVisible from="lg">
          <KapiBadge tone="success">Escritorio (desde 992px)</KapiBadge>
        </KapiVisible>
      </KapiCluster>
    </DemoCard>

    <DemoCard title="KapiStack · columna con gap">
      <KapiStack gap={10}>
        <Box>Primero</Box>
        <Box>Segundo</Box>
        <Box>Tercero</Box>
      </KapiStack>
      <span className="kapi-muted">
        Apila en vertical. Props: <code>gap</code> (número = px, string = CSS) y <code>align</code>.
      </span>
    </DemoCard>

    <DemoCard title="KapiCluster · fila que envuelve">
      <KapiCluster gap={10} justify="between">
        <Box>Acción A</Box>
        <Box>Acción B</Box>
        <Box>Acción C</Box>
      </KapiCluster>
      <span className="kapi-muted">
        Fila horizontal con <code>wrap</code> (envuelve en pantallas chicas). Props: <code>gap</code>,{" "}
        <code>justify</code>, <code>align</code>, <code>wrap</code>.
      </span>
    </DemoCard>

    <DemoCard title="KapiGrid · responsive por ancho mínimo">
      <KapiGrid min={160} gap={12}>
        <Box>1</Box>
        <Box>2</Box>
        <Box>3</Box>
        <Box>4</Box>
        <Box>5</Box>
        <Box>6</Box>
      </KapiGrid>
      <span className="kapi-muted">
        Con <code>min</code> arma columnas de ese ancho mínimo y re-fluye solo (auto-fit). Con{" "}
        <code>cols</code> fijas la cantidad. <code>cols</code> gana sobre <code>min</code>.
      </span>
    </DemoCard>

    <DemoCard title="KapiGrid · columnas fijas">
      <KapiGrid cols={3} gap={12}>
        <Box>A</Box>
        <Box>B</Box>
        <Box>C</Box>
        <Box>D</Box>
        <Box>E</Box>
        <Box>F</Box>
      </KapiGrid>
    </DemoCard>
    <DemoCard title="KapiGrid cols={2} · un formulario en una caja angosta pasa a una columna">
      <KapiCluster align="start">
        {[520, 760].map((w) => (
          <div key={w} style={{ width: w, maxWidth: "100%" }}>
            <p className="kapi-muted" style={{ margin: "0 0 8px" }}>
              Caja de {w}px
            </p>
            <KapiGrid cols={2}>
              <KapiField label="Apellido">
                <KapiInput defaultValue="Rodríguez Fernández" />
              </KapiField>
              <KapiField label="Nombre">
                <KapiInput defaultValue="María Inés" />
              </KapiField>
              <KapiField label="Unidad académica">
                <KapiSelect
                  defaultValue="cs"
                  options={[{ value: "cs", label: "Facultad de Ciencias Sociales y Humanidades" }]}
                />
              </KapiField>
              <KapiField label="Carrera">
                <KapiSelect
                  defaultValue="lic"
                  options={[{ value: "lic", label: "Licenciatura en Comunicación Social" }]}
                />
              </KapiField>
            </KapiGrid>
          </div>
        ))}
      </KapiCluster>
      <span className="kapi-muted">
        Con 2 a 4 columnas, bajo 576px de ancho de la grilla cada campo ocupa la fila entera (
        <code>stackOnNarrow</code>, encendido por defecto): mide la grilla, no la ventana.
      </span>
    </DemoCard>
    <DemoCard title="KapiSplit · columna lateral + contenido">
      <KapiSplit side={<Box>Secciones</Box>} sideWidth="minmax(160px, 200px)">
        <KapiStack gap="sm">
          <Box>Contenido</Box>
          <Box>Más contenido</Box>
        </KapiStack>
      </KapiSplit>
      <KapiSplit
        side={<Box>Detalle</Box>}
        sidePosition="end"
        sideWidth="minmax(10rem, 1fr)"
        mainWidth="minmax(0, 2fr)"
        collapseBelow="sm"
      >
        <Box>Lista</Box>
      </KapiSplit>
      <span className="kapi-muted">
        El lado tiene ancho acotado (<code>sideWidth</code>) y el contenido fluye; se apila cuando el
        contenedor baja de <code>collapseBelow</code>. Con <code>sidePosition=&quot;end&quot;</code> el lado
        va a la derecha y, apilado, debajo.
      </span>
    </DemoCard>
    <ColumnGridSections />
    <DemoCard title="2.0 · anchos con nombre: maxWidth form · reading · narrow, sideWidth narrow">
      <KapiBox maxWidth="narrow" className="kapi-card">
        narrow · 420px: un formulario corto o un aviso
      </KapiBox>
      <KapiBox maxWidth="form" className="kapi-card">
        form · 620px: un formulario de una columna
      </KapiBox>
      <KapiSplit side={<Box>Filtros</Box>} sideWidth="narrow" mainWidth="reading">
        <Box>reading · el texto largo al lado de unos filtros, en la medida de lectura</Box>
      </KapiSplit>
    </DemoCard>
    <DemoCard title="2.0 · altos con nombre: minHeight row">
      <KapiCluster minHeight="row" className="kapi-card">
        <KapiBadge>row</KapiBadge>
        La fila no baja de 64px y su contenido queda centrado.
      </KapiCluster>
    </DemoCard>
    <DemoCard title="2.0 · density: el mismo componente en otro contexto, sin números">
      <KapiStack density="compact">
        <span className="kapi-muted">compact · 6px</span>
        <Box>Rótulo</Box>
        <Box>Valor</Box>
      </KapiStack>
      <KapiStack>
        <span className="kapi-muted">sin density · el gap de su contexto</span>
        <Box>A</Box>
        <Box>B</Box>
      </KapiStack>
      <KapiStack density="relaxed">
        <span className="kapi-muted">relaxed · 20px</span>
        <Box>Sección</Box>
        <Box>Sección</Box>
      </KapiStack>
    </DemoCard>
    <DemoCard title="2.0 · KapiSplit collapse hide (achica la ventana)">
      <KapiSplit
        side={<Box>Filtros</Box>}
        sideWidth="narrow"
        collapse="hide"
        sideFallback={<Box>Botón «Filtros»</Box>}
      >
        <Box>Resultados</Box>
      </KapiSplit>
    </DemoCard>
    <DemoCard title="2.0 · KapiGrid min con nombre (md · 280px)">
      <KapiGrid min="md">
        <Box>A</Box>
        <Box>B</Box>
        <Box>C</Box>
      </KapiGrid>
    </DemoCard>
    <DemoCard title="2.1 · KapiSplitFallback: el reemplazo del lado donde va (achica la ventana)">
      <KapiSplit side={<Box>Filtros</Box>} sideWidth="narrow" collapse="hide">
        <KapiCluster justify="between">
          <span>128 resultados</span>
          <KapiSplitFallback>
            <Box>Botón «Filtros»</Box>
          </KapiSplitFallback>
        </KapiCluster>
        <Box>Resultados</Box>
      </KapiSplit>
    </DemoCard>
    <DemoCard title="2.1 · padY 3xl: el relleno de una portada (88px, 48px en un teléfono)">
      <KapiBox padY="3xl" padX="lg" className="kapi-card">
        Portada: el título del sitio y su buscador, con aire de sección.
      </KapiBox>
    </DemoCard>
    <DemoCard title="2.2 · KapiCard en un teléfono: 12/16px de relleno (achica la ventana)">
      <KapiCard title="Ficha">
        <span>Lucía Fernández Etchebarne · Ingeniería en Informática</span>
      </KapiCard>
    </DemoCard>
    <DemoCard title="2.2 · KapiAvatar xl: 64px, 48px en un teléfono">
      <KapiAvatar size="xl" name="Lucía Fernández" />
    </DemoCard>
    <DemoCard title="2.2 · density none: dos renglones de un mismo dato">
      <KapiStack density="none">
        <strong>Fernández, Lucía</strong>
        <span className="kapi-muted">Doc. 4.512.338-1</span>
      </KapiStack>
    </DemoCard>
    <DemoCard title="2.3 · rowGap / columnGap: los datos de un acta (filas 6px, columnas 16px)">
      <KapiGrid cols={3} rowGap={6} columnGap={16}>
        <span>Acta Nº 1042</span>
        <span>Libro 7, folio 31</span>
        <span>Fecha: 12/03/2026</span>
        <span>Estudiante: Fernández, Lucía</span>
        <span>Documento: 4.512.338-1</span>
        <span>Carrera: Ingeniería en Informática</span>
      </KapiGrid>
    </DemoCard>
  </DemoPage>
);
