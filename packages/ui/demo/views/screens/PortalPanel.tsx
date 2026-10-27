import { useState, type ReactNode } from "react";
import { Building2, Clock, GraduationCap, Inbox, ListChecks, TriangleAlert } from "lucide-react";
import {
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { bucketCount } from "../mock/portal";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

const iconProps = { size: 15, strokeWidth: 2 } as const;

/** Panel contextual del portal: vistas de "Mi trabajo" + módulos. */
export const PortalPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const [active, setActive] = useState("toca");
  const item = (id: string, label: string, icon: ReactNode, n?: number, tone?: "warning" | "danger") => (
    <KapiPanelItem
      key={id}
      active={active === id}
      onClick={() => setActive(id)}
      icon={icon}
      {...(n !== undefined && { badge: n, badgeLabel: `${n} ${label.toLowerCase()}` })}
      {...(tone !== undefined && { badgeTone: tone })}
    >
      {label}
    </KapiPanelItem>
  );

  return (
    // Plegado queda como tira de íconos con tooltip y avisos (en vez de desaparecer).
    <KapiContextSlot title="Mi trabajo" collapsedMode="mini">
      <KapiPanelList>
        {item("toca", "Te toca a ti", <Inbox {...iconProps} />, bucketCount("toca"), "warning")}
        {item("curso", "En curso", <Clock {...iconProps} />, 80)}
        {item("demorados", "Demorados", <TriangleAlert {...iconProps} />, 41, "danger")}
        {item("todos", "Todos mis trámites", <ListChecks {...iconProps} />)}
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiPanelLabel>Por módulo</KapiPanelLabel>
      <KapiPanelList>
        {item("academico", "Académico", <GraduationCap {...iconProps} />, 94)}
        {item("administrativo", "Administrativo", <Building2 {...iconProps} />, 6)}
      </KapiPanelList>
      <div className="scr-ctx__toggle">{ctx.demoChrome}</div>
    </KapiContextSlot>
  );
};
