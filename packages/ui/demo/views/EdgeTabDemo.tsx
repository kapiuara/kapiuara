import { useState } from "react";
import { BookMarked, PanelLeft } from "lucide-react";

import { KapiEdgeTab, KapiContextSlot, KapiPanelItem } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import "./EdgeTabDemo.css";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

export const EdgeTabDemo = () => {
  // Arranca ABIERTO a propósito: con el panel cerrado, el único control que lo abre es el marcador
  // de la izquierda, que es `position: fixed` contra la ventana y queda FUERA del recorte de la
  // captura (`main.kapi-content`). O sea que la sección se veía como un recuadro vacío, tanto en el
  // sello visual como para quien entra de primera. Abierto se ve el panel, y cerrarlo hace aparecer
  // el marcador, que es justamente lo que esta sección explica.
  const [abierta, setAbierta] = useState(true);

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
        {/* El panel va dentro de un marco acotado y rotulado, y no suelto en la tarjeta. Motivo:
            `KapiContextSlot` está pensado para ser HERMANO de `main` dentro de un `KapiShell`, no
            para vivir en una tarjeta; suelto acá, con el panel cerrado la tarjeta quedaba con un
            vacío de más de 200px que se leía como un defecto. Encuadrarlo deja claro qué es ese
            espacio: el lugar donde viviría el panel en una aplicación de verdad. */}
        <div className="kapi-edgetab-demo__marco">
          <span className="kapi-muted kapi-edgetab-demo__rotulo">Área del panel en la aplicación</span>
          <KapiContextSlot open={abierta} onOpenChange={setAbierta} collapsedMode="none" title="Navegación">
            <KapiPanelItem>Introducción</KapiPanelItem>
            <KapiPanelItem>Instalación</KapiPanelItem>
            <KapiPanelItem>Componentes</KapiPanelItem>
          </KapiContextSlot>
        </div>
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
