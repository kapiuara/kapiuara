import { useState } from "react";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraConfirm } from "../../src/components/overlays/KapiuaraConfirm";
import { useKapiuaraTheme } from "../../src/hooks/useKapiuaraTheme";
import { useUnsavedGuard } from "../../src/hooks/useUnsavedGuard";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { useDragScroll } from "../../src/hooks/useDragScroll";
import { formatFileSize } from "../../src/hooks/downloadLogic";
import { formatDate, formatRelativeTime } from "../../src/hooks/dateFormat";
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

/**
 * Hooks y utilidades de la librería (no son UI). Se muestran aparte de los componentes
 * porque son lógica reutilizable, no piezas visuales.
 */
export const HooksDemo = () => {
  const { theme, font, toggle, setFont } = useKapiuaraTheme();
  const [dirty, setDirty] = useState(false);
  const isMobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const scrollRef = useDragScroll<HTMLDivElement>();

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
      <DemoCard title="useKapiuaraTheme">
        <p className="demo-doc">
          Lee y controla el tema (claro/oscuro, acento, fuente) desde cualquier componente dentro de{" "}
          <code>KapiuaraShell</code>. Tema actual: <b>{theme}</b> · fuente: <b>{font}</b>.
        </p>
        <div className="kapiuara-cluster">
          <KapiuaraButton size="sm" onClick={toggle}>
            Cambiar a {theme === "dark" ? "claro" : "oscuro"}
          </KapiuaraButton>
          <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => setFont("nunito")}>
            Nunito
          </KapiuaraButton>
          <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => setFont("roboto")}>
            Roboto
          </KapiuaraButton>
          <KapiuaraButton size="sm" variant="tonal-primary" onClick={() => setFont("system")}>
            System
          </KapiuaraButton>
        </div>
      </DemoCard>

      <DemoCard title="useUnsavedGuard">
        <p className="demo-doc">
          Dos capas. <b>(1) Recarga o cierre de pestaña:</b> mientras haya cambios registra el diálogo nativo
          del navegador (marcá cambios y apretá <b>F5</b> para probar).{" "}
          <b>(2) Navegación interna y cierre de modales:</b> el hook trae la decisión lista — llamás{" "}
          <code>await guard.confirmLeave()</code> en tu handler y renderizás{" "}
          <code>&lt;KapiuaraConfirm {"{...guard.dialogProps}"} /&gt;</code>; sólo avanzás si resuelve{" "}
          <code>true</code>. No necesitás tu propio confirm.
        </p>
        <p className="demo-doc">
          Probalo: marcá cambios y cambiá de sección en el rail de abajo —{" "}
          <b>la nav interna la cablea la app</b>, por eso frena. El rail del playground (izquierda) es
          navegación global del demo y no pasa por el guard, así que ese no te detiene.
        </p>
        <div className="kapiuara-cluster">
          <KapiuaraButton
            size="sm"
            variant={dirty ? "warning" : "default"}
            onClick={() => setDirty((d) => !d)}
          >
            {dirty ? "Hay cambios sin guardar" : "Marcar cambios sin guardar"}
          </KapiuaraButton>
        </div>
        <nav
          aria-label="Secciones (nav interna cableada)"
          className="kapiuara-cluster"
          style={{ marginTop: 10 }}
        >
          {SECTIONS.map((s) => (
            <KapiuaraButton
              key={s.id}
              size="sm"
              variant={s.id === section ? "primary" : "ghost"}
              aria-current={s.id === section ? "page" : undefined}
              onClick={() => goTo(s.id)}
            >
              {s.label}
            </KapiuaraButton>
          ))}
        </nav>
        <p className="demo-doc" style={{ marginTop: 6 }}>
          Sección actual: <b>{SECTIONS.find((s) => s.id === section)?.label}</b>
        </p>
        <KapiuaraConfirm {...guard.dialogProps} />
      </DemoCard>

      <DemoCard title="useMediaQuery">
        <p className="demo-doc">
          Devuelve <code>true</code> mientras el viewport cumple la media query (reactivo). Con{" "}
          <code>SHELL_MOBILE_QUERY</code> sabés si estás en el breakpoint móvil. Redimensioná para verlo.
        </p>
        <p className="demo-doc">
          ¿Mobile ({SHELL_MOBILE_QUERY})? <b>{isMobile ? "sí" : "no"}</b>
        </p>
      </DemoCard>

      <DemoCard title="useDragScroll">
        <p className="demo-doc">
          Scroll arrastrando con el <b>click derecho</b> (el izquierdo queda libre). Mantené el botón derecho
          sobre la tira y arrastrá. Devuelve el ref del contenedor scrolleable.
        </p>
        <div
          ref={scrollRef}
          style={{
            display: "flex",
            gap: 10,
            overflowX: "auto",
            padding: 10,
            borderRadius: 12,
            background: "var(--kapiuara-surface)",
            cursor: "grab"
          }}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <div
              key={i}
              style={{
                flex: "0 0 auto",
                width: 90,
                height: 64,
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--kapiuara-card)",
                color: "var(--kapiuara-muted)",
                fontWeight: 700
              }}
            >
              #{i + 1}
            </div>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="formatFileSize · formatRelativeTime · formatDate">
        <div
          style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}
        >
          <ul className="kapiuara-stack" style={{ margin: 0, paddingLeft: 18 }}>
            {FORMAT_SIZES.map((bytes) => (
              <li key={bytes}>
                <code>{bytes}</code> → {formatFileSize(bytes)}
              </li>
            ))}
          </ul>
          <ul className="kapiuara-stack" style={{ margin: 0, paddingLeft: 18 }}>
            {FORMAT_DATES.map((date) => (
              <li key={date.getTime()}>
                {formatDate(date, "es", { dateStyle: "medium", timeStyle: "short" })} →{" "}
                {formatRelativeTime(date, FORMAT_NOW)}
              </li>
            ))}
          </ul>
        </div>
        <p className="kapiuara-muted" style={{ marginTop: 8 }}>
          Referencia fija: {formatDate(FORMAT_NOW, "es", { dateStyle: "long", timeStyle: "short" })}.
        </p>
      </DemoCard>
    </DemoPage>
  );
};
