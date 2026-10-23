import { DemoPage } from "./DemoPage";

export const LayoutDemo = () => (
  <DemoPage
    title="Shell composable"
    subtitle="Rail y panel contextual son piezas opcionales de KapiuaraShell."
  >
    <div className="kapiuara-card demo-doc">
      <p>
        <b>Con rail</b>:{" "}
        <code>{"<KapiuaraShell rail={<KapiuaraRail …/>} panel={<KapiuaraContextSlot …/>}>"}</code>
      </p>
      <p>
        <b>Sin rail</b>: <code>{"<KapiuaraShell panel={<KapiuaraContextSlot …/>}>"}</code> o directamente{" "}
        <code>{"<KapiuaraShell>"}</code> con tu propia navegación dentro del contenido.
      </p>
      <p>
        Usá el interruptor “Rail” del panel izquierdo para alternar acá mismo. Ver README.md para el detalle.
      </p>
      <p>En móvil (&lt; 768px) el rail pasa a barra inferior y el panel a drawer.</p>
    </div>
  </DemoPage>
);
