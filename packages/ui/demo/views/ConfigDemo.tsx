import { useState } from "react";
import { Monitor, Moon, RotateCcw, Sun, Zap, ZapOff } from "lucide-react";
import { KapiButton, KapiDatePicker, KapiNumberStepper, KapiSkeleton, useKapiTheme } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const FONTS: { key: "nunito" | "roboto" | "system"; label: string }[] = [
  { key: "nunito", label: "Nunito" },
  { key: "roboto", label: "Roboto" },
  { key: "system", label: "Sistema" }
];

/**
 * Preferencias de apariencia del demo: tema, acento y tipografía (persisten en localStorage
 * vía useKapiTheme). Antes vivían en una barra arriba del shell; acá quedan en su lugar.
 */
export const ConfigDemo = () => {
  const { theme, preference, setPreference, accent, setAccent, font, setFont, motion, setMotion } =
    useKapiTheme();
  const [fecha, setFecha] = useState<Date | null>(null);
  const [cantidad, setCantidad] = useState(1);
  return (
    <DemoPage
      title="Configuración"
      subtitle="Apariencia: tema claro/oscuro/sistema, color de acento y tipografía. Se guardan en el navegador."
    >
      <DemoCard title="Tema">
        <div className="kapi-cluster">
          <KapiButton
            variant={preference === "light" ? "primary" : "default"}
            aria-pressed={preference === "light"}
            icon={<Sun size={16} strokeWidth={2} />}
            onClick={() => setPreference("light")}
          >
            Claro
          </KapiButton>
          <KapiButton
            variant={preference === "dark" ? "primary" : "default"}
            aria-pressed={preference === "dark"}
            icon={<Moon size={16} strokeWidth={2} />}
            onClick={() => setPreference("dark")}
          >
            Oscuro
          </KapiButton>
          <KapiButton
            variant={preference === "system" ? "primary" : "default"}
            aria-pressed={preference === "system"}
            icon={<Monitor size={16} strokeWidth={2} />}
            onClick={() => setPreference("system")}
          >
            Sistema
          </KapiButton>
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
        <div className="kapi-cluster" style={{ alignItems: "flex-start" }}>
          <KapiDatePicker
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
          <KapiNumberStepper
            aria-label="Quantity"
            value={cantidad}
            onChange={setCantidad}
            min={0}
            labels={{ decrease: "Decrease", increase: "Increase" }}
          />
        </div>
      </DemoCard>

      <DemoCard title="Color de acento">
        <div className="kapi-cluster">
          <input
            type="color"
            aria-label="Color de acento"
            value={accent || "#5457e0"}
            onChange={(e) => setAccent(e.target.value)}
          />
          <span className="demo-doc">{accent ? accent : "por defecto (#5457e0)"}</span>
          <KapiButton
            variant="ghost"
            icon={<RotateCcw size={15} strokeWidth={2} />}
            onClick={() => setAccent("")}
          >
            Restablecer
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="Tipografía">
        <div className="kapi-cluster">
          {FONTS.map((f) => (
            <KapiButton
              key={f.key}
              variant={font === f.key ? "primary" : "default"}
              onClick={() => setFont(f.key)}
            >
              {f.label}
            </KapiButton>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Movimiento">
        <div className="kapi-cluster">
          <KapiButton
            variant={motion === "auto" ? "primary" : "default"}
            icon={<Zap size={16} strokeWidth={2} />}
            onClick={() => setMotion("auto")}
          >
            Automático
          </KapiButton>
          <KapiButton
            variant={motion === "reduced" ? "primary" : "default"}
            icon={<ZapOff size={16} strokeWidth={2} />}
            onClick={() => setMotion("reduced")}
          >
            Reducido
          </KapiButton>
        </div>
        <p className="demo-doc" style={{ marginTop: 10 }}>
          <strong>Automático</strong> sigue la preferencia del sistema; <strong>Reducido</strong> apaga todas
          las animaciones y transiciones desde un solo lugar (accesibilidad).
        </p>
      </DemoCard>

      <DemoCard title="Vista previa">
        <div style={{ display: "grid", gap: 12 }}>
          <p style={{ margin: 0, color: "var(--kapi-ink)", fontWeight: 700 }}>
            El veloz murciélago hindú comía feliz cardillo y kiwi.
          </p>
          <p style={{ margin: 0, color: "var(--kapi-muted)" }}>
            Texto secundario / muted — subtítulos y ayudas.
          </p>
          <div className="kapi-cluster">
            <KapiButton variant="primary">Primario</KapiButton>
            <KapiButton>Secundario</KapiButton>
            <KapiButton variant="success">Éxito</KapiButton>
            <KapiButton variant="danger">Peligro</KapiButton>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <KapiSkeleton width="70%" height={16} />
            <KapiSkeleton width="45%" height={12} />
            <KapiSkeleton width="90%" height={12} />
          </div>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
