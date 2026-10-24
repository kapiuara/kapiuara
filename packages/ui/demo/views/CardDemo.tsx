import { KapiBadge, KapiButton, KapiCard, KapiCardBody, KapiCardFooter, KapiCardHeader } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const ROWS = ["Cálculo I", "Álgebra", "Programación II"];

export const CardDemo = () => (
  <DemoPage
    title="Card"
    subtitle="KapiCard por props (title/actions/footer) o por composición de sus piezas."
  >
    <SectionTitle>Solo contenido</SectionTitle>
    <KapiCard>
      <p className="demo-doc">Card simple, sin cabecera ni pie.</p>
    </KapiCard>

    <SectionTitle>Por props · título, acciones y pie</SectionTitle>
    <KapiCard
      title="Inscripciones vigentes"
      actions={<KapiBadge variant="primary">3</KapiBadge>}
      footer={
        <>
          <KapiButton size="sm">Cancelar</KapiButton>
          <KapiButton size="sm" variant="primary">
            Guardar
          </KapiButton>
        </>
      }
    >
      <div className="kapi-stacklist">
        {ROWS.map((r) => (
          <span key={r} className="kapi-strong">
            {r}
          </span>
        ))}
      </div>
    </KapiCard>

    <SectionTitle>Composición</SectionTitle>
    <KapiCard>
      <KapiCardHeader title="Aranceles" actions={<KapiButton size="sm">Ver todo</KapiButton>} />
      <KapiCardBody>
        <p className="demo-doc">Cuerpo libre dentro de KapiCardBody.</p>
      </KapiCardBody>
      <KapiCardFooter>
        <span className="kapi-muted">Actualizado hoy</span>
      </KapiCardFooter>
    </KapiCard>

    <SectionTitle>flush · contenido a sangre</SectionTitle>
    <KapiCard flush title="Materias" footer={<span className="kapi-muted">3 materias</span>}>
      {ROWS.map((r) => (
        <div
          key={r}
          className="kapi-row"
          style={{ padding: "12px 20px", borderBottom: "1px solid var(--kapi-line)" }}
        >
          <span className="kapi-strong">{r}</span>
          <KapiBadge variant="success" size="sm">
            Aprobada
          </KapiBadge>
        </div>
      ))}
    </KapiCard>

    <SectionTitle>interactive · hover-lift</SectionTitle>
    <KapiCard
      interactive
      title="Plan de estudios"
      actions={<KapiBadge variant="primary">2026</KapiBadge>}
      footer={
        <KapiButton size="sm" variant="primary">
          Abrir
        </KapiButton>
      }
    >
      <p className="demo-doc">
        Con <code>interactive</code> la card toma cursor, hover-lift y anillo de foco. Es sólo presentación:
        el destino lo pone el consumidor, con un botón o enlace adentro (como el del pie) o con{" "}
        <code>onClick</code> más <code>role</code> y <code>tabIndex</code> en la card. Si lo que necesitás es
        una card de acceso ya accesible, usá <code>KapiAccessCard</code>. Sin movimiento, el lift se apaga y
        queda sólo el cambio de sombra.
      </p>
    </KapiCard>
  </DemoPage>
);
