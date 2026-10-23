import { useState, type FormEvent } from "react";
import { KapiuaraButton, KapiuaraInput, kapiuaraToast } from "@kapiuara/ui";
// TODO(ensamblado): cuando overlays/index.ts exporte KapiuaraCanvasForm, importarlo desde "@kapiuara/ui".
import { KapiuaraToastContainer } from "../../src/components/feedback/KapiuaraToastContainer";
import { KapiuaraCanvasForm } from "../../src/components/overlays/KapiuaraCanvasForm";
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
    kapiuaraToast.success(`Guardado: ${String(data.get("nombre"))}`);
    setNombre("");
    setEmail("");
    setOpen(false);
  };

  return (
    <DemoPage
      title="Formulario en offcanvas"
      subtitle="KapiuaraCanvasForm: un form dentro de un panel lateral con footer fijo y envío asíncrono."
    >
      <KapiuaraToastContainer />
      <DemoCard title="Alta con guardado asíncrono">
        <p className="demo-doc">
          Guardar simula una llamada de {SAVE_DELAY_MS} ms. Mientras tanto el footer queda deshabilitado, el
          botón muestra el spinner y el panel no se puede cerrar. Al terminar, el padre cierra y avisa con un
          toast. También se envía con Enter desde un campo.
        </p>
        <div className="kapiuara-cluster">
          <KapiuaraButton variant="primary" onClick={() => setOpen(true)}>
            Nueva persona
          </KapiuaraButton>
          <KapiuaraButton
            variant={failNext ? "tonal-danger" : "default"}
            onClick={() => setFailNext((f) => !f)}
            aria-pressed={failNext}
          >
            {failNext ? "El próximo guardado falla" : "El próximo guardado funciona"}
          </KapiuaraButton>
        </div>
      </DemoCard>

      <KapiuaraCanvasForm
        open={open}
        onClose={() => setOpen(false)}
        title="Nueva persona"
        subtitle="Completá los datos y guardá"
        width={460}
        onSubmit={save}
        onError={() => kapiuaraToast.error("No se pudo guardar. Probá de nuevo.")}
      >
        <KapiuaraInput
          label="Nombre"
          name="nombre"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ana Pérez"
        />
        <KapiuaraInput
          label="Email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ana@ejemplo.com"
          help="Usamos este correo para las notificaciones."
        />
      </KapiuaraCanvasForm>
    </DemoPage>
  );
};
