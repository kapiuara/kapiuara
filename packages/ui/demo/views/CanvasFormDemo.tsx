import { useState, type FormEvent } from "react";
import { CapyButton, CapyInput, capyToast } from "@capy/ui";
// TODO(ensamblado): cuando overlays/index.ts exporte CapyCanvasForm, importarlo desde "@capy/ui".
import { CapyToastContainer } from "../../src/components/feedback/CapyToastContainer";
import { CapyCanvasForm } from "../../src/components/overlays/CapyCanvasForm";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const SAVE_DELAY_MS = 900;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export const CanvasFormDemo = () => {
  const [open, setOpen] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");

  const save = async (event: FormEvent<HTMLFormElement>) => {
    const data = new FormData(event.currentTarget);
    await wait(SAVE_DELAY_MS);
    if (failNext) throw new Error("Falla simulada");
    capyToast.success(`Guardado: ${String(data.get("nombre"))}`);
    setNombre("");
    setEmail("");
    setOpen(false);
  };

  return (
    <DemoPage
      title="Formulario en offcanvas"
      subtitle="CapyCanvasForm: un form dentro de un panel lateral con footer fijo y envío asíncrono."
    >
      <CapyToastContainer />
      <DemoCard title="Alta con guardado asíncrono">
        <p className="demo-doc">
          Guardar simula una llamada de {SAVE_DELAY_MS} ms. Mientras tanto el footer queda deshabilitado, el
          botón muestra el spinner y el panel no se puede cerrar. Al terminar, el padre cierra y avisa con un
          toast. También se envía con Enter desde un campo.
        </p>
        <div className="capy-cluster">
          <CapyButton variant="primary" onClick={() => setOpen(true)}>
            Nueva persona
          </CapyButton>
          <CapyButton
            variant={failNext ? "tonal-danger" : "default"}
            onClick={() => setFailNext((f) => !f)}
            aria-pressed={failNext}
          >
            {failNext ? "El próximo guardado falla" : "El próximo guardado funciona"}
          </CapyButton>
        </div>
      </DemoCard>

      <CapyCanvasForm
        open={open}
        onClose={() => setOpen(false)}
        title="Nueva persona"
        subtitle="Completá los datos y guardá"
        width={460}
        onSubmit={save}
        onError={() => capyToast.error("No se pudo guardar. Probá de nuevo.")}
      >
        <CapyInput
          label="Nombre"
          name="nombre"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ana Pérez"
        />
        <CapyInput
          label="Email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ana@ejemplo.com"
          help="Usamos este correo para las notificaciones."
        />
      </CapyCanvasForm>
    </DemoPage>
  );
};
