import { KapiuaraAnnotation } from "../../src/components/display/KapiuaraAnnotation";
import { kapiuaraToast } from "../../src/components/feedback/toastStore";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

export const AnnotationDemo = () => (
  <DemoPage
    title="Término anotado"
    subtitle="KapiuaraAnnotation: texto resaltado que muestra más info al pasar el mouse o enfocar con teclado."
  >
    <DemoCard title="En un párrafo">
      <p style={{ maxWidth: 640, lineHeight: 1.7 }}>
        Para completar tu{" "}
        <KapiuaraAnnotation info="Documento que acredita la finalización de un trámite.">
          constancia
        </KapiuaraAnnotation>{" "}
        de alumno regular, verificá que tu{" "}
        <KapiuaraAnnotation info="Matrícula vencida: regularizá el pago." tone="warning">
          matrícula
        </KapiuaraAnnotation>{" "}
        esté al día. El{" "}
        <KapiuaraAnnotation
          info="Plan de estudios vigente"
          popover={{
            title: "Plan de estudios",
            body: "Define las asignaturas, correlatividades y créditos de tu carrera. Se identifica por año de ingreso."
          }}
          tone="info"
        >
          plan vigente
        </KapiuaraAnnotation>{" "}
        se consulta en el portal, o podés{" "}
        <KapiuaraAnnotation
          info="Abre el detalle del trámite"
          onClick={() => kapiuaraToast.info("Abriendo detalle del trámite")}
        >
          ver el detalle
        </KapiuaraAnnotation>
        .
      </p>
    </DemoCard>

    <DemoCard title="Hint simple vs. popover interactivo">
      <p style={{ maxWidth: 640, lineHeight: 1.7 }}>
        Hint efímero (default, no se puede entrar):{" "}
        <KapiuaraAnnotation
          info="Se cierra al salir del término."
          popover={{ title: "Hint", body: "Sólo lectura; desaparece al sacar el mouse." }}
        >
          CUIL
        </KapiuaraAnnotation>
        . Popover interactivo (podés entrar y copiar):{" "}
        <KapiuaraAnnotation
          interactive
          tone="info"
          info="Código de trámite"
          popover={{
            title: "Código de trámite",
            body: "UCU-2026-000123 — seleccioná y copiá este texto sin que el popover se cierre."
          }}
        >
          código de trámite
        </KapiuaraAnnotation>
        .
      </p>
    </DemoCard>

    <DemoCard title="Variantes de subrayado y tono">
      <p style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <KapiuaraAnnotation info="Punteado (default)">dotted</KapiuaraAnnotation>
        <KapiuaraAnnotation info="Sólido" underline="solid">
          solid
        </KapiuaraAnnotation>
        <KapiuaraAnnotation info="Sin subrayado, sólo resaltado al hover" underline="none">
          none
        </KapiuaraAnnotation>
        <KapiuaraAnnotation info="Tono primary" tone="primary">
          primary
        </KapiuaraAnnotation>
        <KapiuaraAnnotation info="Tono info" tone="info">
          info
        </KapiuaraAnnotation>
        <KapiuaraAnnotation info="Tono warning" tone="warning">
          warning
        </KapiuaraAnnotation>
        <KapiuaraAnnotation info="Tono neutral" tone="neutral">
          neutral
        </KapiuaraAnnotation>
      </p>
    </DemoCard>
  </DemoPage>
);

export default AnnotationDemo;
