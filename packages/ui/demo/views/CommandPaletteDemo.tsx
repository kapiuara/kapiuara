import { useState } from "react";
import { Bell, FileText, GraduationCap, Home, Inbox, Send, Settings, Users } from "lucide-react";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyCommandPalette, type CapyCommandGroup } from "../../src/components/overlays/CapyCommandPalette";
import { capyToast } from "../../src/components/feedback/toastStore";
import { useHotkey } from "../../src/hooks/useHotkey";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const run = (name: string) => () => capyToast.info(`Ejecutaste: ${name}`);

const GROUPS: CapyCommandGroup[] = [
  {
    id: "go",
    label: "IR A",
    commands: [
      {
        id: "home",
        label: "Inicio",
        icon: <Home size={16} />,
        keywords: ["home", "principal"],
        onSelect: run("Inicio")
      },
      { id: "settings", label: "Configuración", icon: <Settings size={16} />, onSelect: run("Configuración") }
    ]
  },
  {
    id: "modules",
    label: "Módulos",
    commands: [
      {
        id: "students",
        label: "Alumnos",
        icon: <Users size={16} />,
        keywords: ["estudiantes"],
        onSelect: run("Alumnos")
      },
      { id: "courses", label: "Cursos", icon: <GraduationCap size={16} />, onSelect: run("Cursos") },
      {
        id: "docs",
        label: "Trámites",
        icon: <FileText size={16} />,
        trailing: "Nuevo",
        onSelect: run("Trámites")
      }
    ]
  },
  {
    id: "inboxes",
    label: "Bandejas",
    commands: [
      {
        id: "inbox",
        label: "Bandeja de entrada",
        icon: <Inbox size={16} />,
        trailing: "12",
        onSelect: run("Bandeja de entrada")
      },
      { id: "sent", label: "Enviados", icon: <Send size={16} />, onSelect: run("Enviados") },
      { id: "alerts", label: "Alertas", icon: <Bell size={16} />, disabled: true, onSelect: run("Alertas") }
    ]
  }
];

export const CommandPaletteDemo = () => {
  const [open, setOpen] = useState(false);
  useHotkey("mod+k", () => setOpen((o) => !o));

  return (
    <DemoPage
      title="Paleta de comandos"
      subtitle="Buscar o ir a… con Ctrl/Cmd+K: resultados agrupados y navegación con teclado."
    >
      <DemoCard title="Probala">
        <CapyButton onClick={() => setOpen(true)}>Abrir paleta (Ctrl+K)</CapyButton>
        <p className="capy-pagehead__sub">
          La paleta es presentacional: la app le pasa sólo los comandos que el usuario puede ver.
        </p>
      </DemoCard>
      <CapyCommandPalette open={open} onClose={() => setOpen(false)} groups={GROUPS} />
    </DemoPage>
  );
};

export default CommandPaletteDemo;
