import { useState } from "react";
import { KapiuaraButton, KapiuaraContextMenu, useDragScroll } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

export const ContextMenuDemo = () => {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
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
      <KapiuaraButton onClick={() => setMenu({ x: 240, y: 240 })}>Abrir menú (posición fija)</KapiuaraButton>
      {menu && (
        <KapiuaraContextMenu
          open
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            { label: "Acción uno", onClick: () => {} },
            { label: "Acción dos", onClick: () => {} },
            { label: "Deshabilitada (sin permiso)", disabled: true, onClick: () => {} },
            { sep: true },
            { label: "Peligrosa", danger: true, onClick: () => {} }
          ]}
        />
      )}
    </DemoPage>
  );
};
