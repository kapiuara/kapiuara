import { useState } from "react";
import {
  KapiButton,
  KapiChecklist,
  KapiCluster,
  KapiDatePicker,
  KapiField,
  KapiGrid,
  KapiInput,
  KapiNumberStepper,
  KapiPinInput,
  KapiSelect,
  KapiStack,
  KapiSwitch,
  KapiText,
  KapiTextarea
} from "../../src";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/**
 * `error` es el motivo por el que un campo está mal. Se suma a la pista, no la reemplaza.
 *
 * Esta vista tiene ruta propia en el catálogo a propósito: así la regresión visual la fotografía en
 * claro y en oscuro, y el gate de contraste de axe mira el rojo del error en los dos temas. Metida
 * abajo de otra pantalla no la vería nadie, porque la captura es sólo la primera pantalla.
 */
const PAISES = [
  { value: "uy", label: "Uruguay" },
  { value: "ar", label: "Argentina" }
];
const AREAS = [
  { id: "a", label: "Grado" },
  { id: "b", label: "Posgrado" }
];

export function FieldErrorDemo() {
  const [enviado, setEnviado] = useState(false);
  const faltante = (valor: string) => (enviado && !valor ? "Este dato es obligatorio" : undefined);
  const [nombre, setNombre] = useState("");

  return (
    <DemoPage
      title="Errores de campo"
      subtitle="El motivo por el que un campo está mal: se suma a la pista, lo marca inválido e interrumpe. La librería no valida —el motor lo elige la app—; esto es la presentación del resultado."
    >
      <DemoCard title="Un código centrado">
        <KapiText size="sm" muted>
          <code className="kapi-code">align=&quot;center&quot;</code> centra las cajas de{" "}
          <code className="kapi-code">KapiPinInput</code> en el ancho del campo, para una pantalla de código
          de verificación, sin CSS propio. También está <code className="kapi-code">&quot;end&quot;</code>, y
          la variable <code className="kapi-code">--kapi-pin-justify</code> para fijarlo desde un ancestro.
        </KapiText>
        <KapiPinInput label="Código de verificación" align="center" defaultValue="12" />
      </DemoCard>

      <DemoCard title="El error se suma a la pista">
        <KapiText size="sm" muted>
          Un campo tiene una pista (<code className="kapi-code">help</code>) y, cuando algo está mal, un
          motivo (<code className="kapi-code">error</code>). El motivo se pinta en rojo, lleva ícono e
          interrumpe al lector de pantalla, y la pista SIGUE ahí: «Hasta 50 caracteres» no deja de ser cierto
          porque el campo esté mal, es justo lo que hay que volver a leer para corregirlo.
        </KapiText>
        <KapiGrid min={240} gap={4}>
          <KapiInput label="Sin error" help="Hasta 50 caracteres" defaultValue="Ana Pérez" />
          <KapiInput
            label="Con error"
            help="Hasta 50 caracteres"
            error="Ya existe una persona con ese nombre"
            defaultValue="Ana Pérez"
          />
        </KapiGrid>
      </DemoCard>

      <DemoCard title="En todos los controles con campo propio">
        <KapiGrid min={240} gap={4}>
          <KapiInput label="Texto" error="Falta el nombre" />
          <KapiInput label="Contraseña" type="password" reveal error="Tiene que tener 8 caracteres" />
          <KapiTextarea label="Motivo" error="Cuenta un poco más" />
          <KapiSelect label="País" options={PAISES} error="Elige un país" />
          <KapiNumberStepper label="Cupo" error="Tiene que ser mayor que cero" />
          <KapiDatePicker variant="field" label="Desde" error="La fecha no puede ser pasada" />
          <KapiChecklist label="Áreas" items={AREAS} error="Elige al menos un área" />
          <KapiField label="Cualquier control, por contexto" error="El campo lo marca desde afuera">
            <KapiSwitch label="Recibir avisos" />
          </KapiField>
        </KapiGrid>
      </DemoCard>

      <DemoCard title="Un código en cajas">
        <KapiText size="sm" muted>
          <code className="kapi-code">KapiPinInput</code> nombra cada caja («Dígito 3 de 6») y el grupo
          entero: seis campos seguidos sin nombre se anuncian idénticos en un lector de pantalla. Pegar el
          código funciona desde cualquier caja, y Backspace sobre una vacía retrocede.
        </KapiText>
        <KapiGrid min={260} gap={4}>
          <KapiPinInput
            label="Código de verificación"
            help="Te lo da la app de autenticación"
            defaultValue="1234"
          />
          <KapiPinInput label="Con error" error="El código no es válido" defaultValue="123456" />
          <KapiPinInput label="PIN oculto" mask length={4} defaultValue="12" />
          <KapiPinInput label="Alfanumérico" type="alphanumeric" length={5} defaultValue="AB7" />
        </KapiGrid>
      </DemoCard>

      <DemoCard title="Con un motor de formularios">
        <KapiText size="sm" muted>
          La librería no valida: el motor lo elige la app. Lo único que pide es que le pase el mensaje, que es
          lo que todos entregan. Prueba «Guardar» con el campo vacío.
        </KapiText>
        <KapiStack gap={4}>
          <KapiInput
            label="Nombre"
            help="Como figura en el documento"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            error={faltante(nombre)}
          />
          <KapiCluster gap={3}>
            <KapiButton onClick={() => setEnviado(true)}>Guardar</KapiButton>
            <KapiButton
              variant="tonal"
              onClick={() => {
                setEnviado(false);
                setNombre("");
              }}
            >
              Limpiar
            </KapiButton>
          </KapiCluster>
        </KapiStack>
      </DemoCard>
    </DemoPage>
  );
}
