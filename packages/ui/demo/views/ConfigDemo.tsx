import { useState } from "react";
import { Monitor, Moon, RotateCcw, Sun, Zap, ZapOff } from "lucide-react";
import { CapyButton, CapyDatePicker, CapyNumberStepper, CapySkeleton, useCapyTheme } from "@capy/ui";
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
  const { theme, preference, setPreference, accent, setAccent, font, setFont, motion, setMotion } =
    useCapyTheme();
  const [fecha, setFecha] = useState<Date | null>(null);
  const [cantidad, setCantidad] = useState(1);
  return (
    <DemoPage
      title="Configuración"
      subtitle="Apariencia: tema claro/oscuro/sistema, color de acento y tipografía. Se guardan en el navegador."
    >
      <DemoCard title="Tema">
        <div className="capy-cluster">
          <CapyButton
            variant={preference === "light" ? "primary" : "default"}
            aria-pressed={preference === "light"}
            icon={<Sun size={16} strokeWidth={2} />}
            onClick={() => setPreference("light")}
          >
            Claro
          </CapyButton>
          <CapyButton
            variant={preference === "dark" ? "primary" : "default"}
            aria-pressed={preference === "dark"}
            icon={<Moon size={16} strokeWidth={2} />}
            onClick={() => setPreference("dark")}
          >
            Oscuro
          </CapyButton>
          <CapyButton
            variant={preference === "system" ? "primary" : "default"}
            aria-pressed={preference === "system"}
            icon={<Monitor size={16} strokeWidth={2} />}
            onClick={() => setPreference("system")}
          >
            Sistema
          </CapyButton>
          <span className="demo-doc">
            Se ve: {theme === "dark" ? "oscuro" : "claro"}
            {preference === "system" ? " (lo decide prefers-color-scheme)" : ""}
          </span>
        </div>
      </DemoCard>

      <DemoCard title="Textos fijos (labels)">
        <p className="demo-doc" style={{ marginTop: 0 }}>
          Los componentes con texto propio aceptan <code>labels</code> (se pisa por clave). Ejemplo en inglés:
        </p>
        <div className="capy-cluster" style={{ alignItems: "flex-start" }}>
          <CapyDatePicker
            aria-label="Date"
            value={fecha}
            onChange={setFecha}
            placeholder="dd/mm/yyyy"
            labels={{
              openPicker: "Open calendar",
              prevMonth: "Previous month",
              nextMonth: "Next month",
              clear: "Clear",
              today: "Today",
              months: [
                "January",
                "February",
                "March",
                "April",
                "May",
                "June",
                "July",
                "August",
                "September",
                "October",
                "November",
                "December"
              ],
              weekdays: ["M", "T", "W", "T", "F", "S", "S"],
              weekdayNames: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            }}
          />
          <CapyNumberStepper
            aria-label="Quantity"
            value={cantidad}
            onChange={setCantidad}
            min={0}
            labels={{ decrease: "Decrease", increase: "Increase" }}
          />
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
