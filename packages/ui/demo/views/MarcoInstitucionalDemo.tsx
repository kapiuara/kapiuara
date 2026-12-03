import {
  KAPI_ACCENTS,
  KapiAnchor,
  KapiAppBar,
  KapiButton,
  KapiRoot,
  type KapiAccentName
} from "@kapiuara/ui";
import { INSTITUCION_DEMO } from "../marco/institucion";
import { SISTEMAS } from "../marco/sistemas";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const ACENTOS = Object.keys(KAPI_ACCENTS) as KapiAccentName[];

const Escudo = () => <span className="demo-marco__escudo" aria-hidden="true" />;

export const MarcoInstitucionalDemo = () => (
  <DemoPage
    title="Marco institucional"
    subtitle="Lo común de la institución (estructura, tipografía, radios, neutros, barra superior y lugar del escudo) y lo propio de cada sistema: su color y la navegación que le resulte cómoda."
  >
    <DemoCard title="Cuatro sistemas, un marco">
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
            <div style={{ padding: "var(--kapi-space-6)" }}>
              <KapiButton size="sm">Acción</KapiButton>
            </div>
          </KapiRoot>
        ))}
      </div>
    </DemoCard>
  </DemoPage>
);
