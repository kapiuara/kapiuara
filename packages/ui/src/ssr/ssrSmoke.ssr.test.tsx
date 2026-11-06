import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KapiDatePicker } from "../components/inputs/KapiDatePicker";
import { KapiSelect } from "../components/inputs/KapiSelect";
import { KapiTable } from "../components/data/KapiTable";
import { KapiContextSlot } from "../components/layout/KapiContextSlot";
import { KapiRail } from "../components/layout/KapiRail";
import { KapiRoot } from "../components/layout/KapiRoot";
import { KapiShell } from "../components/layout/KapiShell";
import { KapiThemeScript } from "../components/layout/KapiThemeScript";
import { KapiTabs } from "../components/navigation/KapiTabs";
import { KapiModal } from "../components/overlays/KapiModal";
import { KapiTooltip } from "../components/overlays/KapiTooltip";

// SSR sin framework: entorno `node` (sin `window` ni `document`, como un servidor de Next.js o Remix).
// Cada componente principal tiene que renderizarse a string sin tirar `window/document is not
// defined`. No mira el HTML a fondo: eso lo cubren los tests DOM y los de hidratación
// (`hooks/ssrHydration.test.tsx`).

describe("SSR: los componentes principales se renderizan sin ventana", () => {
  it("el entorno es el de un servidor", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("KapiShell con rail, panel y contenido", () => {
    const html = renderToString(
      <KapiShell
        rail={<KapiRail items={[{ id: "a", label: "Inicio", icon: <span /> }]} activeId="a" />}
        panel={<KapiContextSlot title="Módulo">Contenido</KapiContextSlot>}
      >
        Hola
      </KapiShell>
    );
    expect(html).toContain('class="kapi"');
    expect(html).toContain('data-theme="light"');
  });

  it("KapiRoot: la raíz para embeber sale con su clase, el tema y los hijos", () => {
    const html = renderToString(<KapiRoot>Hola</KapiRoot>);
    expect(html).toContain('class="kapi kapi--embed"');
    expect(html).toContain('data-theme="light"');
    expect(html).toContain("Hola");
  });

  it("KapiTable", () => {
    const html = renderToString(
      <KapiTable columns={[{ key: "n", label: "Nombre" }]} rows={[{ id: 1, n: "Ana" }]} />
    );
    expect(html).toContain("Ana");
  });

  it("KapiSelect", () => {
    const html = renderToString(
      <KapiSelect
        aria-label="Estado"
        options={[{ value: "a", label: "Activo" }]}
        value="a"
        onChange={() => {}}
      />
    );
    expect(html).toContain("Activo");
  });

  it("KapiModal cerrado", () => {
    expect(() =>
      renderToString(
        <KapiModal open={false} onClose={() => {}} title="Detalle">
          Cuerpo
        </KapiModal>
      )
    ).not.toThrow();
  });

  it("KapiTooltip", () => {
    const html = renderToString(
      <KapiTooltip label="Ayuda">
        <button type="button">?</button>
      </KapiTooltip>
    );
    expect(html).toContain("?");
  });

  it("KapiDatePicker", () => {
    const html = renderToString(
      <KapiDatePicker aria-label="Fecha" value={new Date(2026, 2, 9)} onChange={() => {}} />
    );
    expect(html).toContain("Fecha");
  });

  it("KapiTabs", () => {
    const html = renderToString(
      <KapiTabs
        aria-label="Secciones"
        items={[
          { id: "a", label: "Uno" },
          { id: "b", label: "Dos" }
        ]}
        defaultValue="a"
      />
    );
    expect(html).toContain("Dos");
  });

  it("KapiThemeScript con nonce", () => {
    const html = renderToString(<KapiThemeScript nonce="abc123" namespace="app" />);
    expect(html).toMatch(/^<script nonce="abc123">\(function\(\)\{/);
    expect(html).toContain('"app"');
  });
});
