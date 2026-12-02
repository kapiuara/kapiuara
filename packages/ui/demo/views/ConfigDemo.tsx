import { useState } from "react";
import { Monitor, Moon, Sun, Zap, ZapOff } from "lucide-react";
import {
  KapiAlert,
  KapiButton,
  KapiDatePicker,
  KapiInput,
  KapiNumberStepper,
  KapiRoot,
  KapiStack,
  useKapiTheme,
  type KapiBrandTheme
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import { ThemeEditor } from "./ThemeEditor";

/** Una marca que sólo da sus colores base: bordes, texto apagado y tintes se derivan de ellos. */
const DERIVED_BRAND: KapiBrandTheme = {
  light: { primary: "#0f766e", line: "#cfe3de" },
  dark: { primary: "#5eead4", line: "#24413b" }
};

/** La misma marca, con los derivados del manual de marca fijados por nombre (sin `!important`). */
const PINNED_BRAND: KapiBrandTheme = {
  light: {
    primary: "#0f766e",
    line: "#cfe3de",
    tokens: { "--kapi-border-control": "#0f766e", "--kapi-success-bg": "#e3f5ee" }
  },
  dark: {
    primary: "#5eead4",
    line: "#24413b",
    tokens: { "--kapi-border-control": "#5eead4", "--kapi-success-bg": "#12352c" }
  }
};

const BrandSample = ({ brand, caption }: { brand: KapiBrandTheme; caption: string }) => (
  <KapiRoot brandTheme={brand} style={{ flex: "1 1 260px" }}>
    <KapiStack gap={8}>
      <KapiInput aria-label={`Campo, ${caption}`} placeholder={caption} />
      <KapiAlert tone="success">Guardado</KapiAlert>
    </KapiStack>
  </KapiRoot>
);

/**
 * Preferencias de apariencia del demo: tema, editor de colores y tipografía (persisten en localStorage
 * vía useKapiTheme). Antes vivían en una barra arriba del shell; acá quedan en su lugar.
 */
export const ConfigDemo = () => {
  const { theme, preference, setPreference, motion, setMotion } = useKapiTheme();
  const [fecha, setFecha] = useState<Date | null>(null);
  const [cantidad, setCantidad] = useState(1);
  return (
    <DemoPage
      title="Configuración"
      subtitle="Apariencia: tema claro/oscuro/sistema, colores del tema, tipografía y movimiento. Se guardan en el navegador."
    >
      <DemoCard title="Tema">
        <div className="kapi-cluster">
          <KapiButton
            tone={preference === "light" ? "primary" : "neutral"}
            aria-pressed={preference === "light"}
            icon={<Sun size={16} strokeWidth={2} />}
            onClick={() => setPreference("light")}
          >
            Claro
          </KapiButton>
          <KapiButton
            tone={preference === "dark" ? "primary" : "neutral"}
            aria-pressed={preference === "dark"}
            icon={<Moon size={16} strokeWidth={2} />}
            onClick={() => setPreference("dark")}
          >
            Oscuro
          </KapiButton>
          <KapiButton
            tone={preference === "system" ? "primary" : "neutral"}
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

      <ThemeEditor />

      <DemoCard title="Marca: derivados calculados o fijados">
        <div className="kapi-cluster" style={{ alignItems: "flex-start" }}>
          <BrandSample brand={DERIVED_BRAND} caption="Derivados de la marca" />
          <BrandSample brand={PINNED_BRAND} caption="Con brandTheme tokens" />
        </div>
        <p className="demo-doc" style={{ marginTop: 10 }}>
          <code className="kapi-code">brandTheme</code> deriva bordes, divisores, texto apagado y tintes de
          los colores base; <code className="kapi-code">tokens</code> fija los que el manual de marca define
          por su cuenta. Los dos se escriben en línea en la raíz, así que no hace falta{" "}
          <code className="kapi-code">!important</code>.
        </p>
      </DemoCard>

      <DemoCard title="Movimiento">
        <div className="kapi-cluster">
          <KapiButton
            tone={motion === "auto" ? "primary" : "neutral"}
            icon={<Zap size={16} strokeWidth={2} />}
            onClick={() => setMotion("auto")}
          >
            Automático
          </KapiButton>
          <KapiButton
            tone={motion === "reduced" ? "primary" : "neutral"}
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
    </DemoPage>
  );
};
