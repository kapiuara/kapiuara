import {
  KAPI_ACCENTS,
  KapiAccentPicker,
  KapiAnchor,
  KapiAppBar,
  KapiBox,
  KapiButton,
  KapiCluster,
  KapiNav,
  KapiRail,
  KapiRoot,
  KapiText,
  type KapiAccentName,
  type KapiAccentSetting,
  type KapiRailAccent,
  type KapiTheme
} from "@kapiuara/ui";
import { BookOpen, CalendarDays, Users } from "lucide-react";
import { INSTITUCION_DEMO } from "../marco/institucion";
import { SISTEMAS } from "../marco/sistemas";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const ACENTOS = Object.keys(KAPI_ACCENTS) as KapiAccentName[];

const ACENTO_POR_ESQUEMA: KapiAccentSetting = { light: "#0b2545", dark: "#f2b705" };
const ESQUEMAS: KapiTheme[] = ["light", "dark"];
const ROLES: KapiAccentSetting = { action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" };
const SECCIONES = [
  { id: "inicio", label: "Inicio", href: "#" },
  { id: "tramites", label: "Trámites", href: "#" },
  { id: "ayuda", label: "Ayuda", href: "#" }
];

const FORMAS_DEL_RAIL: KapiRailAccent[] = ["none", "stripe", "tonal"];
const SECCIONES_RAIL = [
  { id: "catalogo", label: "Catálogo", icon: <BookOpen size={21} /> },
  { id: "agenda", label: "Agenda", icon: <CalendarDays size={21} /> },
  { id: "socios", label: "Socios", icon: <Users size={21} />, pinned: "end" as const }
];

const Escudo = () => <span className="demo-marco__escudo" aria-hidden="true" />;

export const MarcoInstitucionalDemo = () => (
  <DemoPage
    title="Marco institucional"
    subtitle="Lo común de la institución (estructura, tipografía, radios, neutros, barra superior y lugar del escudo) y lo propio de cada sistema: su color y la navegación que le resulte cómoda."
  >
    <DemoCard title="Cinco sistemas, un marco">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        La raíz lleva <code className="kapi-code">institution</code> (un preset que escribe la app: acá, una
        universidad inventada) y el color del sistema en <code className="kapi-code">accent</code>. Cada uno
        arma el marco con las piezas que necesita: todas son opcionales. Se abren a pantalla completa, porque
        la barra inferior y el cajón miran el ancho de la ventana.
      </p>
      <ul style={{ margin: 0, paddingInlineStart: "var(--kapi-space-10)" }}>
        {SISTEMAS.map((s) => (
          <li key={s.id} style={{ marginBottom: "var(--kapi-space-4)" }}>
            <KapiAnchor href={`?marco=${s.id}`} underline="always">
              {s.nombre}
            </KapiAnchor>{" "}
            · <code className="kapi-code">accent=&quot;{s.accent}&quot;</code> — {s.resumen}
          </li>
        ))}
      </ul>
    </DemoCard>

    <DemoCard title="Doce colores para elegir">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        <code className="kapi-code">KAPI_ACCENTS</code>: tonos bien separados entre sí, validados en claro y
        oscuro. Cada uno se ajusta por esquema hasta leerse con AA sobre el fondo y la tarjeta, y de él salen
        el hover, el tinte, el borde y la tinta encima. También acepta cualquier color propio.
      </p>
      <div className="demo-marco__muestras">
        {ACENTOS.map((accent) => (
          <KapiRoot
            key={accent}
            institution={INSTITUCION_DEMO}
            accent={accent}
            className="demo-marco__muestra"
          >
            <KapiAppBar brand={<Escudo />} title={accent} accent="stripe" compact={false} />
          </KapiRoot>
        ))}
      </div>
    </DemoCard>

    <DemoCard title="El color en el rail">
      <KapiText muted>
        Un sistema sin barra superior lleva su color en el rail, con las mismas formas:{" "}
        <code className="kapi-code">accent=&quot;stripe&quot;</code> dibuja una franja en el borde y{" "}
        <code className="kapi-code">accent=&quot;tonal&quot;</code> tiñe el fondo. En el celular el rail es la
        barra inferior y la franja va arriba.
      </KapiText>
      <div className="demo-marco__muestras">
        {ESQUEMAS.flatMap((theme) =>
          FORMAS_DEL_RAIL.map((forma) => (
            <KapiRoot
              key={`${theme}-${forma}`}
              institution={INSTITUCION_DEMO}
              accent="green"
              theme={theme}
              className="demo-marco__muestra"
            >
              <KapiRail
                aria-label={`Rail ${forma} · ${theme}`}
                brand="B"
                items={SECCIONES_RAIL}
                activeId="catalogo"
                accent={forma}
              />
            </KapiRoot>
          ))
        )}
      </div>
    </DemoCard>

    <DemoCard title="Un color por esquema">
      <KapiText muted>
        <code className="kapi-code">
          accent=&#123;&#123; light: &quot;#0b2545&quot;, dark: &quot;#f2b705&quot; &#125;&#125;
        </code>
        : azul en claro y dorado en oscuro, cuando la marca no usa el mismo color en los dos. Cada uno se
        ajusta igual hasta leerse con AA; un solo color sigue valiendo para los dos.
      </KapiText>
      <div className="demo-marco__muestras">
        {ESQUEMAS.map((theme) => (
          <KapiRoot
            key={theme}
            institution={INSTITUCION_DEMO}
            accent={ACENTO_POR_ESQUEMA}
            theme={theme}
            className="demo-marco__muestra"
          >
            <KapiAppBar
              brand={<Escudo />}
              title={theme === "light" ? "Claro" : "Oscuro"}
              accent="stripe"
              compact={false}
            />
            <KapiBox pad="md">
              <KapiCluster>
                <KapiButton tone="primary">Guardar</KapiButton>
                <KapiAnchor href="#">Ver detalle</KapiAnchor>
              </KapiCluster>
            </KapiBox>
          </KapiRoot>
        ))}
      </div>
    </DemoCard>

    <DemoCard title="Color de acción y color de marca">
      <KapiText muted>
        <code className="kapi-code">
          accent=&#123;&#123; action: &#123; light: &quot;#0b2545&quot;, dark: &quot;#f2b705&quot; &#125;,
          mark: &quot;#f2b705&quot; &#125;&#125;
        </code>
        : la acción (botones, enlaces, texto del activo) se ajusta a AA; la marca (la franja y los indicadores
        del activo) va tal cual. Un indicador necesita 3:1 contra la página: el dorado sobre blanco da 1,8:1,
        así que en claro el subrayado queda en el color de acción y sólo la franja es dorada; en oscuro llega
        y el subrayado también es dorado.
      </KapiText>
      <div className="demo-marco__muestras">
        {ESQUEMAS.map((theme) => (
          <KapiRoot
            key={theme}
            institution={INSTITUCION_DEMO}
            accent={ROLES}
            theme={theme}
            className="demo-marco__muestra"
          >
            <KapiAppBar
              brand={<Escudo />}
              title={theme === "light" ? "Claro" : "Oscuro"}
              accent="stripe"
              compact={false}
            />
            <KapiBox pad="md">
              <KapiNav aria-label={`Secciones · ${theme}`} items={SECCIONES} activeId="tramites" />
            </KapiBox>
          </KapiRoot>
        ))}
      </div>
    </DemoCard>

    <DemoCard title="El color de cada persona">
      <KapiText muted>
        <code className="kapi-code">KapiAccentPicker</code> deja que cada persona elija su color: el del
        sistema, uno de los doce o uno propio. Ocupa el lugar del <code className="kapi-code">accent</code>{" "}
        del sistema, así que también tiñe el fondo y se ajusta a AA. Se guarda en el{" "}
        <code className="kapi-code">storageNamespace</code> de la raíz: con el id del usuario en el namespace,
        cada persona tiene el suyo.
      </KapiText>
      <KapiRoot accent="indigo" storageNamespace="demo-color-persona" className="demo-marco__muestra">
        <KapiBox pad="md">
          <KapiAccentPicker />
        </KapiBox>
        <KapiBox pad="md">
          <KapiCluster>
            <KapiButton tone="primary">Guardar</KapiButton>
            <KapiAnchor href="#">Ver detalle</KapiAnchor>
          </KapiCluster>
        </KapiBox>
      </KapiRoot>
    </DemoCard>
  </DemoPage>
);
