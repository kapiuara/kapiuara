import { useState, type SubmitEvent } from "react";
import { KapiButton, KapiInput, kapiToast } from "@kapiuara/ui";
// TODO(ensamblado): cuando overlays/index.ts exporte KapiCanvasForm, importarlo desde "@kapiuara/ui".
import { KapiToastContainer } from "../../src/components/feedback/KapiToastContainer";
import { KapiCanvasForm } from "../../src/components/overlays/KapiCanvasForm";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const SAVE_DELAY_MS = 900;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export const CanvasFormDemo = () => {
  const [open, setOpen] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");

  const save = async (event: SubmitEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    await wait(SAVE_DELAY_MS);
    if (failNext) throw new Error("Falla simulada");
    kapiToast.success(`Guardado: ${String(data.get("nombre"))}`);
    setNombre("");
    setEmail("");
    setOpen(false);
  };

  return (
    <DemoPage
      title="Formulario en offcanvas"
      subtitle="KapiCanvasForm: un form dentro de un panel lateral con footer fijo y envío asíncrono."
    >
      <KapiToastContainer />
      <DemoCard title="Alta con guardado asíncrono">
        <p className="demo-doc">
          Guardar simula una llamada de {SAVE_DELAY_MS} ms. Mientras tanto el footer queda deshabilitado, el
          botón muestra el spinner y el panel no se puede cerrar. Al terminar, el padre cierra y avisa con un
          toast. También se envía con Enter desde un campo.
        </p>
        <div className="kapi-cluster">
          <KapiButton tone="primary" onClick={() => setOpen(true)}>
            Nueva persona
          </KapiButton>
          <KapiButton
            tone={failNext ? "danger" : "neutral"}
            variant={failNext ? "tonal" : "solid"}
            onClick={() => setFailNext((f) => !f)}
            aria-pressed={failNext}
          >
            {failNext ? "El próximo guardado falla" : "El próximo guardado funciona"}
          </KapiButton>
        </div>
      </DemoCard>

      <KapiCanvasForm
        open={open}
        onClose={() => setOpen(false)}
        title="Nueva persona"
        subtitle="Completa los datos y guarda"
        width={460}
        onSubmit={save}
        onError={() => kapiToast.danger("No se pudo guardar. Prueba de nuevo.")}
      >
        <KapiInput
          label="Nombre"
          name="nombre"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ana Pérez"
        />
        <KapiInput
          label="Email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ana@ejemplo.com"
          help="Usamos este correo para las notificaciones."
        />
      </KapiCanvasForm>
    </DemoPage>
  );
};
