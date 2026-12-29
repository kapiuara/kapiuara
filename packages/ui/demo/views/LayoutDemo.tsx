import { DemoPage } from "./DemoPage";

export const LayoutDemo = () => (
  <DemoPage title="Shell composable" subtitle="Rail y panel contextual son piezas opcionales de KapiShell.">
    <div className="kapi-card demo-doc">
      <p>
        <b>Con rail</b>: <code>{"<KapiShell rail={<KapiRail …/>} panel={<KapiContextSlot …/>}>"}</code>
      </p>
      <p>
        <b>Sin rail</b>: <code>{"<KapiShell panel={<KapiContextSlot …/>}>"}</code> o directamente{" "}
        <code>{"<KapiShell>"}</code> con tu propia navegación dentro del contenido.
      </p>
      <p>
        Usa el interruptor «Barra de áreas» del panel izquierdo para alternar acá mismo. Ver README.md para el
        detalle.
      </p>
      <p>
        <b>Panel derecho</b>: <code>{'<KapiShell panelRight={<KapiContextSlot side="right" …/>}>'}</code>. Usa
        el interruptor “Panel derecho” del panel izquierdo para montarlo acá mismo.
      </p>
      <p>
        En móvil (&lt; 768px) el rail pasa a barra inferior —hasta 4 destinos y «Más» con el resto (
        <code>bottomBarMax</code>), con el activo siempre a la vista— y el panel a drawer.
      </p>
    </div>
  </DemoPage>
);
