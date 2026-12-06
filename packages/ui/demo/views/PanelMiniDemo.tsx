import { KapiContextSlot } from "../../src/components/layout/KapiContextSlot";
import {
  KapiContextPanel,
  KapiContextSections,
  type KapiContextPanelSection
} from "../../src/components/navigation/KapiContextPanel";
import { MiniNavItem as KapiMiniNavItem } from "../../src/components/navigation/MiniNavItem";
import { KapiMiniNav } from "../../src/components/navigation/KapiMiniNav";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/*
 * El panel PLEGADO en modo mini, y es la primera captura que tiene.
 *
 * Esta ruta existe por un hueco medido, no por completitud: el modo mini no aparecia en ninguna
 * baseline, y por ahi se colaron DOS defectos que llegaron a un consumidor antes que a nadie aca.
 * Uno le ponia `display: none` al contenido propio de la app, que es justo lo que `useKapiPanelMini`
 * le pide dibujar (0.24.2). El otro dejaba el item activo identico al inactivo, porque su fondo lo
 * dibuja el indicador deslizante de la lista y un item suelto no lo tiene (0.25.0).
 *
 * Los dos son invisibles para los tests DOM —jsdom no aplica CSS— y para el resto del catalogo,
 * donde el unico panel que se fotografia esta desplegado. Es ruta propia y no una tarjeta mas
 * abajo de otra a proposito: la captura es la PRIMERA PANTALLA, asi que una tarjeta bajo el fold
 * no mueve ninguna baseline y el gate pasaria en verde sin haber visto nunca esto.
 */
const SECCIONES: KapiContextPanelSection[] = [
  {
    id: "gente",
    label: "Personas",
    items: [
      { id: "list", label: "Listado" },
      { id: "equipos", label: "Equipos", badge: 3 },
      { id: "altas", label: "Altas pendientes" }
    ]
  },
  {
    id: "config",
    label: "Configuración",
    items: [
      { id: "roles", label: "Roles" },
      { id: "auditoria", label: "Auditoría" }
    ]
  }
];

export const PanelMiniDemo = () => (
  <DemoPage
    title="Panel plegado (mini)"
    subtitle="La tira de 60px: iniciales con tooltip, el activo relleno y el aviso en la esquina."
  >
    <DemoCard title='KapiContextPanel con collapsedMode="mini"'>
      <p>
        Plegado, cada ítem queda en su inicial (o su ícono) y el nombre sigue en el DOM para los lectores de
        pantalla. El activo se <strong>rellena</strong>: sin eso quedaba igual que el resto, porque el fondo
        del activo lo dibuja el indicador deslizante de la lista.
      </p>
      <div className="demo-split demo-split--ctx">
        <KapiContextPanel
          aria-label="Panel contextual plegado en mini"
          title="Personas"
          sections={SECCIONES}
          activeId="equipos"
          collapsedMode="mini"
          defaultCollapsed
        />
        <div className="demo-split__main">Contenido principal</div>
      </div>
    </DemoCard>

    <DemoCard title='collapsedMode="hidden": plegado deja sólo el botón'>
      <p>
        <code>mini</code> es el modo por defecto, así un panel plegado nunca queda vacío. Si la pantalla
        necesita todo el ancho, <code>collapsedMode="hidden"</code> deja sólo el botón de desplegar y saca el
        interior del orden de tabulación.
      </p>
      <div className="demo-split demo-split--ctx">
        <KapiContextSlot title="Personas" collapsedMode="hidden" defaultOpen={false}>
          <KapiContextSections sections={SECCIONES} activeId="equipos" />
        </KapiContextSlot>
        <div className="demo-split__main">Contenido principal</div>
      </div>
    </DemoCard>

    <DemoCard title="KapiMiniNav con KapiMiniNavItem">
      <p>
        La tira propia, para cuando la app la dibuja con <code>useKapiPanelMini</code>:{" "}
        <code>KapiMiniNav</code> pone cada ítem en su <code>{"<li>"}</code> y la deja a la vista en el modo
        mini.
      </p>
      <KapiMiniNav className="demo-mininav" aria-label="Unidades">
        <KapiMiniNavItem label="Desarrollo" />
        <KapiMiniNavItem label="Sistemas" active />
        <KapiMiniNavItem label="Convenios" badge={2} />
      </KapiMiniNav>
    </DemoCard>
  </DemoPage>
);
