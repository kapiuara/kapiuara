import { DemoPage } from "./DemoPage";

export const LayoutDemo = () => (
  <DemoPage title="Shell composable" subtitle="Rail y panel contextual son piezas opcionales de CapyShell.">
    <div className="capy-card demo-doc">
      <p>
        <b>Con rail</b>: <code>{"<CapyShell rail={<CapyRail …/>} panel={<CapyContextSlot …/>}>"}</code>
      </p>
      <p>
        <b>Sin rail</b>: <code>{"<CapyShell panel={<CapyContextSlot …/>}>"}</code> o directamente{" "}
        <code>{"<CapyShell>"}</code> con tu propia navegación dentro del contenido.
      </p>
      <p>
        Usá el interruptor “Rail” del panel izquierdo para alternar acá mismo. Ver README.md para el detalle.
      </p>
      <p>En móvil (&lt; 768px) el rail pasa a barra inferior y el panel a drawer.</p>
    </div>
  </DemoPage>
);
