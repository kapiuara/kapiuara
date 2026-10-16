import { useState } from "react";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyConfirm } from "../../src/components/overlays/CapyConfirm";
import { useCapyTheme } from "../../src/hooks/useCapyTheme";
import { useUnsavedGuard } from "../../src/hooks/useUnsavedGuard";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../src/hooks/useMediaQuery";
import { useDragScroll } from "../../src/hooks/useDragScroll";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

/**
 * Hooks y utilidades de la librería (no son UI). Se muestran aparte de los componentes
 * porque son lógica reutilizable, no piezas visuales.
 */
export const HooksDemo = () => {
  const { theme, font, toggle, setFont } = useCapyTheme();
  const [dirty, setDirty] = useState(false);
  const isMobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const scrollRef = useDragScroll<HTMLDivElement>();

  const guard = useUnsavedGuard(dirty);

  // Simula una salida por navegación interna: el hook abre su propio confirm y, si el
  // usuario elige "Descartar y salir", confirmLeave() resuelve true y limpiamos los cambios.
  const leaveSection = async () => {
    if (await guard.confirmLeave()) setDirty(false);
  };

  return (
    <DemoPage title="Hooks / Utilidades" subtitle="Lógica reutilizable de la librería, no componentes de UI.">
      <DemoCard title="useCapyTheme">
        <p className="demo-doc">
          Lee y controla el tema (claro/oscuro, acento, fuente) desde cualquier componente dentro de{" "}
          <code>CapyShell</code>. Tema actual: <b>{theme}</b> · fuente: <b>{font}</b>.
        </p>
        <div className="capy-cluster">
          <CapyButton size="sm" onClick={toggle}>
            Cambiar a {theme === "dark" ? "claro" : "oscuro"}
          </CapyButton>
          <CapyButton size="sm" variant="tonal-primary" onClick={() => setFont("nunito")}>
            Nunito
          </CapyButton>
          <CapyButton size="sm" variant="tonal-primary" onClick={() => setFont("roboto")}>
            Roboto
          </CapyButton>
          <CapyButton size="sm" variant="tonal-primary" onClick={() => setFont("system")}>
            System
          </CapyButton>
        </div>
      </DemoCard>

      <DemoCard title="useUnsavedGuard">
        <p className="demo-doc">
          Dos capas. <b>(1) Recarga o cierre de pestaña:</b> mientras haya cambios registra el diálogo nativo
          del navegador (marcá cambios y apretá <b>F5</b> para probar).{" "}
          <b>(2) Navegación interna y cierre de modales:</b> el hook trae la decisión lista — llamás{" "}
          <code>await guard.confirmLeave()</code> en tu handler y renderizás{" "}
          <code>&lt;CapyConfirm {"{...guard.dialogProps}"} /&gt;</code>; sólo avanzás si resuelve{" "}
          <code>true</code>. No necesitás tu propio confirm.
        </p>
        <div className="capy-cluster">
          <CapyButton size="sm" variant={dirty ? "warning" : "default"} onClick={() => setDirty((d) => !d)}>
            {dirty ? "Hay cambios sin guardar" : "Marcar cambios sin guardar"}
          </CapyButton>
          <CapyButton size="sm" variant="tonal-primary" onClick={leaveSection}>
            Salir de la sección (nav interna)
          </CapyButton>
        </div>
        <CapyConfirm {...guard.dialogProps} />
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
            background: "var(--capy-surface)",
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
                background: "var(--capy-card)",
                color: "var(--capy-muted)",
                fontWeight: 700
              }}
            >
              #{i + 1}
            </div>
          ))}
        </div>
      </DemoCard>
    </DemoPage>
  );
};
