import { CapyBadge, CapyButton, CapyCard, CapyCardBody, CapyCardFooter, CapyCardHeader } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

const ROWS = ["Cálculo I", "Álgebra", "Programación II"];

export const CardDemo = () => (
  <DemoPage
    title="Card"
    subtitle="CapyCard por props (title/actions/footer) o por composición de sus piezas."
  >
    <SectionTitle>Solo contenido</SectionTitle>
    <CapyCard>
      <p className="demo-doc">Card simple, sin cabecera ni pie.</p>
    </CapyCard>

    <SectionTitle>Por props · título, acciones y pie</SectionTitle>
    <CapyCard
      title="Inscripciones vigentes"
      actions={<CapyBadge variant="primary">3</CapyBadge>}
      footer={
        <>
          <CapyButton size="sm">Cancelar</CapyButton>
          <CapyButton size="sm" variant="primary">
            Guardar
          </CapyButton>
        </>
      }
    >
      <div className="capy-stacklist">
        {ROWS.map((r) => (
          <span key={r} className="capy-strong">
            {r}
          </span>
        ))}
      </div>
    </CapyCard>

    <SectionTitle>Composición</SectionTitle>
    <CapyCard>
      <CapyCardHeader title="Aranceles" actions={<CapyButton size="sm">Ver todo</CapyButton>} />
      <CapyCardBody>
        <p className="demo-doc">Cuerpo libre dentro de CapyCardBody.</p>
      </CapyCardBody>
      <CapyCardFooter>
        <span className="capy-muted">Actualizado hoy</span>
      </CapyCardFooter>
    </CapyCard>

    <SectionTitle>flush · contenido a sangre</SectionTitle>
    <CapyCard flush title="Materias" footer={<span className="capy-muted">3 materias</span>}>
      {ROWS.map((r) => (
        <div
          key={r}
          className="capy-row"
          style={{ padding: "12px 20px", borderBottom: "1px solid var(--capy-line)" }}
        >
          <span className="capy-strong">{r}</span>
          <CapyBadge variant="success" size="sm">
            Aprobada
          </CapyBadge>
        </div>
      ))}
    </CapyCard>
  </DemoPage>
);
