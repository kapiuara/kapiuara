import { useState, type CSSProperties } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiConfirm } from "../../src/components/overlays/KapiConfirm";
import { useKapiTheme } from "../../src/hooks/useKapiTheme";
import { useUnsavedGuard } from "../../src/hooks/useUnsavedGuard";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { useDragScroll } from "../../src/hooks/useDragScroll";
import { formatFileSize } from "../../src/hooks/downloadLogic";
import { formatDate, formatRelativeTime } from "../../src/hooks/dateFormat";
import { KapiSegmented } from "../../src/components/inputs/KapiSegmented";
import { setDemoDragScrollTrigger, useDemoDragScrollTrigger } from "../dragScrollSetting";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const FORMAT_NOW = new Date("2026-10-21T12:00:00Z");
const FORMAT_SIZES = [0, 512, 1536, 23 * 1024 * 1024, 1.2 * 1024 ** 3];
const FORMAT_DATES = [
  new Date(FORMAT_NOW.getTime() - 20_000),
  new Date(FORMAT_NOW.getTime() - 5 * 60_000),
  new Date(FORMAT_NOW.getTime() - 26 * 3_600_000),
  new Date(FORMAT_NOW.getTime() - 14 * 86_400_000),
  new Date(FORMAT_NOW.getTime() + 10 * 60_000)
];

const STRIP_STYLE: CSSProperties = {
  display: "flex",
  gap: 10,
  overflowX: "auto",
  padding: 10,
  borderRadius: 12,
  background: "var(--kapi-surface)"
};
const TILE_STYLE: CSSProperties = {
  flex: "0 0 auto",
  width: 90,
  height: 64,
  borderRadius: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "var(--kapi-card)",
  color: "var(--kapi-muted)",
  fontWeight: 700
};
const BOX_STYLE: CSSProperties = {
  height: 120,
  overflow: "auto",
  padding: 10,
  borderRadius: 12,
  background: "var(--kapi-surface)"
};

/**
 * Hooks y utilidades de la librería (no son UI). Se muestran aparte de los componentes
 * porque son lógica reutilizable, no piezas visuales.
 */
export const HooksDemo = () => {
  const { theme, font, toggle, setFont } = useKapiTheme();
  const [dirty, setDirty] = useState(false);
  const isMobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const trigger = useDemoDragScrollTrigger();
  const scrollRef = useDragScroll<HTMLDivElement>();
  const shortRef = useDragScroll<HTMLDivElement>();
  const boxRef = useDragScroll<HTMLDivElement>();

  const guard = useUnsavedGuard(dirty);

  // Mini-rail de ejemplo: la navegación interna la cablea la app. Antes de cambiar de sección
  // se consulta el guard; si hay cambios abre el confirm y sólo avanza si el usuario descarta.
  const [section, setSection] = useState("datos");
  const SECTIONS = [
    { id: "datos", label: "Datos" },
    { id: "contacto", label: "Contacto" },
    { id: "revision", label: "Revisión" }
  ];
  const goTo = async (next: string) => {
    if (next === section) return;
    if (await guard.confirmLeave()) {
      setDirty(false);
      setSection(next);
    }
  };

  return (
    <DemoPage title="Hooks / Utilidades" subtitle="Lógica reutilizable de la librería, no componentes de UI.">
      <DemoCard title="useKapiTheme">
        <p className="demo-doc">
          Lee y controla el tema (claro/oscuro, acento, fuente) desde cualquier componente dentro de{" "}
          <code>KapiShell</code>. Tema actual: <b>{theme}</b> · fuente: <b>{font}</b>.
        </p>
        <div className="kapi-cluster">
          <KapiButton size="sm" onClick={toggle}>
            Cambiar a {theme === "dark" ? "claro" : "oscuro"}
          </KapiButton>
          <KapiButton size="sm" tone="primary" variant="tonal" onClick={() => setFont("roboto")}>
            Roboto
          </KapiButton>
          <KapiButton size="sm" tone="primary" variant="tonal" onClick={() => setFont("system")}>
            System
          </KapiButton>
        </div>
      </DemoCard>

      <DemoCard title="useUnsavedGuard">
        <p className="demo-doc">
          Dos capas. <b>(1) Recarga o cierre de pestaña:</b> mientras haya cambios registra el diálogo nativo
          del navegador (marca cambios y aprieta <b>F5</b> para probar).{" "}
          <b>(2) Navegación interna y cierre de modales:</b> el hook trae la decisión lista — llamas{" "}
          <code>await guard.confirmLeave()</code> en tu handler y renderizas{" "}
          <code>&lt;KapiConfirm {"{...guard.dialogProps}"} /&gt;</code>; sólo avanzas si resuelve{" "}
          <code>true</code>. No necesitas tu propio confirm.
        </p>
        <p className="demo-doc">
          Pruébalo: marca cambios y cambia de sección en el rail de abajo —{" "}
          <b>la nav interna la cablea la app</b>, por eso frena. El rail del playground (izquierda) es
          navegación global del demo y no pasa por el guard, así que ese no te detiene.
        </p>
        <div className="kapi-cluster">
          <KapiButton size="sm" tone={dirty ? "warning" : "neutral"} onClick={() => setDirty((d) => !d)}>
            {dirty ? "Hay cambios sin guardar" : "Marcar cambios sin guardar"}
          </KapiButton>
        </div>
        <nav aria-label="Secciones (nav interna cableada)" className="kapi-cluster" style={{ marginTop: 10 }}>
          {SECTIONS.map((s) => (
            <KapiButton
              key={s.id}
              size="sm"
              tone={s.id === section ? "primary" : "neutral"}
              variant={s.id === section ? "solid" : "ghost"}
              aria-current={s.id === section ? "page" : undefined}
              onClick={() => goTo(s.id)}
            >
              {s.label}
            </KapiButton>
          ))}
        </nav>
        <p className="demo-doc" style={{ marginTop: 6 }}>
          Sección actual: <b>{SECTIONS.find((s) => s.id === section)?.label}</b>
        </p>
        <KapiConfirm {...guard.dialogProps} />
      </DemoCard>

      <DemoCard title="useMediaQuery">
        <p className="demo-doc">
          Devuelve <code>true</code> mientras el viewport cumple la media query (reactivo). Con{" "}
          <code>SHELL_MOBILE_QUERY</code> sabes si estás en el breakpoint móvil. Redimensiona para verlo.
        </p>
        <p className="demo-doc">
          ¿Mobile ({SHELL_MOBILE_QUERY})? <b>{isMobile ? "sí" : "no"}</b>
        </p>
      </DemoCard>

      <DemoCard title="useDragScroll · arrastrar para scrollear">
        <p className="demo-doc">
          Mantén un botón del mouse sobre un área que scrollea y arrastra. <b>Qué botón</b> lo decide la app
          una sola vez, en la raíz: <code>{'<KapiRoot dragScrollTrigger="primary">'}</code> (o{" "}
          <code>KapiShell</code>), y un área lo afina con <code>useDragScroll({"{ trigger }"})</code>. Elegilo
          acá para probarlo, sin tocar código; vale para <b>toda</b> la demo (también el contenido del marco y
          las tablas).
        </p>
        <KapiSegmented
          aria-label="Botón que arrastra"
          value={trigger ?? "secondary"}
          onChange={(next) => setDemoDragScrollTrigger(next === "secondary" ? undefined : next)}
          items={[
            { id: "secondary", label: "Secundario (default)" },
            { id: "primary", label: "Primario" },
            { id: "both", label: "Ambos" }
          ]}
        />
        <p className="demo-doc">
          <b>La manito aparece sólo con el primario y desborde real:</b> la tira de abajo la muestra; la
          corta, que cabe entera, no, porque no promete un gesto que no hace nada. Con el secundario no hay
          manito: la mano promete el botón izquierdo.
        </p>
        <div ref={scrollRef} tabIndex={0} aria-label="Tira con desborde" style={STRIP_STYLE}>
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} style={TILE_STYLE}>
              #{i + 1}
            </div>
          ))}
        </div>
        <div ref={shortRef} aria-label="Tira corta, sin desborde" style={{ ...STRIP_STYLE, marginTop: 10 }}>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} style={TILE_STYLE}>
              #{i + 1}
            </div>
          ))}
        </div>
        <p className="demo-doc">
          <b>La selección de texto sigue andando:</b> hasta 5px de movimiento no se toca nada, y al pasarlos
          empieza el arrastre y se limpia lo que se había empezado a seleccionar. El click con que termina el
          arrastre no ordena la columna ni abre la fila. Lo único que se pierde es seleccionar arrastrando de
          costado; doble y triple click siguen seleccionando.
        </p>
        <p className="demo-doc">
          Prueba seleccionar este texto arrastrando en vertical dentro de la caja, y arrastrar la tira:
        </p>
        <div ref={boxRef} tabIndex={0} aria-label="Texto largo con scroll" style={BOX_STYLE}>
          {Array.from({ length: 12 }, (_, i) => (
            <p key={i} style={{ margin: "0 0 8px", width: 520 }}>
              Párrafo {i + 1}: el capibara come pasto, se baña al mediodía y duerme en grupo. Selecciona
              palabras con doble click o arrastra el contenido con el botón elegido.
            </p>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="formatFileSize · formatRelativeTime · formatDate">
        <div
          style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}
        >
          <ul className="kapi-stack" style={{ margin: 0, paddingLeft: 18 }}>
            {FORMAT_SIZES.map((bytes) => (
              <li key={bytes}>
                <code>{bytes}</code> → {formatFileSize(bytes)}
              </li>
            ))}
          </ul>
          <ul className="kapi-stack" style={{ margin: 0, paddingLeft: 18 }}>
            {FORMAT_DATES.map((date) => (
              <li key={date.getTime()}>
                {formatDate(date, "es", { dateStyle: "medium", timeStyle: "short" })} →{" "}
                {formatRelativeTime(date, FORMAT_NOW)}
              </li>
            ))}
          </ul>
        </div>
        <p className="kapi-muted" style={{ marginTop: 8 }}>
          Referencia fija: {formatDate(FORMAT_NOW, "es", { dateStyle: "long", timeStyle: "short" })}.
        </p>
      </DemoCard>
    </DemoPage>
  );
};
