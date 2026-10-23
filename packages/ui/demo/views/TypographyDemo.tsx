import type { CSSProperties } from "react";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const codeStyle: CSSProperties = {
  fontFamily: MONO,
  fontSize: 12.5,
  background: "var(--kapi-surface)",
  color: "var(--kapi-ink)",
  padding: "2px 6px",
  borderRadius: 6
};

const kbdStyle: CSSProperties = {
  ...codeStyle,
  border: "1px solid var(--kapi-line)",
  borderBottomWidth: 2,
  fontWeight: 700
};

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
        Usá <code style={codeStyle}>KapiTable</code> con{" "}
        <code style={codeStyle}>density=&quot;card&quot;</code> para filas suaves.
      </p>
      <p style={{ ...sample, color: "var(--kapi-ink-2)" }}>
        Atajo: <kbd style={kbdStyle}>Ctrl</kbd> + <kbd style={kbdStyle}>K</kbd>
      </p>
    </div>
  </DemoPage>
);
