import { KapiCard, KapiCol, KapiGrid, KapiText } from "@kapiuara/ui";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

/** Celda de relleno: el borde y el fondo salen de tokens, el alto lo da el contenido. */
const Cell = ({ children }: { children: string }) => (
  <KapiCard style={{ padding: "10px 12px", textAlign: "center" }}>
    <KapiText as="span" size="sm">
      {children}
    </KapiText>
  </KapiCard>
);

/**
 * The 12-column mode of `KapiGrid` (`columns` + `KapiCol`). It is the same component as the primitives
 * page, so it lives on that page instead of having a page of its own.
 */
export const ColumnGridSections = () => (
  <>
    <SectionTitle>KapiGrid columns + KapiCol · grilla de 12 columnas</SectionTitle>
    <KapiText muted>
      Span, offset y order por breakpoint, medidos sobre el ancho de la grilla (o de la ventana, con{" "}
      <code className="kapi-code">viewport</code>).
    </KapiText>
    <SectionTitle>Span por breakpoint</SectionTitle>
    <KapiText muted>
      El caso de Bootstrap <code className="kapi-code">{'<Col xs="6" md="4" lg="3" xl="2">'}</code>. Reduce el
      ancho de la ventana: 2, 3, 4 y 6 columnas por fila.
    </KapiText>
    <KapiGrid columns={12} gap={12}>
      {Array.from({ length: 6 }, (_, i) => (
        <KapiCol key={i} span={{ xs: 6, md: 4, lg: 3, xl: 2 }}>
          <Cell>{`Col ${i + 1}`}</Cell>
        </KapiCol>
      ))}
    </KapiGrid>

    <SectionTitle>Offset y order</SectionTitle>
    <KapiText muted>
      La segunda columna se corre 2 pistas desde <code className="kapi-code">md</code>; la tercera sube
      primero en pantallas angostas.
    </KapiText>
    <KapiGrid columns={12} gap={12}>
      <KapiCol span={{ xs: 12, md: 4 }}>
        <Cell>span 4</Cell>
      </KapiCol>
      <KapiCol span={{ xs: 12, md: 4 }} offset={{ md: 2 }}>
        <Cell>span 4 · offset 2</Cell>
      </KapiCol>
      <KapiCol span={{ xs: 12, md: 2 }} order={{ xs: "first", md: 0 }}>
        <Cell>order first (xs)</Cell>
      </KapiCol>
    </KapiGrid>

    <SectionTitle>Breakpoints propios</SectionTitle>
    <KapiText muted>
      <code className="kapi-code">{"breakpoints={{ md: 480 }}"}</code>: pasa a dos columnas desde 480px de
      ancho de la grilla, en vez de 768px.
    </KapiText>
    <KapiGrid columns={12} gap={12} breakpoints={{ md: 480 }}>
      <KapiCol span={{ xs: 12, md: 6 }}>
        <Cell>md = 480px</Cell>
      </KapiCol>
      <KapiCol span={{ xs: 12, md: 6 }}>
        <Cell>md = 480px</Cell>
      </KapiCol>
    </KapiGrid>

    <SectionTitle>Anidada</SectionTitle>
    <KapiGrid columns={12} gap={12}>
      <KapiCol span={{ xs: 12, md: 8 }}>
        <KapiGrid columns={12} gap={8}>
          <KapiCol span={{ xs: 12, md: 6 }}>
            <Cell>anidada 6</Cell>
          </KapiCol>
          <KapiCol span={{ xs: 12, md: 6 }}>
            <Cell>anidada 6</Cell>
          </KapiCol>
        </KapiGrid>
      </KapiCol>
      <KapiCol span={{ xs: 12, md: 4 }}>
        <Cell>lateral 4</Cell>
      </KapiCol>
    </KapiGrid>
    <SectionTitle>Contenedor o ventana</SectionTitle>
    <KapiText muted>
      Las dos grillas tienen <code className="kapi-code">{"span={{ xs: 12, md: 6 }}"}</code> y están en una
      caja de 400px. La primera (por defecto) mide su propio ancho: 400px es menos que{" "}
      <code className="kapi-code">md</code>, así que apila. La segunda lleva{" "}
      <code className="kapi-code">viewport</code>: mide la ventana, como el{" "}
      <code className="kapi-code">{'<Col md="6">'}</code> de Bootstrap, y en una ventana ancha queda en dos
      columnas aunque la caja sea angosta. Es lo que emite el codemod al migrar; el código nuevo no lo
      necesita.
    </KapiText>
    <div style={{ maxWidth: 400, display: "grid", gap: 16 }}>
      <KapiGrid columns={12} gap={8}>
        <KapiCol span={{ xs: 12, md: 6 }}>
          <Cell>contenedor 1</Cell>
        </KapiCol>
        <KapiCol span={{ xs: 12, md: 6 }}>
          <Cell>contenedor 2</Cell>
        </KapiCol>
      </KapiGrid>
      <KapiGrid columns={12} gap={8} viewport>
        <KapiCol span={{ xs: 12, md: 6 }}>
          <Cell>ventana 1</Cell>
        </KapiCol>
        <KapiCol span={{ xs: 12, md: 6 }}>
          <Cell>ventana 2</Cell>
        </KapiCol>
      </KapiGrid>
    </div>
  </>
);
