import {
  KapiBadge,
  KapiButton,
  KapiCard,
  KapiCardBody,
  KapiCardFooter,
  KapiCardHeader,
  KapiGrid
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const ROWS = ["Cálculo I", "Álgebra", "Programación II"];

export const CardDemo = () => (
  <DemoPage
    title="Card"
    subtitle="KapiCard por props (title/actions/footer) o por composición de sus piezas."
  >
    <SectionTitle>tone y toneMark · punto (por defecto), outline o stripe</SectionTitle>
    <KapiGrid min="sm">
      <KapiCard
        title="Deuda pendiente"
        titleAs="h3"
        tone="warning"
        actions={<KapiBadge tone="warning">Vencida</KapiBadge>}
      >
        Tienes dos cuotas vencidas.
      </KapiCard>
      <KapiCard title="Trámite rechazado" titleAs="h3" tone="danger" toneMark="outline">
        Falta el certificado de estudios.
      </KapiCard>
      <KapiCard title="Pago confirmado" titleAs="h3" tone="success" toneMark="stripe">
        Se acreditó la cuota de diciembre.
      </KapiCard>
      <KapiCard tone="info">Sin cabecera: el punto va en la esquina del final.</KapiCard>
    </KapiGrid>
    <SectionTitle>bordered · línea fina</SectionTitle>
    <KapiGrid min="sm">
      <KapiCard title="Sin sombra" titleAs="h3" bordered>
        Línea fina alrededor.
      </KapiCard>
    </KapiGrid>
    <SectionTitle>Elegible: selected con render de botón</SectionTitle>
    <KapiGrid min="sm">
      <KapiCard selected render={<button type="button" aria-current="true" />}>
        Resolución 12/2026 · abierta
      </KapiCard>
      <KapiCard render={<button type="button" />}>Resolución 13/2026</KapiCard>
    </KapiGrid>
    <SectionTitle>Solo contenido</SectionTitle>
    <KapiCard>
      <p className="demo-doc">Card simple, sin cabecera ni pie.</p>
    </KapiCard>

    <SectionTitle>Por props · título, acciones y pie</SectionTitle>
    <KapiCard
      title="Inscripciones vigentes"
      actions={<KapiBadge tone="primary">3</KapiBadge>}
      footer={
        <>
          <KapiButton size="sm">Cancelar</KapiButton>
          <KapiButton size="sm" tone="primary">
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
      <KapiCardHeader title="Aranceles" titleAs="h3" actions={<KapiButton size="sm">Ver todo</KapiButton>} />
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
          <KapiBadge tone="success" size="sm">
            Aprobada
          </KapiBadge>
        </div>
      ))}
    </KapiCard>

    <SectionTitle>interactive · hover-lift</SectionTitle>
    <KapiCard
      interactive
      title="Plan de estudios"
      actions={<KapiBadge tone="primary">2026</KapiBadge>}
      footer={
        <KapiButton size="sm" tone="primary">
          Abrir
        </KapiButton>
      }
    >
      <p className="demo-doc">
        Con <code>interactive</code> la card toma cursor, hover-lift y anillo de foco. Es sólo presentación:
        el destino lo pone el consumidor, con un botón o enlace adentro (como el del pie) o con{" "}
        <code>onClick</code> más <code>role</code> y <code>tabIndex</code> en la card. Si lo que necesitas es
        una card de acceso ya accesible, usa <code>KapiAccessCard</code>. Sin movimiento, el lift se apaga y
        queda sólo el cambio de sombra.
      </p>
    </KapiCard>

    <SectionTitle>render · la card entera como enlace</SectionTitle>
    <KapiCard
      title="Menú de cuenta"
      actions={<KapiBadge tone="primary">Estructura</KapiBadge>}
      render={<a href="#/estructura/menu-cuenta" />}
    >
      <p className="demo-doc">
        Con <code>render</code> la card es un <code>&lt;a href&gt;</code> (o el <code>&lt;Link&gt;</code> del
        router, un <code>&lt;article&gt;</code>, un <code>&lt;section&gt;</code>). Por ser enlace toma el
        hover y el anillo de foco sin pedir <code>interactive</code>, y no lleva controles adentro.
      </p>
    </KapiCard>
  </DemoPage>
);
