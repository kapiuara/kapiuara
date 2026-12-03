import { useState } from "react";
import { BookMarked, PanelLeft } from "lucide-react";

import { KapiEdgeTab, KapiContextSlot, KapiPanelItem } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

export const EdgeTabDemo = () => {
  const [abierta, setAbierta] = useState(false);

  return (
    <DemoPage
      title="Marcador de borde"
      subtitle="KapiEdgeTab: pestaña anclada al borde de la ventana, siempre visible."
    >
      <SectionTitle>Los dos lados</SectionTitle>
      <div className="kapi-card" style={{ padding: "18px 20px" }}>
        <p className="kapi-muted">
          Los dos marcadores de esta página son reales y están pegados a los bordes de la ventana, no de esta
          tarjeta: <code className="kapi-code">position: fixed</code>. El de la izquierda abre el panel de
          abajo; el de la derecha sólo muestra el lado <code className="kapi-code">end</code> con un offset
          propio.
        </p>
      </div>

      <SectionTitle>No se desplaza al apuntarlo</SectionTitle>
      <div className="kapi-card" style={{ padding: "18px 20px" }}>
        <p className="kapi-muted">
          Pasá el puntero por encima: cambia la sombra y nada se mueve. Lo fija el invariante de movimiento de
          la librería (ningún <code className="kapi-code">:hover</code> desplaza), y el foco de teclado hace
          exactamente lo mismo que el puntero: probá con Tab.
        </p>
      </div>

      <SectionTitle>Con un panel que se plegó del todo</SectionTitle>
      <div className="kapi-card" style={{ padding: "18px 20px" }}>
        <p className="kapi-muted">
          Es el uso al que mejor le queda. Con{" "}
          <code className="kapi-code">collapsedMode=&quot;none&quot;</code> el panel plegado no deja nada, así
          que la aplicación tiene que poner el control de reabrir: un marcador de borde es visible sin ocupar
          una cabecera, y queda <strong>un solo control</strong>.
        </p>
        <KapiContextSlot open={abierta} onOpenChange={setAbierta} collapsedMode="none" title="Navegación">
          <KapiPanelItem>Introducción</KapiPanelItem>
          <KapiPanelItem>Instalación</KapiPanelItem>
          <KapiPanelItem>Componentes</KapiPanelItem>
        </KapiContextSlot>
      </div>

      {!abierta && (
        <KapiEdgeTab
          label="Navegación"
          icon={<PanelLeft size={16} />}
          offset="38%"
          onClick={() => setAbierta(true)}
        />
      )}
      <KapiEdgeTab label="Índice" icon={<BookMarked size={16} />} side="end" offset="62%" />
    </DemoPage>
  );
};
