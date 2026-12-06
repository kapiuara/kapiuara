import { useState, type ReactNode } from "react";
import {
  Calendar,
  FileText,
  FolderOpen,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  StickyNote,
  Sun
} from "lucide-react";
import {
  KapiAccountButton,
  KapiAppBar,
  KapiAppFrame,
  KapiAppLauncher,
  KapiBreadcrumb,
  KapiButton,
  KapiInput,
  KapiSearchTrigger,
  KapiNav,
  useKapiTheme,
  type KapiAppLauncherItem
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

const SECCIONES = [
  { id: "inicio", label: "Inicio" },
  { id: "bandeja", label: "Bandeja" },
  { id: "informes", label: "Informes" }
] as const;

type SeccionId = (typeof SECCIONES)[number]["id"];

const APPS: KapiAppLauncherItem[] = [
  { id: "correo", label: "Correo", icon: <Mail size={24} /> },
  { id: "agenda", label: "Agenda", icon: <Calendar size={24} />, description: "Turnos y eventos" },
  { id: "archivos", label: "Archivos", icon: <FolderOpen size={24} /> },
  { id: "documentos", label: "Documentos", icon: <FileText size={24} /> },
  { id: "notas", label: "Notas", icon: <StickyNote size={24} />, unavailable: true },
  { id: "chat", label: "Chat", icon: <MessageSquare size={24} />, disabled: true }
];

const USUARIO = { name: "Ana Pérez", email: "ana@ejemplo.com", role: "Coordinación" };

/** El logo de ejemplo: un rombo con el color primario. La marca real la pone cada producto. */
const Logo = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="4" y="4" width="20" height="20" rx="5" transform="rotate(45 14 14)" fill="var(--kapi-primary)" />
  </svg>
);

/** El marco va en una caja de alto fijo para que se vea entero en el catálogo. */
const Caja = ({ children }: { children: ReactNode }) => (
  <div
    style={{
      height: 320,
      border: "1px solid var(--kapi-line)",
      borderRadius: "var(--kapi-radius)",
      overflow: "hidden"
    }}
  >
    {children}
  </div>
);

const TemaBoton = () => {
  const { theme, setPreference } = useKapiTheme();
  const oscuro = theme === "dark";
  return (
    <KapiButton
      variant="ghost"
      tone="neutral"
      iconOnly
      icon={oscuro ? <Sun size={20} /> : <Moon size={20} />}
      aria-label={oscuro ? "Usar tema claro" : "Usar tema oscuro"}
      onClick={() => setPreference(oscuro ? "light" : "dark")}
    />
  );
};

const Barra = ({ compact }: { compact?: boolean }) => {
  const [seccion, setSeccion] = useState<SeccionId>("inicio");
  const [elegida, setElegida] = useState<string | null>(null);
  return (
    <KapiAppFrame
      contentAs="section"
      contentLabel={compact ? "Contenido compacto" : "Contenido"}
      header={
        <KapiAppBar
          {...(compact ? { compact: true } : {})}
          leading={
            compact ? (
              <KapiButton
                variant="ghost"
                tone="neutral"
                iconOnly
                icon={<Menu size={20} />}
                aria-label="Abrir menú"
              />
            ) : undefined
          }
          brand={<Logo />}
          title="Mi producto"
          brandHref="#"
          nav={
            <KapiNav
              aria-label={compact ? "Secciones (compacta)" : "Secciones"}
              items={SECCIONES}
              activeId={seccion}
              onSelect={setSeccion}
            />
          }
          actions={
            <>
              <KapiAppLauncher items={APPS} currentId="correo" onSelect={setElegida} />
              <TemaBoton />
            </>
          }
          account={
            <KapiAccountButton
              user={USUARIO}
              {...(compact ? { compact: true } : {})}
              menu={{ hideBuiltins: ["notifications", "theme"], onLogout: () => setElegida("salir") }}
            />
          }
        />
      }
    >
      <h2 style={{ marginTop: 0 }}>{SECCIONES.find((s) => s.id === seccion)?.label}</h2>
      <p className="kapi-muted">
        {elegida
          ? `Última elección del lanzador: ${elegida}.`
          : "Abre el lanzador de apps para cambiar de producto."}
      </p>
    </KapiAppFrame>
  );
};

export const AppBarDemo = () => (
  <DemoPage
    title="Cabecera de app"
    subtitle="La misma cabecera en todos los productos de la familia: marca a la izquierda, navegación y, a la derecha, herramientas y cuenta. Cambia el color; el alto, los espacios y la línea salen de los tokens."
  >
    <DemoCard title="Búsqueda, migas centradas y título corto">
      <KapiAppBar
        title="Digesto normativo"
        shortTitle="Digesto"
        nav={<KapiBreadcrumb items={[{ label: "Gestión", href: "#" }, { label: "Normas" }]} />}
        navAlign="center"
        search={<KapiInput type="search" aria-label="Buscar normas" placeholder="Buscar normas" />}
      />
      <KapiAppBar
        compact
        title="Digesto normativo"
        shortTitle="Digesto"
        search={<KapiSearchTrigger label="Buscar normas" shortcut="Ctrl K" aria-keyshortcuts="Control+K" />}
      />
    </DemoCard>
    <DemoCard title="Completa, dentro de KapiAppFrame">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        `KapiNav` adentro de la barra toma su alto y deja su línea: la barra del activo cae sobre el borde de
        abajo de la cabecera. El lanzador abre la grilla de apps (flechas para recorrerla) y la cuenta abre su
        menú anclado al botón.
      </p>
      <Caja>
        <Barra />
      </Caja>
    </DemoCard>

    <DemoCard title="Compacta (como en el celular)">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        Con `compact` (o en el celular, con el default `&quot;auto&quot;`) el título y la navegación se
        esconden, las herramientas quedan y la cuenta pasa a ser sólo el avatar. `leading` es el lugar del
        botón que abre el panel.
      </p>
      <Caja>
        <Barra compact />
      </Caja>
    </DemoCard>
  </DemoPage>
);
