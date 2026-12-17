import { useState } from "react";
import { MoreVertical } from "lucide-react";
import { KapiButton, KapiContextMenu, KapiMenuButton, useDragScroll, type KapiMenuItem } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

/** Ítems ricos: enlace, atajo, descripción, marcables (checkbox y radio), submenú y label con nodo. */
const useRichItems = (): KapiMenuItem[] => {
  const [archived, setArchived] = useState(false);
  const [view, setView] = useState<"list" | "grid">("list");
  return [
    { header: "Navegar" },
    // El demo no tiene router: el preventDefault muestra dónde iría la navegación de la app.
    { id: "profile", label: "Abrir ficha", href: "#/ficha", onClick: (e) => e?.preventDefault() },
    { id: "help", label: "Ayuda", href: "https://example.org", target: "_blank" },
    { sep: true },
    { id: "save", label: "Guardar", shortcut: "Control+S", onClick: () => {} },
    {
      id: "export",
      label: "Exportar",
      items: [
        { id: "csv", label: "CSV", description: "Con los filtros aplicados", onClick: () => {} },
        { id: "pdf", label: "PDF", description: "Listo para imprimir", onClick: () => {} }
      ]
    },
    { header: "Vista" },
    {
      id: "archived",
      label: "Mostrar archivados",
      checked: archived,
      keepOpen: true,
      onClick: () => setArchived((v) => !v)
    },
    { id: "list", label: "Lista", type: "radio", checked: view === "list", onClick: () => setView("list") },
    { id: "grid", label: "Grilla", type: "radio", checked: view === "grid", onClick: () => setView("grid") },
    { sep: true },
    {
      id: "starred",
      label: (
        <span>
          Destacados <strong>(3)</strong>
        </span>
      ),
      textValue: "Destacados (3)",
      onClick: () => {}
    }
  ];
};

/** Más ítems de los que entran en el menú (máx. 480px): scrollea y muestra la señal de «sigue más abajo». */
const longItems = (prefix: string, count: number): KapiMenuItem[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    label: `${prefix} ${i + 1}`,
    onClick: () => {}
  }));

/** Menú largo con un submenú, también largo. El botón de menú scrollea en los dos niveles; el contextual sólo en el submenú. */
const useLongItems = (rootCount: number): KapiMenuItem[] => [
  ...longItems("Acción", rootCount),
  { id: "more", label: "Más opciones", items: longItems("Opción", 24) }
];

export const ContextMenuDemo = () => {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [longMenu, setLongMenu] = useState<{ x: number; y: number } | null>(null);
  const richItems = useRichItems();
  const longList = useLongItems(24);
  const longContextList = useLongItems(4);
  const scrollRef = useDragScroll({ onMenu: (x, y) => setMenu({ x, y }) });

  return (
    <DemoPage
      title="Menú contextual"
      subtitle="Doble click derecho abre el menú; mantené el derecho y arrastrá para scrollear (useDragScroll / useGlobalRightClick)."
    >
      <div ref={scrollRef} className="demo-dragarea">
        <div className="demo-dragarea__inner">
          Área con useDragScroll: hacé doble click derecho o arrastrá con el derecho.
        </div>
      </div>
      <KapiButton onClick={() => setMenu({ x: 240, y: 240 })}>Abrir menú (posición fija)</KapiButton>
      <KapiButton onClick={() => setLongMenu({ x: 240, y: 120 })}>
        Abrir menú largo (posición fija)
      </KapiButton>
      <KapiMenuButton label="Ítems ricos" items={richItems} />
      <KapiMenuButton label="Menú largo" items={longList} />
      <KapiMenuButton
        icon={<MoreVertical size={18} />}
        aria-label="Más acciones"
        variant="ghost"
        size="sm"
        items={richItems}
      />
      {longMenu && (
        <KapiContextMenu
          open
          x={longMenu.x}
          y={longMenu.y}
          onClose={() => setLongMenu(null)}
          items={longContextList}
        />
      )}
      {menu && (
        <KapiContextMenu
          open
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            { label: "Acción uno", onClick: () => {} },
            { label: "Acción dos", onClick: () => {} },
            { label: "Deshabilitada (sin permiso)", disabled: true, onClick: () => {} },
            { sep: true },
            { label: "Peligrosa", tone: "danger", onClick: () => {} }
          ]}
        />
      )}
    </DemoPage>
  );
};
