import { CapyAnnotation } from "../../src/components/display/CapyAnnotation";
import { capyToast } from "../../src/components/feedback/toastStore";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

export const AnnotationDemo = () => (
  <DemoPage
    title="Término anotado"
    subtitle="CapyAnnotation: texto resaltado que muestra más info al pasar el mouse o enfocar con teclado."
  >
    <DemoCard title="En un párrafo">
      <p style={{ maxWidth: 640, lineHeight: 1.7 }}>
        Para completar tu{" "}
        <CapyAnnotation info="Documento que acredita la finalización de un trámite.">
          constancia
        </CapyAnnotation>{" "}
        de alumno regular, verificá que tu{" "}
        <CapyAnnotation info="Matrícula vencida: regularizá el pago." tone="warning">
          matrícula
        </CapyAnnotation>{" "}
        esté al día. El{" "}
        <CapyAnnotation
          info="Plan de estudios vigente"
          popover={{
            title: "Plan de estudios",
            body: "Define las asignaturas, correlatividades y créditos de tu carrera. Se identifica por año de ingreso."
          }}
          tone="info"
        >
          plan vigente
        </CapyAnnotation>{" "}
        se consulta en el portal, o podés{" "}
        <CapyAnnotation
          info="Abre el detalle del trámite"
          onClick={() => capyToast.info("Abriendo detalle del trámite")}
        >
          ver el detalle
        </CapyAnnotation>
        .
      </p>
    </DemoCard>

    <DemoCard title="Variantes de subrayado y tono">
      <p style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <CapyAnnotation info="Punteado (default)">dotted</CapyAnnotation>
        <CapyAnnotation info="Sólido" underline="solid">
          solid
        </CapyAnnotation>
        <CapyAnnotation info="Sin subrayado, sólo resaltado al hover" underline="none">
          none
        </CapyAnnotation>
        <CapyAnnotation info="Tono primary" tone="primary">
          primary
        </CapyAnnotation>
        <CapyAnnotation info="Tono info" tone="info">
          info
        </CapyAnnotation>
        <CapyAnnotation info="Tono warning" tone="warning">
          warning
        </CapyAnnotation>
        <CapyAnnotation info="Tono neutral" tone="neutral">
          neutral
        </CapyAnnotation>
      </p>
    </DemoCard>
  </DemoPage>
);

export default AnnotationDemo;
