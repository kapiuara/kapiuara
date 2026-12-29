import { KapiAnnotation } from "../../src/components/display/KapiAnnotation";
import { kapiToast } from "../../src/components/feedback/toastStore";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

export const AnnotationDemo = () => (
  <DemoPage
    title="Término anotado"
    subtitle="KapiAnnotation: texto resaltado que muestra más info al pasar el mouse o enfocar con teclado."
  >
    <DemoCard title="En un párrafo">
      <p style={{ maxWidth: 640, lineHeight: 1.7 }}>
        Para completar tu{" "}
        <KapiAnnotation info="Documento que acredita la finalización de un trámite.">
          constancia
        </KapiAnnotation>{" "}
        de participante regular, verifica que tu{" "}
        <KapiAnnotation info="Cuota vencida: regulariza el pago." tone="warning">
          cuota
        </KapiAnnotation>{" "}
        esté al día. El{" "}
        <KapiAnnotation
          info="Plan de estudios vigente"
          popover={{
            title: "Plan de estudios",
            body: "Define las asignaturas, correlatividades y créditos de tu especialidad. Se identifica por año de ingreso."
          }}
          tone="info"
        >
          plan vigente
        </KapiAnnotation>{" "}
        se consulta en el portal, o puedes{" "}
        <KapiAnnotation
          info="Abre el detalle del trámite"
          onClick={() => kapiToast.info("Abriendo detalle del trámite")}
        >
          ver el detalle
        </KapiAnnotation>
        .
      </p>
    </DemoCard>

    <DemoCard title="Hint simple vs. popover interactivo">
      <p style={{ maxWidth: 640, lineHeight: 1.7 }}>
        Hint efímero (default, no se puede entrar):{" "}
        <KapiAnnotation
          info="Se cierra al salir del término."
          popover={{ title: "Hint", body: "Sólo lectura; desaparece al sacar el mouse." }}
        >
          CUIL
        </KapiAnnotation>
        . Popover interactivo (puedes entrar y copiar):{" "}
        <KapiAnnotation
          interactive
          tone="info"
          info="Código de trámite"
          popover={{
            title: "Código de trámite",
            body: "EXP-2026-000123 — selecciona y copia este texto sin que el popover se cierre."
          }}
        >
          código de trámite
        </KapiAnnotation>
        .
      </p>
    </DemoCard>

    <DemoCard title="Variantes de subrayado y tono">
      <p style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <KapiAnnotation info="Punteado (default)">dotted</KapiAnnotation>
        <KapiAnnotation info="Sólido" underline="solid">
          solid
        </KapiAnnotation>
        <KapiAnnotation info="Sin subrayado, sólo resaltado al hover" underline="none">
          none
        </KapiAnnotation>
        <KapiAnnotation info="Tono primary" tone="primary">
          primary
        </KapiAnnotation>
        <KapiAnnotation info="Tono info" tone="info">
          info
        </KapiAnnotation>
        <KapiAnnotation info="Tono warning" tone="warning">
          warning
        </KapiAnnotation>
        <KapiAnnotation info="Tono neutral" tone="neutral">
          neutral
        </KapiAnnotation>
      </p>
    </DemoCard>
  </DemoPage>
);

export default AnnotationDemo;
