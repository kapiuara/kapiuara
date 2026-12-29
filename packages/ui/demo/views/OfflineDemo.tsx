import { useState } from "react";
import { KapiOfflineBanner, KapiSwitch, useOnlineStatus } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

export const OfflineDemo = () => {
  const [simulated, setSimulated] = useState(false);
  const { online, since } = useOnlineStatus();
  return (
    <DemoPage
      title="Sin conexión"
      subtitle="useOnlineStatus + KapiOfflineBanner: aviso discreto al perder la conexión y uno breve al volver."
    >
      <SectionTitle>Simular</SectionTitle>
      <div className="kapi-card">
        <div className="kapi-cluster">
          <KapiSwitch
            checked={simulated}
            onChange={(e) => setSimulated(e.target.checked)}
            aria-label="Simular sin conexión"
          />
          <span>Simular sin conexión (prop forceOffline)</span>
        </div>
        <p className="kapi-muted">También responde a la red real: prueba el modo offline de las DevTools.</p>
      </div>

      <SectionTitle>useOnlineStatus()</SectionTitle>
      <div className="kapi-card">
        <code>
          online: {String(online)} · since: {since === null ? "null" : new Date(since).toLocaleTimeString()}
        </code>
      </div>

      <KapiOfflineBanner forceOffline={simulated} />
    </DemoPage>
  );
};
