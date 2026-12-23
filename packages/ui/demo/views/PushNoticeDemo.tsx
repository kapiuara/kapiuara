import { useEffect, useRef, useState } from "react";
import { KapiPushNotice, KapiStack, type KapiPushNoticeStatus } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/** Simula lo que hace la app: pedir el permiso, esperar y contar el resultado. */
const Simulated = () => {
  const [status, setStatus] = useState<KapiPushNoticeStatus>("off");
  const [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const go = (next: KapiPushNoticeStatus) => {
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      setStatus(next);
    }, 1200);
  };
  return (
    <KapiPushNotice
      status={status}
      loading={loading}
      onActivate={() => go("on")}
      onDeactivate={() => go("off")}
    />
  );
};

const nothing = () => {};

export const PushNoticeDemo = () => (
  <DemoPage
    title="Notificaciones push"
    subtitle="El estado en este navegador y la acción que corresponde. El permiso lo pide la app."
  >
    <DemoCard title="Con su recorrido">
      <Simulated />
    </DemoCard>
    <DemoCard title="Estados">
      <KapiStack gap="md">
        <KapiPushNotice status="off" onActivate={nothing} />
        <KapiPushNotice status="off" loading onActivate={nothing} />
        <KapiPushNotice status="on" onDeactivate={nothing} />
        <KapiPushNotice status="blocked" onRecheck={nothing} />
        <KapiPushNotice status="unsupported" />
        <KapiPushNotice
          status="off"
          error="No se pudo activar: revisa la conexión y prueba otra vez."
          onActivate={nothing}
        />
      </KapiStack>
    </DemoCard>
    <DemoCard title="Con los pasos de un navegador">
      <KapiPushNotice
        status="blocked"
        unblockHelp={
          <ol>
            <li>Toca el ícono a la izquierda de la dirección.</li>
            <li>En «Notificaciones», elige «Permitir».</li>
            <li>Vuelve a cargar la página.</li>
          </ol>
        }
      />
    </DemoCard>
  </DemoPage>
);
