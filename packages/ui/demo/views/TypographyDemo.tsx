import type { CSSProperties } from "react";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const sample: CSSProperties = { margin: 0 };

/** Escala tipográfica real del sistema: clases .kapi-* existentes + HTML semántico. */
export const TypographyDemo = () => (
  <DemoPage
    title="Tipografía"
    subtitle="Escala tipográfica: títulos, texto y código. La familia se cambia en Configuración."
  >
    <SectionTitle>Títulos</SectionTitle>
    <div className="kapi-card" style={{ padding: 16, display: "grid", gap: 12 }}>
      <div className="kapi-breadcrumb">
        Fundamentos · <b>Tipografía</b>
      </div>
      <div className="kapi-title">kapi-title · Título de página (26 / 800)</div>
      <h1 style={{ ...sample, color: "var(--kapi-ink)" }}>h1 · Encabezado principal</h1>
      <h2 style={{ ...sample, color: "var(--kapi-ink)" }}>h2 · Encabezado de sección</h2>
      <h3 style={{ ...sample, color: "var(--kapi-ink)" }}>h3 · Encabezado de bloque</h3>
      <h4 style={{ ...sample, color: "var(--kapi-ink)" }}>h4 · Encabezado menor</h4>
      <h2 className="kapi-subtitle">kapi-subtitle · Subtítulo de sección (15 / 800)</h2>
    </div>

    <SectionTitle>Texto</SectionTitle>
    <div className="kapi-card" style={{ padding: 16, display: "grid", gap: 12 }}>
      <p style={{ ...sample, color: "var(--kapi-ink-2)" }}>
        Párrafo de cuerpo. El veloz murciélago hindú comía feliz cardillo y kiwi mientras la cigüeña tocaba el
        saxofón detrás del palenque de paja.
      </p>
      <div className="kapi-strong">kapi-strong · Texto destacado (14 / 700)</div>
      <div className="kapi-muted">kapi-muted · Texto secundario y ayudas (12 / 600)</div>
      <div>
        <button type="button" className="kapi-link">
          kapi-link · Enlace de acción (12 / 700)
        </button>
      </div>
      <small style={{ color: "var(--kapi-muted)" }}>small · Nota al pie o aclaración menor.</small>
    </div>

    <SectionTitle>Código</SectionTitle>
    <div className="kapi-card" style={{ padding: 16, display: "grid", gap: 12 }}>
      <p style={{ ...sample, color: "var(--kapi-ink-2)" }}>
        <code className="kapi-code">kapi-code</code> para código en línea: usá{" "}
        <code className="kapi-code">KapiTable</code> con{" "}
        <code className="kapi-code">density=&quot;card&quot;</code> para filas suaves.
      </p>
      <p style={{ ...sample, color: "var(--kapi-ink-2)" }}>
        <code className="kapi-code">kapi-kbd</code> para teclas. Atajo: <kbd className="kapi-kbd">Ctrl</kbd> +{" "}
        <kbd className="kapi-kbd">K</kbd>
      </p>
    </div>
  </DemoPage>
);
