import { useState } from "react";
import { CapyOfflineBanner, CapySwitch, useOnlineStatus } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

export const OfflineDemo = () => {
  const [simulated, setSimulated] = useState(false);
  const { online, since } = useOnlineStatus();
  return (
    <DemoPage
      title="Sin conexión"
      subtitle="useOnlineStatus + CapyOfflineBanner: aviso discreto al perder la conexión y uno breve al volver."
    >
      <SectionTitle>Simular</SectionTitle>
      <div className="capy-card">
        <div className="capy-cluster">
          <CapySwitch
            checked={simulated}
            onChange={(e) => setSimulated(e.target.checked)}
            aria-label="Simular sin conexión"
          />
          <span>Simular sin conexión (prop forceOffline)</span>
        </div>
        <p className="capy-muted">También responde a la red real: probá el modo offline de las DevTools.</p>
      </div>

      <SectionTitle>useOnlineStatus()</SectionTitle>
      <div className="capy-card">
        <code>
          online: {String(online)} · since: {since === null ? "null" : new Date(since).toLocaleTimeString()}
        </code>
      </div>

      <CapyOfflineBanner forceOffline={simulated} />
    </DemoPage>
  );
};
