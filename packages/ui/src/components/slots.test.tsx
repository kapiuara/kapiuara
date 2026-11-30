import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../hooks/useMediaQuery";
import { axe } from "../test/axe";
import { setMediaMatches } from "../test/matchMedia";
import { renderKapi } from "../test/renderKapi";
import { KapiPageHeader } from "./layout/KapiPageHeader";
import { KapiCodeBlock } from "./display/KapiCodeBlock";
import { KapiDiff } from "./display/KapiDiff";
import { KapiHighlight } from "./display/KapiHighlight";
import { KapiToc } from "./navigation/KapiToc";
import { KapiCard } from "./layout/KapiCard";
import { KapiContextSlot } from "./layout/KapiContextSlot";
import { KapiRail } from "./layout/KapiRail";
import { KapiShell } from "./layout/KapiShell";
import { KapiModal } from "./overlays/KapiModal";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiTable } from "./data/KapiTable";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiCountdown } from "./feedback/KapiCountdown";
import { KapiEmpty } from "./feedback/KapiEmpty";
import { KapiAvatarGroup } from "./display/KapiAvatarGroup";
import { KapiMessageBubble } from "./chat/KapiMessageBubble";
import { KapiComposer } from "./chat/KapiComposer";
import { KapiChatDivider } from "./chat/KapiChatDivider";
import { KapiChatList } from "./chat/KapiChatList";
import { KapiChatThread } from "./chat/KapiChatThread";
import { KapiTypingIndicator } from "./chat/KapiTypingIndicator";
import { KapiBarChart } from "./data/KapiBarChart";
import { KapiLineChart } from "./data/KapiLineChart";
import { KapiScatterChart } from "./data/KapiScatterChart";
import { KapiSparkline } from "./data/KapiSparkline";
import { KapiHeatmap } from "./data/KapiHeatmap";
import { KapiToastContainer } from "./feedback/KapiToastContainer";
import { kapiToast, toastStore } from "./feedback/toastStore";
import { KapiFab } from "./feedback/KapiFab";
import { KapiProgress } from "./feedback/KapiProgress";
import { KapiTour } from "./feedback/KapiTour";
import { KapiBulkBar } from "./feedback/KapiBulkBar";
import { KapiOfflineBanner } from "./feedback/KapiOfflineBanner";
import { KapiUnsavedBar } from "./feedback/KapiUnsavedBar";
import { KapiShortcutsHelp } from "./overlays/KapiShortcutsHelp";
import { KapiCommandPalette } from "./overlays/KapiCommandPalette";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { KapiViewport } from "./overlays/KapiViewport";
import { KapiImageViewer } from "./overlays/KapiImageViewer";
import { KapiLoading } from "./overlays/KapiLoading";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiShapeSheet } from "./overlays/KapiShapeSheet";
import { KapiOffcanvas } from "./overlays/KapiOffcanvas";
import { KapiSplitModal } from "./overlays/KapiSplitModal";
import { KapiInput } from "./inputs/KapiInput";
import { KapiSwitch } from "./inputs/KapiSwitch";
import { KapiCheckCard } from "./inputs/KapiCheckCard";
import { KapiChecklist } from "./inputs/KapiChecklist";
import { KapiRating } from "./inputs/KapiRating";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiPinInput } from "./inputs/KapiPinInput";
import { KapiNumberStepper } from "./inputs/KapiNumberStepper";
import { KapiTagInput } from "./inputs/KapiTagInput";
import { KapiSearchChip } from "./inputs/KapiSearchChip";
import { KapiFileUpload } from "./inputs/KapiFileUpload";
import { KapiFacetedSearch } from "./inputs/KapiFacetedSearch";
import { KapiCalendar } from "./inputs/KapiCalendar";
import { KapiDatePicker } from "./inputs/KapiDatePicker";
import { KapiDateRangePicker } from "./inputs/KapiDateRangePicker";
import { hotkeyRegistry } from "../hooks/hotkeyRegistry";
import { KAPI_SLOTS, type KapiClassNames, type KapiSlotComponent } from "./slotCatalog";
import { slotName } from "./slotsLogic";

/*
 * El DOM real del override por partes. `slotCoverage.test.ts` mira el código; esto mira lo que se
 * dibuja: por cada componente con partes declaradas, se le pasa un `classNames` con una marca por
 * parte y se exige que CADA parte aparezca en el DOM con su `data-slot` estable, su clase interna (el
 * contrato viejo) y la marca del consumidor. Una parte declarada que el componente no dibuja, o que
 * dibuja sin `data-slot`, o que ignora `classNames`, falla acá nombrando componente y parte.
 */

type Marks<C extends KapiSlotComponent> = KapiClassNames<C>;

const marks = <C extends KapiSlotComponent>(component: C): Marks<C> =>
  Object.fromEntries(
    Object.keys(KAPI_SLOTS[component]).map((part) => [part, `x-${component}-${part}`])
  ) as Marks<C>;

const aCelular = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

const rows = [
  { id: "1", name: "Ana" },
  { id: "2", name: "Beto" }
];
const columns = [{ key: "name" as const, label: "Nombre" }];
const options = [
  {
    label: "Letras",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" }
    ]
  },
  { label: "Números", options: [{ value: "1", label: "Uno" }] }
];

// El registro de atajos es un singleton de módulo y `KapiShortcutsHelp` dibuja sus partes sólo si
// hay al menos un atajo con descripción: sin esto, su fixture no tendría ninguna fila que medir.
hotkeyRegistry.register({ combo: "mod+k", description: "Buscar", group: "Navegación" });

// El store de toasts es global al módulo: lo que deja un fixture lo vería el siguiente test.
afterEach(() => act(() => toastStore.getSnapshot().forEach((t) => toastStore.remove(t.id))));

const BAR_CATS = ["Ene", "Feb", "Mar"];
const BAR_SERIES = [
  { id: "a", label: "Norte", values: [3, 5, 4] },
  { id: "b", label: "Sur", values: [2, 4, 6] }
];
const SCATTER_SERIES = [
  {
    id: "a",
    label: "Grupo A",
    points: [
      { x: 1, y: 2 },
      { x: 2, y: 4 }
    ]
  },
  {
    id: "b",
    label: "Grupo B",
    points: [
      { x: 3, y: 1 },
      { x: 4, y: 3 }
    ]
  }
];
const HEAT_ROWS = ["Lun", "Mar"];
const HEAT_COLS = ["AM", "PM"];
const HEAT_VALUES = [
  [1, 5],
  [3, 9]
];

type Fixture = {
  /** Cada render aporta un subconjunto de las partes; la unión tiene que dar todas. */
  renders: Array<{
    ui: ReactElement;
    after?: (r: ReturnType<typeof renderKapi>) => Promise<void> | void;
    /**
     * Motivo por el que este render no pasa por axe. Es una EXCEPCIÓN con nombre y apellido, no un atajo: el
     * render muestra un estado que ya tiene una violación propia del componente (no de las partes), y es la
     * única forma de dibujar esa parte.
     */
    skipAxe?: string;
  }>;
};

const FIXTURES: { [C in KapiSlotComponent]: (m: Marks<C>) => Fixture } = {
  alert: (m) => ({
    // `onClose` dibuja el botón de cerrar; sin él esa parte no existe.
    renders: [
      {
        ui: (
          <KapiAlert title="Atención" onClose={() => {}} classNames={m}>
            Revisá los datos
          </KapiAlert>
        )
      }
    ]
  }),
  avatarGroup: (m) => ({
    // Más ítems que `max`, que es lo único que dibuja el "+N".
    renders: [
      {
        ui: (
          <KapiAvatarGroup
            max={2}
            items={[{ name: "Ana" }, { name: "Beto" }, { name: "Cris" }, { name: "Dani" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  countdown: (m) => ({
    // Fecha lejana y fija: con el plazo vencido el componente esconde el prefijo.
    renders: [{ ui: <KapiCountdown to="2099-01-01T00:00:00.000Z" prefix="Cierra en" classNames={m} /> }]
  }),
  empty: (m) => ({
    renders: [
      {
        ui: (
          <KapiEmpty
            icon={<span>•</span>}
            title="Sin resultados"
            description="Probá con otro filtro"
            action={<button type="button">Limpiar</button>}
            classNames={m}
          />
        )
      }
    ]
  }),
  messageBubble: (m) => ({
    // Saliente con hora y estado (autor sólo se dibuja en entrantes): dos renders cubren todas las partes.
    renders: [
      {
        ui: (
          <KapiMessageBubble author="Ana" reply="Cita" media={<span>img</span>} time="10:42" classNames={m}>
            Hola
          </KapiMessageBubble>
        )
      },
      {
        ui: (
          <KapiMessageBubble outgoing time="10:43" status="read" classNames={m}>
            Chau
          </KapiMessageBubble>
        )
      }
    ]
  }),
  composer: (m) => ({
    // `leading` dibuja el `side`; sin él esa parte no existe.
    renders: [{ ui: <KapiComposer onSubmit={() => {}} leading={<span>+</span>} classNames={m} /> }]
  }),
  chatDivider: (m) => ({ renders: [{ ui: <KapiChatDivider classNames={m}>Hoy</KapiChatDivider> }] }),
  chatList: (m) => ({
    renders: [
      {
        ui: (
          <KapiChatList
            items={[{ id: "a", name: "Ana", preview: "Hola", time: "10:42" }]}
            activeId="a"
            classNames={m}
          />
        )
      }
    ]
  }),
  chatThread: (m) => ({
    // La píldora sólo existe con el hilo despegado del fondo y mensajes sin ver. jsdom no calcula
    // layout (el hilo siempre está "al fondo"), así que se simulan las métricas a mano y se vuelve a
    // renderizar, igual que `KapiChatThread.test.tsx`.
    renders: [
      {
        ui: <KapiChatThread classNames={m}>x</KapiChatThread>,
        after: ({ container, rerender }) => {
          const scroll = container.querySelector<HTMLElement>('[data-slot="chatThread-scroll"]')!;
          for (const [key, value] of Object.entries({ scrollTop: 0, scrollHeight: 1000, clientHeight: 200 }))
            Object.defineProperty(scroll, key, { configurable: true, writable: true, value });
          rerender(
            <KapiChatThread classNames={m} unseen={3}>
              x
            </KapiChatThread>
          );
        }
      }
    ]
  }),
  typingIndicator: (m) => ({
    renders: [{ ui: <KapiTypingIndicator names={["Ana"]} classNames={m} /> }]
  }),
  barChart: (m) => ({
    // Tres renders porque las partes viven en estados distintos: el gráfico con dos series (la
    // leyenda sólo existe con más de una), la vista de tabla y el estado vacío.
    renders: [
      { ui: <KapiBarChart title="Ventas" categories={BAR_CATS} series={BAR_SERIES} classNames={m} /> },
      {
        ui: (
          <KapiBarChart
            title="Ventas"
            categories={BAR_CATS}
            series={BAR_SERIES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiBarChart title="Ventas" categories={[]} series={[]} classNames={m} /> }
    ]
  }),
  lineChart: (m) => ({
    // El área sólo se dibuja con UNA serie y la etiqueta del extremo sólo con varias: son dos
    // gráficos distintos. Más la tabla y el vacío, como en las barras.
    renders: [
      {
        ui: (
          <KapiLineChart
            title="Tendencia"
            categories={BAR_CATS}
            series={BAR_SERIES.slice(0, 1)}
            area
            classNames={m}
          />
        )
      },
      { ui: <KapiLineChart title="Tendencia" categories={BAR_CATS} series={BAR_SERIES} classNames={m} /> },
      {
        ui: (
          <KapiLineChart
            title="Tendencia"
            categories={BAR_CATS}
            series={BAR_SERIES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiLineChart title="Tendencia" categories={[]} series={[]} classNames={m} /> }
    ]
  }),
  scatterChart: (m) => ({
    renders: [
      { ui: <KapiScatterChart title="Dispersión" series={SCATTER_SERIES} classNames={m} /> },
      {
        ui: <KapiScatterChart title="Dispersión" series={SCATTER_SERIES} defaultView="table" classNames={m} />
      },
      { ui: <KapiScatterChart title="Dispersión" series={[]} classNames={m} /> }
    ]
  }),
  sparkline: (m) => ({
    // `area` dibuja el relleno; `last` (por defecto) el punto final.
    renders: [{ ui: <KapiSparkline values={[3, 5, 4, 8]} area classNames={m} /> }]
  }),
  heatmap: (m) => ({
    renders: [
      {
        ui: (
          <KapiHeatmap
            title="Actividad"
            rows={HEAT_ROWS}
            columns={HEAT_COLS}
            values={HEAT_VALUES}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiHeatmap
            title="Actividad"
            rows={HEAT_ROWS}
            columns={HEAT_COLS}
            values={HEAT_VALUES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiHeatmap title="Actividad" rows={[]} columns={[]} values={[]} classNames={m} /> }
    ]
  }),
  toast: (m) => ({
    // El store es global: se vacía antes y después. Hace falta uno `danger` (va al grupo `urgent`) y
    // otro con descripción y acción (las dos partes opcionales); el resto sale de cualquier aviso.
    renders: [
      {
        ui: <KapiToastContainer classNames={m} />,
        after: () => {
          act(() => {
            kapiToast.show({
              tone: "danger",
              title: "Falló",
              description: "Reintentá",
              action: { label: "Reintentar", onClick: () => {} },
              duration: Infinity
            });
            kapiToast.show({ tone: "success", title: "Guardado", duration: Infinity });
          });
        }
      }
    ]
  }),
  fab: (m) => ({
    // Un solo render con dos FAB: el speed-dial (acciones) y el que abre un panel con título. Van juntos
    // y no en dos renders porque `KapiFab` portalea a la PRIMERA raíz `.kapi` del documento: un segundo
    // render dibujaría el suyo en el contenedor del primero y el scope de este no lo vería.
    renders: [
      {
        ui: (
          <>
            <KapiFab
              defaultOpen
              label="Acciones"
              actions={[{ label: "Nuevo", icon: <span>+</span> }]}
              classNames={m}
            />
            <KapiFab
              defaultOpen
              label="Herramientas"
              panel={<span>Contenido</span>}
              panelTitle="Herramientas"
              classNames={m}
            />
          </>
        )
      }
    ]
  }),
  progress: (m) => ({
    // Barra y anillo dibujan partes distintas; `label` y `showValue` abren `head`/`value`/`center`.
    renders: [
      { ui: <KapiProgress value={40} label="Avance" showValue classNames={m} /> },
      { ui: <KapiProgress variant="circle" value={40} label="Avance" showValue classNames={m} /> }
    ]
  }),
  tour: (m) => ({
    // El paso apunta a un elemento que tiene que existir: sin él el tour se cierra solo.
    renders: [
      {
        ui: (
          <>
            <button type="button" id="slots-tour-target">
              Objetivo
            </button>
            <KapiTour
              open
              onClose={() => {}}
              steps={[
                { element: "#slots-tour-target", title: "Paso uno", description: "Acá" },
                { element: "#slots-tour-target", title: "Paso dos", description: "Y acá" }
              ]}
              classNames={m}
            />
          </>
        )
      }
    ]
  }),
  bulkBar: (m) => ({
    renders: [
      {
        ui: (
          <KapiBulkBar count={2} onClear={() => {}} classNames={m}>
            <button type="button">Eliminar</button>
          </KapiBulkBar>
        )
      }
    ]
  }),
  offlineBanner: (m) => ({
    renders: [{ ui: <KapiOfflineBanner forceOffline classNames={m} /> }]
  }),
  unsavedBar: (m) => ({
    renders: [{ ui: <KapiUnsavedBar count={3} onDiscard={() => {}} onSave={() => {}} classNames={m} /> }]
  }),
  shortcutsHelp: (m) => ({
    // La lista sale del registro de atajos, que es un singleton de módulo: se da de alta uno al
    // cargar el archivo (ver arriba) para que haya una fila que medir.
    renders: [{ ui: <KapiShortcutsHelp open onClose={() => {}} mac={false} classNames={m} /> }]
  }),
  commandPalette: (m) => ({
    // Con comandos salen `group`, `groupLabel`, `item` y sus tres contenidos; sin grupos sale `empty`.
    // Van juntas en UN render: la paleta portalea a la PRIMERA raíz `.kapi` del documento, y un segundo
    // `renderKapi` dibujaría la suya en el contenedor del primero.
    renders: [
      {
        ui: (
          <>
            <KapiCommandPalette
              open
              onClose={() => {}}
              groups={[
                {
                  id: "ir",
                  label: "Ir a",
                  commands: [
                    {
                      id: "inicio",
                      label: "Inicio",
                      icon: <span>i</span>,
                      trailing: <span>G I</span>,
                      onSelect: () => {}
                    }
                  ]
                }
              ]}
              classNames={m}
            />
            <KapiCommandPalette open onClose={() => {}} groups={[]} classNames={m} />
          </>
        )
      }
    ]
  }),
  confirm: (m) => ({
    // `error` es la única parte que depende de una prop: sin él el aviso no se dibuja.
    renders: [
      {
        ui: (
          <KapiConfirm
            open
            title="¿Seguro?"
            message="Detalle"
            error="No se pudo"
            onConfirm={() => {}}
            onClose={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  viewport: (m) => ({
    renders: [
      {
        ui: (
          <KapiViewport contentWidth={100} contentHeight={100} classNames={m}>
            <span>Plano</span>
          </KapiViewport>
        )
      }
    ]
  }),
  imageViewer: (m) => ({
    // Con dos imágenes salen `count`, `prev` y `next`; la primera trae pie.
    renders: [
      {
        ui: (
          <KapiImageViewer
            open
            onClose={() => {}}
            images={[
              { src: "a.png", alt: "Primera", caption: "Pie", width: 100, height: 100 },
              { src: "b.png", alt: "Segunda", width: 100, height: 100 }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  loading: (m) => ({
    renders: [{ ui: <KapiLoading open message="Procesando" classNames={m} /> }]
  }),
  menuButton: (m) => ({
    renders: [
      {
        ui: (
          <KapiMenuButton label="Acciones" items={[{ label: "Editar", onClick: () => {} }]} classNames={m} />
        )
      }
    ]
  }),
  shapeSheet: (m) => ({
    renders: [
      {
        ui: (
          <KapiShapeSheet title="Nuevo" defaultOpen classNames={m}>
            <button type="button">Dentro</button>
          </KapiShapeSheet>
        )
      }
    ]
  }),
  offcanvas: (m) => ({
    // `resize` pide `resizable`; el acompañante necesita título y `onClose` para dibujar su cabecera
    // completa, además de subtítulo y pie. `side="right"` es el único lado que lo admite junto al resize.
    renders: [
      {
        ui: (
          <KapiOffcanvas
            open
            onClose={() => {}}
            title="Panel"
            subtitle="Sub"
            footer={<span>Pie</span>}
            resizable
            companion={{
              open: true,
              title: "Acompañante",
              subtitle: "Sub acompañante",
              footer: <span>Pie acompañante</span>,
              onClose: () => {},
              children: <span>Contenido</span>
            }}
            classNames={m}
          >
            Cuerpo
          </KapiOffcanvas>
        )
      }
    ]
  }),
  splitModal: (m) => ({
    // Con `aside` abierto salen el panel lateral y su cabecera; `split` y las partes de la tarjeta
    // principal salen de cualquier render.
    renders: [
      {
        ui: (
          <KapiSplitModal
            open
            title="Principal"
            subtitle="Sub"
            footer={<span>Pie</span>}
            onClose={() => {}}
            aside={{
              open: true,
              title: "Lateral",
              footer: <span>Pie lateral</span>,
              onClose: () => {},
              children: <span>Detalle</span>
            }}
            classNames={m}
          >
            Cuerpo
          </KapiSplitModal>
        )
      }
    ]
  }),
  // ── inputs ──────────────────────────────────────────────────────────────────────────────────
  input: (m) => ({
    renders: [
      {
        // Con adornos el input se envuelve en la caja: raíz, control, íconos, prefijo/sufijo, ojo y limpiar.
        ui: (
          <KapiInput
            aria-label="Clave"
            type="password"
            defaultValue="abc"
            startIcon={<span>i</span>}
            endIcon={<span>f</span>}
            prefix="$"
            suffix="kg"
            reveal
            clearable
            classNames={m}
          />
        )
      },
      {
        // Vacío: aparece el atajo (`kbd`), que con valor se oculta.
        ui: <KapiInput aria-label="Buscar" shortcut="/" classNames={m} />
      }
    ]
  }),
  switch: (m) => ({
    // Con `label` el interruptor pasa a un `<span>` interior (`control`); sin él es la propia raíz.
    renders: [{ ui: <KapiSwitch label="Avisarme" classNames={m} /> }]
  }),
  checkCard: (m) => ({
    renders: [
      {
        ui: <KapiCheckCard label="Plan" description="Detalle" checked onChange={() => {}} classNames={m} />
      }
    ]
  }),
  checklist: (m) => ({
    renders: [
      {
        ui: (
          <KapiChecklist
            label="Elige"
            searchable
            selectAll
            defaultValue={["a"]}
            items={[
              { id: "a", label: "Uno", description: "Primero" },
              { id: "b", label: "Dos" }
            ]}
            classNames={m}
          />
        )
      },
      {
        // Sin coincidencias: el aviso `empty`.
        ui: (
          <KapiChecklist
            aria-label="Lista"
            searchable
            defaultQuery="zzz"
            items={[{ id: "a", label: "Uno" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  rating: (m) => ({
    // Media estrella: dibuja contorno (`base`) y relleno (`fill`).
    renders: [{ ui: <KapiRating aria-label="Nota" defaultValue={2.5} allowHalf classNames={m} /> }]
  }),
  segmented: (m) => ({
    renders: [
      {
        ui: (
          <KapiSegmented
            aria-label="Vista"
            variant="both"
            defaultValue="a"
            items={[
              { id: "a", label: "Uno", icon: <span>i</span>, count: 3 },
              { id: "b", label: "Dos" }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  pinInput: (m) => ({
    renders: [{ ui: <KapiPinInput length={4} aria-label="Código" classNames={m} /> }]
  }),
  numberStepper: (m) => ({
    renders: [{ ui: <KapiNumberStepper aria-label="Cantidad" defaultValue={2} classNames={m} /> }]
  }),
  tagInput: (m) => ({
    renders: [
      // Con valores: la lista de etiquetas y cada ítem.
      { ui: <KapiTagInput aria-label="Correos" defaultValue={["ana@x.com"]} classNames={m} /> },
      {
        // Rechazada: el mensaje `error`, que sólo existe cuando se rechazó algo.
        ui: <KapiTagInput aria-label="Códigos" validate={() => "No sirve"} classNames={m} />,
        after: async ({ user, container }) => {
          await user.type(container.querySelector<HTMLElement>('[data-slot="tagInput-input"]')!, "zz{Enter}");
        }
      }
    ]
  }),
  searchChip: (m) => ({
    // Con texto aparece el botón de limpiar.
    renders: [{ ui: <KapiSearchChip defaultValue="abc" classNames={m} /> }]
  }),
  fileUpload: (m) => ({
    renders: [
      {
        // Con un archivo cargado salen la lista, el archivo, su ícono, nombre, tamaño, quitar y la barra.
        ui: <KapiFileUpload progress={() => 40} classNames={m} />,
        after: async ({ user, container }) => {
          await user.upload(
            container.querySelector<HTMLInputElement>('[data-slot="fileUpload-input"]')!,
            new File(["hola"], "acta.txt", { type: "text/plain" })
          );
        }
      }
    ]
  }),
  facetedSearch: (m) => ({
    renders: [
      {
        // Con un chip y «Limpiar todo»; al enfocar el campo se abre el menú con las facetas (`option`, `facet`, `hint`).
        ui: (
          <KapiFacetedSearch
            classNames={m}
            onText={() => {}}
            onClearAll={() => {}}
            chips={[{ key: "estado", label: "Estado", value: "Abierto", onRemove: () => {} }]}
            facets={[
              {
                key: "estado",
                label: "Estado",
                kind: "list",
                options: [{ value: "a", label: "Abierto", count: 3 }],
                apply: () => {}
              },
              { key: "nota", label: "Nota", kind: "text", apply: () => {} }
            ]}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="facetedSearch-input"]')!);
        }
      },
      {
        // Faceta pendiente (`pending`) con sus opciones y el contador (`count`).
        ui: (
          <KapiFacetedSearch
            classNames={m}
            onText={() => {}}
            chips={[]}
            facets={[
              {
                key: "estado",
                label: "Estado",
                kind: "list",
                options: [{ value: "a", label: "Abierto", count: 3 }],
                apply: () => {}
              }
            ]}
          />
        ),
        after: async ({ user, container, baseElement }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="facetedSearch-input"]')!);
          await user.click(baseElement.querySelector<HTMLElement>('[data-slot="facetedSearch-option"]')!);
        }
      },
      {
        // Faceta de fecha pendiente: el selector va dentro de `date`.
        ui: (
          <KapiFacetedSearch
            classNames={m}
            onText={() => {}}
            chips={[]}
            facets={[{ key: "alta", label: "Alta", kind: "date", apply: () => {} }]}
          />
        ),
        after: async ({ user, container, baseElement }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="facetedSearch-input"]')!);
          await user.click(baseElement.querySelector<HTMLElement>('[data-slot="facetedSearch-option"]')!);
        }
      },
      {
        // Sin facetas: el aviso `empty`. El menú queda como `role="listbox"` SIN ningún `option` (sólo el aviso),
        // que axe marca como `aria-required-children`: es del componente, no de las partes, y `empty` no se
        // dibuja de otra forma (carga, error y sin resultados son lo mismo: un listbox sin opciones).
        skipAxe: "listbox sin opciones (aria-required-children) en los tres estados del aviso `empty`",
        ui: <KapiFacetedSearch classNames={m} onText={() => {}} chips={[]} facets={[]} />,
        after: async ({ user, container }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="facetedSearch-input"]')!);
        }
      }
    ]
  }),
  calendar: (m) => ({
    renders: [
      {
        ui: (
          <KapiCalendar
            defaultMonth={new Date(2026, 10, 1)}
            defaultValue={new Date(2026, 10, 10)}
            classNames={m}
          />
        )
      }
    ]
  }),
  datePicker: (m) => ({
    renders: [
      {
        // Fecha y hora abiertas: popup, calendario, pie con sus dos enlaces y las columnas de hora.
        ui: (
          <KapiDatePicker
            mode="datetime"
            chipLabel="Alta"
            defaultValue={new Date(2026, 10, 10, 9, 30)}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="datePicker-toggle"]')!);
        }
      }
    ]
  }),
  dateRangePicker: (m) => ({
    renders: [
      {
        // Con UN día elegido aparecen el pie con el aviso y la fila de «dejar abierto».
        ui: <KapiDateRangePicker chipLabel="Período" classNames={m} />,
        after: async ({ user, container, baseElement }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="dateRangePicker-toggle"]')!);
          await user.click(baseElement.querySelector<HTMLElement>('[data-slot="dateRangePicker-day"]')!);
        }
      }
    ]
  }),
  codeBlock: (m) => ({
    renders: [{ ui: <KapiCodeBlock code={"a\nb"} title="archivo.ts" lineNumbers classNames={m} /> }]
  }),
  diff: (m) => ({
    renders: [
      // Dos renders: el primero trae el cuerpo con sus tramos, el segundo el aviso de "sin
      // diferencias", que es la única parte que no aparece cuando sí las hay.
      {
        ui: (
          <KapiDiff
            // El cambio va DESPUÉS de un tramo largo igual: así hay líneas ocultas antes y
            // aparece el aviso `skip`, que con el cambio al principio nunca se dibuja.
            before={Array.from({ length: 12 }, (_, i) => `x${i}`).join("\n") + "\nviejo"}
            after={Array.from({ length: 12 }, (_, i) => `x${i}`).join("\n") + "\nnuevo"}
            context={1}
            classNames={m}
          />
        )
      },
      { ui: <KapiDiff before="igual" after="igual" classNames={m} /> }
    ]
  }),
  highlight: (m) => ({
    renders: [{ ui: <KapiHighlight text="un trámite" query="trámite" classNames={m} /> }]
  }),
  toc: (m) => ({
    renders: [
      {
        ui: (
          <KapiToc heading="En esta página" items={[{ id: "a", label: "Uno" }]} activeId="a" classNames={m} />
        )
      }
    ]
  }),
  card: (m) => ({
    renders: [
      {
        ui: (
          <KapiCard
            title="Título"
            actions={<button type="button">Acción</button>}
            footer="Pie"
            classNames={m}
          >
            Cuerpo
          </KapiCard>
        )
      }
    ]
  }),
  modal: (m) => ({
    renders: [
      {
        ui: (
          <KapiModal
            open
            title="Título"
            subtitle="Subtítulo"
            footer={<span>Pie</span>}
            onClose={() => {}}
            classNames={m}
          >
            Cuerpo
          </KapiModal>
        )
      }
    ]
  }),
  table: (m) => ({
    renders: [
      {
        ui: (
          <KapiTable
            columns={columns}
            rows={rows}
            keyField="id"
            selectable
            selectedIds={["1", "2"]}
            onSelectedIdsChange={() => {}}
            dataset={{ total: 50, onSelect: () => {} }}
            toolbar={<span>Herramientas</span>}
            pagination={{ page: 1, pageSize: 2, total: 50, onPageChange: () => {} }}
            classNames={m}
          />
        )
      }
    ]
  }),
  select: (m) => ({
    renders: [
      {
        // Múltiple con búsqueda: etiquetas, input, limpiar, spinner y el menú entero.
        ui: (
          <KapiSelect
            multiple
            searchable
            clearable
            aria-label="Letras"
            options={options}
            value={["a", "b"]}
            onChange={() => {}}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="select-input"]')!);
        }
      },
      {
        // Cargando: el spinner del disparador.
        ui: (
          <KapiSelect
            loading
            searchable
            aria-label="Cargando"
            options={options}
            value={null}
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        // Sin coincidencias: el mensaje de estado del menú.
        ui: (
          <KapiSelect
            searchable
            aria-label="Buscar"
            options={options}
            value={null}
            onChange={() => {}}
            emptyMessage="Nada"
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.type(container.querySelector<HTMLElement>('[data-slot="select-input"]')!, "zzz");
        }
      },
      {
        // Chip sin búsqueda: ícono, rótulo, valor único y el combobox.
        ui: (
          <KapiSelect
            variant="chip"
            icon={<span>i</span>}
            chipLabel="Estado"
            aria-label="Estado"
            options={options}
            value="a"
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiSelect
            aria-label="Vacío"
            options={options}
            placeholder="Elegí"
            value={null}
            onChange={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  shell: (m) => ({
    renders: [
      {
        ui: (
          <KapiShell classNames={m} panel={<KapiContextSlot title="Filtros">panel</KapiContextSlot>}>
            <p>Una página sin cabecera.</p>
          </KapiShell>
        ),
        after: () => aCelular()
      }
    ]
  }),
  rail: (m) => ({
    renders: [
      {
        ui: (
          <KapiRail
            brand={<span>Logo</span>}
            activeId="b"
            classNames={m}
            items={[
              { id: "a", label: "Inicio", icon: <span>i</span>, pinned: "start" },
              { separator: true },
              { id: "b", label: "Altas", icon: <span>i</span> },
              { id: "c", label: "Cuenta", icon: <span>i</span>, pinned: "end" }
            ]}
          />
        )
      }
    ]
  }),
  pageheader: (m) => ({
    renders: [
      {
        ui: (
          <KapiShell panel={<KapiContextSlot title="Filtros">panel</KapiContextSlot>}>
            <KapiPageHeader
              title="Página"
              subtitle="Sub"
              meta="Meta"
              actions={<button type="button">Ir</button>}
              breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Página" }]}
              classNames={m}
            />
          </KapiShell>
        ),
        after: () => aCelular()
      }
    ]
  })
};

describe("override por partes: DOM", () => {
  it("cada componente del catálogo tiene su fixture (no se declara una parte sin probarla)", () => {
    expect(Object.keys(FIXTURES).sort()).toEqual(Object.keys(KAPI_SLOTS).sort());
  });

  for (const component of Object.keys(KAPI_SLOTS) as KapiSlotComponent[]) {
    it(`${component}: toda parte declarada se dibuja con data-slot, su clase y la del consumidor`, async () => {
      aEscritorio();
      const seen = new Set<string>();
      const fixture = (FIXTURES[component] as (m: Marks<typeof component>) => Fixture)(marks(component));
      for (const render of fixture.renders) {
        const result = renderKapi(render.ui);
        await render.after?.(result);
        const scope = result.baseElement;
        for (const el of scope.querySelectorAll<HTMLElement>(`[data-slot^="${component}"]`)) {
          const name = el.getAttribute("data-slot")!;
          for (const [part, cls] of Object.entries(KAPI_SLOTS[component] as Record<string, string | null>)) {
            if (slotName(component, part) !== name) continue;
            seen.add(part);
            expect(el, `${component}.${part}: falta la marca del consumidor`).toHaveClass(
              `x-${component}-${part}`
            );
            if (cls)
              expect(el, `${component}.${part}: perdió su clase interna`).toHaveClass(...cls.split(" "));
          }
        }
        if (!render.skipAxe) expect(await axe(result.container)).toHaveNoViolations();
        result.unmount();
      }
      const missing = Object.keys(KAPI_SLOTS[component]).filter((part) => !seen.has(part));
      expect(
        missing,
        `${component}: partes declaradas que no se dibujan con data-slot: ${missing.join(", ")}`
      ).toEqual([]);
    });
  }

  it("sin classNames no cambia el DOM de siempre: las clases internas siguen y no sobra ninguna", () => {
    const { container } = renderKapi(<KapiCard title="T">x</KapiCard>);
    const head = container.querySelector('[data-slot="card-header"]');
    expect(head?.className).toBe("kapi-panelcard__head");
    expect(container.querySelector('[data-slot="card"]')?.className).toBe("kapi-card kapi-panelcard");
  });

  it("el classNames de una parte no se cuela en otra", () => {
    const { container } = renderKapi(
      <KapiCard title="T" footer="F" classNames={{ header: "solo-header" }}>
        x
      </KapiCard>
    );
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass("solo-header");
    expect(container.querySelector('[data-slot="card-footer"]')).not.toHaveClass("solo-header");
    expect(container.querySelector('[data-slot="card-body"]')).not.toHaveClass("solo-header");
  });

  it("className de la raíz y classNames.root se suman (ninguno pisa al otro)", () => {
    const { container } = renderKapi(
      <KapiCard className="viejo" classNames={{ root: "nuevo" }}>
        x
      </KapiCard>
    );
    expect(container.querySelector('[data-slot="card"]')).toHaveClass("kapi-card", "viejo", "nuevo");
  });

  it("el ítem de un rail con `render`/`href` también lleva data-slot y la clase del consumidor", () => {
    const { container } = renderKapi(
      <KapiRail
        classNames={{ item: "mi-item" }}
        items={[{ id: "a", label: "Inicio", icon: <span>i</span>, href: "/" }]}
      />
    );
    const item = container.querySelector('[data-slot="rail-item"]');
    expect(item?.tagName).toBe("A");
    expect(item).toHaveClass("kapi-rail__item", "mi-item");
  });

  it("la tabla con un aviso de dataset vacío no deja clase suelta, sólo el data-slot", () => {
    const { container } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        keyField="id"
        selectable
        selectedIds={[]}
        onSelectedIdsChange={() => {}}
        dataset={{ total: 50, onSelect: () => {} }}
        classNames={{ datasetNotice: "mi-aviso" }}
      />
    );
    const notice = container.querySelector('[data-slot="table-dataset-notice"]');
    expect(notice).not.toBeNull();
    expect(notice?.hasAttribute("class")).toBe(false);
  });
});
