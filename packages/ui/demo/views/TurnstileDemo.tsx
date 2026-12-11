import { useRef, useState } from "react";
import { KapiButton, KapiTurnstile, type KapiTurnstileHandle } from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import { installTurnstileStub } from "./turnstileStub";

// The demo (and the visual tests) cannot reach Cloudflare, so it draws a stand-in for the widget.
installTurnstileStub();

export const TurnstileDemo = () => {
  const [token, setToken] = useState<string | null>(null);
  const [sends, setSends] = useState(0);
  const handle = useRef<KapiTurnstileHandle>(null);

  return (
    <DemoPage
      title="Verificación (Turnstile)"
      subtitle="KapiTurnstile: el CAPTCHA de Cloudflare en modo Managed, con reintento y aviso de vencimiento."
    >
      <DemoCard title="Formulario">
        <KapiTurnstile
          siteKey="1x00000000000000000000AA"
          action="login"
          handleRef={handle}
          resetKey={sends}
          onToken={setToken}
          onExpire={() => setToken(null)}
        />
        <div className="kapi-cluster" style={{ marginTop: 12 }}>
          <KapiButton
            tone="primary"
            disabled={token === null}
            onClick={() => {
              // A token is single-use: after sending it, ask for a new one.
              setSends((n) => n + 1);
              setToken(null);
            }}
          >
            Enviar
          </KapiButton>
          <KapiButton
            variant="outline"
            onClick={() => {
              handle.current?.reset();
              setToken(null);
            }}
          >
            Reiniciar
          </KapiButton>
        </div>
        <p className="kapi-muted">{token === null ? "Sin token todavía." : `Token recibido: ${token}`}</p>
        <p className="kapi-muted">
          Acá el widget es una simulación: en una app real carga el de Cloudflare (la CSP tiene que permitir{" "}
          <code className="kapi-code">script-src</code> y <code className="kapi-code">frame-src</code> para{" "}
          <code className="kapi-code">https://challenges.cloudflare.com</code>) y tu servidor valida el token
          con Cloudflare.
        </p>
      </DemoCard>
    </DemoPage>
  );
};
