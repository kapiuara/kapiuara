import { KapiText, KapiAppFrame, KapiButton, KapiCluster, KapiContextSlot, KapiTree } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const SECCIONES = [
  {
    id: "docs",
    label: "Documentación",
    children: [
      { id: "docs/empezar", label: "Empezar" },
      { id: "docs/instalar", label: "Instalar" }
    ]
  },
  { id: "guias", label: "Guías", children: [{ id: "guias/migrar", label: "Migrar" }] },
  { id: "api", label: "Referencia" }
];

/**
 * El marco va en una caja de alto fijo para que se vea entero en el catálogo. En una app real
 * `KapiAppFrame` ocupa `100dvh` y el `<main>` es el único que scrollea.
 */
const Caja = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      height: 340,
      border: "1px solid var(--kapi-line)",
      borderRadius: "var(--kapi-radius)",
      overflow: "hidden"
    }}
  >
    {children}
  </div>
);

/**
 * Para `layout="fixed"`: `contain` hace de la caja el bloque contenedor de los elementos fijos, así
 * la cabecera y el panel quedan adentro de la tarjeta en vez de pegarse a la ventana.
 */
const CajaFija = ({ children }: { children: React.ReactNode }) => (
  <div
    data-demo-frame-fijo=""
    style={{
      height: 340,
      border: "1px solid var(--kapi-line)",
      borderRadius: "var(--kapi-radius)",
      overflow: "hidden",
      contain: "layout paint"
    }}
  >
    {children}
  </div>
);

const Cabecera = () => (
  <KapiCluster justify="between" style={{ height: "100%", paddingInline: "var(--kapi-space-6)" }}>
    <strong>Mi aplicación</strong>
    <KapiButton size="sm" variant="ghost">
      Cuenta
    </KapiButton>
  </KapiCluster>
);

export const AppFrameDemo = () => (
  <DemoPage
    title="Marco de aplicación"
    subtitle="Cabecera arriba, panel al costado y el contenido en el medio. El marco resuelve dónde va cada cosa; el panel lo ponés vos, así que sirve con un KapiContextSlot, un KapiRail o tu propia navegación."
  >
    <DemoCard title="Impresión: el marco fluye en papel">
      <KapiCluster gap="md">
        <p className="kapi-muted">
          Al imprimir, KapiAppFrame y KapiShell dejan de medir una pantalla: el contenido fluye a todo el
          ancho, y la cabecera, los paneles y lo marcado con <code className="kapi-code">kapi-noprint</code>{" "}
          no salen.
        </p>
        <KapiButton variant="outline" size="sm" className="kapi-noprint" onClick={() => window.print()}>
          Vista de impresión
        </KapiButton>
      </KapiCluster>
    </DemoCard>

    <DemoCard title="Pie abajo de todo (footer)">
      <Caja>
        <KapiAppFrame
          header={<Cabecera />}
          headerHeight={52}
          contentAs="section"
          contentLabel="Contenido con pie"
          footer={<KapiText muted>Institución · Contacto</KapiText>}
        >
          <p>Una página corta: el pie queda abajo igual.</p>
        </KapiAppFrame>
      </Caja>
    </DemoCard>

    <DemoCard title="Con cabecera y panel">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        El panel es un KapiContextSlot: trae ancho configurable, colapso a riel y redimensionado. El marco no
        sabe qué es: sólo lo pone al lado del contenido.
      </p>
      <Caja>
        <KapiAppFrame
          header={<Cabecera />}
          headerHeight={52}
          contentAs="section"
          contentLabel="Contenido"
          panel={
            <KapiContextSlot title="Secciones" defaultWidth={220} collapsedMode="mini">
              <KapiTree nodes={SECCIONES} defaultExpandedIds={["docs"]} />
            </KapiContextSlot>
          }
        >
          <h2 style={{ marginTop: 0 }}>Una página</h2>
          <p>
            El contenido es lo único que scrollea: la cabecera y el panel quedan a la vista sin que nada esté
            en posición fija.
          </p>
        </KapiAppFrame>
      </Caja>
    </DemoCard>

    <DemoCard title="Sin cabecera">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        Sin `header` no se dibuja el elemento: un {`<header>`} vacío sigue ocupando su caja y dejaría una
        franja en blanco arriba.
      </p>
      <Caja>
        <KapiAppFrame
          contentAs="section"
          contentLabel="Contenido sin cabecera"
          panel={
            <KapiContextSlot title="Secciones sin cabecera" defaultWidth={200}>
              <KapiTree nodes={SECCIONES} />
            </KapiContextSlot>
          }
        >
          <p style={{ marginTop: 0 }}>El panel arranca pegado al borde de arriba.</p>
        </KapiAppFrame>
      </Caja>
    </DemoCard>

    <DemoCard title="Dos paneles">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        `panel` a la izquierda y `panelRight` a la derecha. El contenido queda en el medio y sigue siendo el
        único con scroll.
      </p>
      <Caja>
        <KapiAppFrame
          header={<Cabecera />}
          headerHeight={52}
          contentPadding="var(--kapi-space-6)"
          contentAs="section"
          contentLabel="Contenido entre paneles"
          panel={
            <KapiContextSlot title="Secciones entre paneles" defaultWidth={180}>
              <KapiTree nodes={SECCIONES} />
            </KapiContextSlot>
          }
          panelRight={
            <KapiContextSlot title="En esta página" side="right" defaultWidth={180}>
              <p style={{ margin: 0, fontSize: "var(--kapi-fs-sm)" }}>Un índice, filtros, lo que sea.</p>
            </KapiContextSlot>
          }
        >
          <p style={{ marginTop: 0 }}>Contenido entre los dos paneles.</p>
        </KapiAppFrame>
      </Caja>
    </DemoCard>

    <DemoCard title="Fijo, con el ancho del panel">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        Con `layout="fixed"` la cabecera y el panel no empujan a nadie, así que el marco corre el contenido
        con `panelWidth`. En un celular el panel no está acoplado (pasa a drawer) y el contenido arranca en su
        relleno: no reserva un hueco vacío.
      </p>
      <CajaFija>
        <KapiAppFrame
          layout="fixed"
          panelWidth={240}
          header={<Cabecera />}
          headerHeight={52}
          contentAs="section"
          contentLabel="Contenido del marco fijo"
          panel={
            <KapiContextSlot title="Secciones del marco fijo">
              <KapiTree nodes={SECCIONES} />
            </KapiContextSlot>
          }
        >
          <p style={{ marginTop: 0 }}>
            El contenido arranca al lado del panel, o en el borde si no hay lugar.
          </p>
        </KapiAppFrame>
      </CajaFija>
    </DemoCard>
  </DemoPage>
);
