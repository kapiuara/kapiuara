import {
  KapiuaraBadge,
  KapiuaraButton,
  KapiuaraCard,
  KapiuaraCardBody,
  KapiuaraCardFooter,
  KapiuaraCardHeader
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="kapiuara-subtitle">{children}</h2>
);

const ROWS = ["Cálculo I", "Álgebra", "Programación II"];

export const CardDemo = () => (
  <DemoPage
    title="Card"
    subtitle="KapiuaraCard por props (title/actions/footer) o por composición de sus piezas."
  >
    <SectionTitle>Solo contenido</SectionTitle>
    <KapiuaraCard>
      <p className="demo-doc">Card simple, sin cabecera ni pie.</p>
    </KapiuaraCard>

    <SectionTitle>Por props · título, acciones y pie</SectionTitle>
    <KapiuaraCard
      title="Inscripciones vigentes"
      actions={<KapiuaraBadge variant="primary">3</KapiuaraBadge>}
      footer={
        <>
          <KapiuaraButton size="sm">Cancelar</KapiuaraButton>
          <KapiuaraButton size="sm" variant="primary">
            Guardar
          </KapiuaraButton>
        </>
      }
    >
      <div className="kapiuara-stacklist">
        {ROWS.map((r) => (
          <span key={r} className="kapiuara-strong">
            {r}
          </span>
        ))}
      </div>
    </KapiuaraCard>

    <SectionTitle>Composición</SectionTitle>
    <KapiuaraCard>
      <KapiuaraCardHeader title="Aranceles" actions={<KapiuaraButton size="sm">Ver todo</KapiuaraButton>} />
      <KapiuaraCardBody>
        <p className="demo-doc">Cuerpo libre dentro de KapiuaraCardBody.</p>
      </KapiuaraCardBody>
      <KapiuaraCardFooter>
        <span className="kapiuara-muted">Actualizado hoy</span>
      </KapiuaraCardFooter>
    </KapiuaraCard>

    <SectionTitle>flush · contenido a sangre</SectionTitle>
    <KapiuaraCard flush title="Materias" footer={<span className="kapiuara-muted">3 materias</span>}>
      {ROWS.map((r) => (
        <div
          key={r}
          className="kapiuara-row"
          style={{ padding: "12px 20px", borderBottom: "1px solid var(--kapiuara-line)" }}
        >
          <span className="kapiuara-strong">{r}</span>
          <KapiuaraBadge variant="success" size="sm">
            Aprobada
          </KapiuaraBadge>
        </div>
      ))}
    </KapiuaraCard>
  </DemoPage>
);
