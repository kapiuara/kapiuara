import { useState } from "react";
import { KapiuaraOfflineBanner, KapiuaraSwitch, useOnlineStatus } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="kapiuara-subtitle">{children}</h2>
);

export const OfflineDemo = () => {
  const [simulated, setSimulated] = useState(false);
  const { online, since } = useOnlineStatus();
  return (
    <DemoPage
      title="Sin conexión"
      subtitle="useOnlineStatus + KapiuaraOfflineBanner: aviso discreto al perder la conexión y uno breve al volver."
    >
      <SectionTitle>Simular</SectionTitle>
      <div className="kapiuara-card">
        <div className="kapiuara-cluster">
          <KapiuaraSwitch
            checked={simulated}
            onChange={(e) => setSimulated(e.target.checked)}
            aria-label="Simular sin conexión"
          />
          <span>Simular sin conexión (prop forceOffline)</span>
        </div>
        <p className="kapiuara-muted">
          También responde a la red real: probá el modo offline de las DevTools.
        </p>
      </div>

      <SectionTitle>useOnlineStatus()</SectionTitle>
      <div className="kapiuara-card">
        <code>
          online: {String(online)} · since: {since === null ? "null" : new Date(since).toLocaleTimeString()}
        </code>
      </div>

      <KapiuaraOfflineBanner forceOffline={simulated} />
    </DemoPage>
  );
};
