import { useState } from "react";
import { Bell, FileText, GraduationCap, Home, Inbox, Send, Settings, Users } from "lucide-react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiCommandPalette, type KapiCommandGroup } from "../../src/components/overlays/KapiCommandPalette";
import { KapiShortcutsHelp } from "../../src/components/overlays/KapiShortcutsHelp";
import { kapiToast } from "../../src/components/feedback/toastStore";
import { useHotkey } from "../../src/hooks/useHotkey";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const run = (name: string) => () => kapiToast.info(`Ejecutaste: ${name}`);

const GROUPS: KapiCommandGroup[] = [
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
        label: "Participantes",
        icon: <Users size={16} />,
        keywords: ["estudiantes"],
        onSelect: run("Participantes")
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
    // Más resultados de los que entran en la paleta: la lista scrollea y muestra la señal de «sigue más abajo».
    id: "directory",
    label: "Directorio",
    commands: Array.from({ length: 24 }, (_, i) => ({
      id: `person-${i + 1}`,
      label: `Persona ${String(i + 1).padStart(2, "0")}`,
      icon: <Users size={16} />,
      onSelect: run(`Persona ${i + 1}`)
    }))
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
  const [ayuda, setAyuda] = useState(false);
  useHotkey("mod+k", () => setOpen((o) => !o), {
    description: "Abrir la paleta de comandos",
    group: "Navegación"
  });
  useHotkey("?", () => setAyuda((a) => !a), { description: "Ver esta ayuda", group: "Navegación" });

  return (
    <DemoPage
      title="Paleta de comandos"
      subtitle="Buscar o ir a… con Ctrl/Cmd+K: resultados agrupados y navegación con teclado."
    >
      <DemoCard title="Probala">
        <KapiButton onClick={() => setOpen(true)}>Abrir paleta (Ctrl+K)</KapiButton>
        <p className="kapi-pagehead__sub">
          La paleta es presentacional: la app le pasa sólo los comandos que el usuario puede ver.
        </p>
      </DemoCard>
      <DemoCard title="Ayuda de atajos (?)">
        <KapiButton onClick={() => setAyuda(true)}>Ver atajos</KapiButton>
        <p className="kapi-muted">
          <code className="kapi-code">KapiShortcutsHelp</code> lista lo que registró{" "}
          <code className="kapi-code">useHotkey</code> con una <code className="kapi-code">description</code>.
          La lista se arma sola y sigue al estado: un atajo apagado deja de listarse, porque prometería una
          tecla que no hace nada.
        </p>
      </DemoCard>

      <KapiCommandPalette open={open} onClose={() => setOpen(false)} groups={GROUPS} />
      <KapiShortcutsHelp open={ayuda} onClose={() => setAyuda(false)} />
    </DemoPage>
  );
};

export default CommandPaletteDemo;
