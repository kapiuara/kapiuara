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
          la librería (ningún <code className="kapi-code">:hover</code> desplaza). Con Tab, el foco llega al
          mismo resultado y además trae el anillo del tema, que la sombra no reemplaza. El{" "}
          <code className="kapi-code">:hover</code> va dentro de{" "}
          <code className="kapi-code">@media (hover: hover)</code>: en una pantalla táctil un tap dejaría la
          sombra pegada, porque el dedo no tiene «salir del elemento».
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

      {/* Queda MONTADO con el panel abierto, y eso no es un descuido: desmontarlo en el click
          (`{!abierta && …}`, que es lo que había acá) deja el foco en el aire, porque el elemento
          que lo tenía desaparece y el navegador lo devuelve al `body`. Un usuario de teclado abría
          el panel con Enter y perdía el lugar. Es el mismo patrón que usa el botón de reabrir de
          `KapiContextSlot`: `inert` lo saca del tab y del árbol de accesibilidad mientras no hace
          falta, sin sacarlo del DOM. */}
      <KapiEdgeTab
        label="Navegación"
        icon={<PanelLeft size={16} />}
        offset="38%"
        inert={abierta}
        style={{ opacity: abierta ? 0 : 1 }}
        onClick={() => setAbierta(true)}
      />
      <KapiEdgeTab label="Índice" icon={<BookMarked size={16} />} side="end" offset="62%" />
    </DemoPage>
  );
};
