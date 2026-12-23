import { KapiMailPreview } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const HTML = `<!DOCTYPE html>
<html><head><style>
  .box { max-width: 560px; margin: 0 auto; padding: 24px; font: 16px/1.5 Arial, sans-serif; color: #333; }
  .button { display: inline-block; padding: 12px 20px; border-radius: 6px; background: #1f6f54; color: #fff; text-decoration: none; }
  .cols td { width: 50%; padding: 12px; background: #f1f5f3; }
  @media (max-width: 480px) { .cols td { display: block; width: auto; margin-bottom: 8px; } }
</style></head>
<body style="margin:0;background:#ffffff">
  <div class="box">
    <img src="https://imagenes.example/logo.png" alt="Tienda del Puerto" width="140" height="32">
    <h1 style="font-size:24px">Tu pedido está listo</h1>
    <p>Hola Ana, ya puedes retirar el pedido <strong>1042</strong>.</p>
    <table class="cols" width="100%" cellspacing="8"><tr>
      <td><strong>Dónde</strong><br>Depósito central</td>
      <td><strong>Hasta</strong><br>30 de diciembre</td>
    </tr></table>
    <p><a class="button" href="https://tienda.example/pedidos/1042">Ver el pedido</a></p>
    <p style="font-size:13px;color:#666">¿No lo esperabas? <a href="https://tienda.example/ayuda">Escríbenos</a>.</p>
  </div>
</body></html>`;
const OWN_DARK = `<style>
  body { margin: 0; padding: 24px; font: 16px/1.5 Arial, sans-serif; background: #fff; color: #222; }
  @media (prefers-color-scheme: dark) { body { background: #14202b; color: #dbe7f0; } }
</style><h2>Resumen del mes</h2><p>Tres pedidos entregados y uno en camino.</p>`;
const TEXT = `Tu pedido está listo

Hola Ana, ya puedes retirar el pedido 1042.
Dónde: Depósito central
Hasta: 30 de diciembre`;
const SENDER = "Tienda del Puerto <avisos@tienda.example>";

export const MailPreviewDemo = () => (
  <DemoPage
    title="Vista previa de un correo"
    subtitle="El HTML va aislado: sin scripts, sin enlaces activos y sin imágenes remotas hasta que se piden."
  >
    <DemoCard title="Con su versión en texto">
      <KapiMailPreview subject="Tu pedido está listo" sender={SENDER} html={HTML} text={TEXT} />
    </DemoCard>
    <DemoCard title="En el celular, oscuro simulado">
      <KapiMailPreview
        subject="Tu pedido está listo"
        sender={SENDER}
        html={HTML}
        defaultDevice="phone"
        defaultScheme="dark"
      />
    </DemoCard>
    <DemoCard title="Con su propio modo oscuro">
      <KapiMailPreview subject="Resumen del mes" sender={SENDER} html={OWN_DARK} defaultScheme="dark" />
    </DemoCard>
    <DemoCard title="Cargando">
      <KapiMailPreview subject="Tu pedido está listo" sender={SENDER} loading />
    </DemoCard>
    <DemoCard title="Vacío">
      <KapiMailPreview subject="" sender={SENDER} />
    </DemoCard>
  </DemoPage>
);
