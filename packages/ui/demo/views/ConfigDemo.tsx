import { Moon, RotateCcw, Sun, Zap, ZapOff } from "lucide-react";
import { CapyButton, CapySkeleton, useCapyTheme } from "@capy/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const FONTS: { key: "nunito" | "roboto" | "system"; label: string }[] = [
  { key: "nunito", label: "Nunito" },
  { key: "roboto", label: "Roboto" },
  { key: "system", label: "Sistema" }
];

/**
 * Preferencias de apariencia del demo: tema, acento y tipografía (persisten en localStorage
 * vía useCapyTheme). Antes vivían en una barra arriba del shell; acá quedan en su lugar.
 */
export const ConfigDemo = () => {
  const { theme, setTheme, accent, setAccent, font, setFont, motion, setMotion } = useCapyTheme();
  return (
    <DemoPage
      title="Configuración"
      subtitle="Apariencia: tema claro/oscuro, color de acento y tipografía. Se guardan en el navegador."
    >
      <DemoCard title="Tema">
        <div className="capy-cluster">
          <CapyButton
            variant={theme === "light" ? "primary" : "default"}
            icon={<Sun size={16} strokeWidth={2} />}
            onClick={() => setTheme("light")}
          >
            Claro
          </CapyButton>
          <CapyButton
            variant={theme === "dark" ? "primary" : "default"}
            icon={<Moon size={16} strokeWidth={2} />}
            onClick={() => setTheme("dark")}
          >
            Oscuro
          </CapyButton>
        </div>
      </DemoCard>

      <DemoCard title="Color de acento">
        <div className="capy-cluster">
          <input
            type="color"
            aria-label="Color de acento"
            value={accent || "#5457e0"}
            onChange={(e) => setAccent(e.target.value)}
          />
          <span className="demo-doc">{accent ? accent : "por defecto (#5457e0)"}</span>
          <CapyButton
            variant="ghost"
            icon={<RotateCcw size={15} strokeWidth={2} />}
            onClick={() => setAccent("")}
          >
            Restablecer
          </CapyButton>
        </div>
      </DemoCard>

      <DemoCard title="Tipografía">
        <div className="capy-cluster">
          {FONTS.map((f) => (
            <CapyButton
              key={f.key}
              variant={font === f.key ? "primary" : "default"}
              onClick={() => setFont(f.key)}
            >
              {f.label}
            </CapyButton>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Movimiento">
        <div className="capy-cluster">
          <CapyButton
            variant={motion === "auto" ? "primary" : "default"}
            icon={<Zap size={16} strokeWidth={2} />}
            onClick={() => setMotion("auto")}
          >
            Automático
          </CapyButton>
          <CapyButton
            variant={motion === "reduced" ? "primary" : "default"}
            icon={<ZapOff size={16} strokeWidth={2} />}
            onClick={() => setMotion("reduced")}
          >
            Reducido
          </CapyButton>
        </div>
        <p className="demo-doc" style={{ marginTop: 10 }}>
          <strong>Automático</strong> sigue la preferencia del sistema; <strong>Reducido</strong> apaga todas
          las animaciones y transiciones desde un solo lugar (accesibilidad).
        </p>
      </DemoCard>

      <DemoCard title="Vista previa">
        <div style={{ display: "grid", gap: 12 }}>
          <p style={{ margin: 0, color: "var(--capy-ink)", fontWeight: 700 }}>
            El veloz murciélago hindú comía feliz cardillo y kiwi.
          </p>
          <p style={{ margin: 0, color: "var(--capy-muted)" }}>
            Texto secundario / muted — subtítulos y ayudas.
          </p>
          <div className="capy-cluster">
            <CapyButton variant="primary">Primario</CapyButton>
            <CapyButton>Secundario</CapyButton>
            <CapyButton variant="success">Éxito</CapyButton>
            <CapyButton variant="danger">Peligro</CapyButton>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <CapySkeleton width="70%" height={16} />
            <CapySkeleton width="45%" height={12} />
            <CapySkeleton width="90%" height={12} />
          </div>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
