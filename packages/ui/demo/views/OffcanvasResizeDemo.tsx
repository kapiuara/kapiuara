import { useState } from "react";
import { KapiuaraButton } from "@kapiuara/ui";
import { KapiuaraOffcanvas, DEFAULT_OFFCANVAS_WIDTH } from "../../src/components/overlays/KapiuaraOffcanvas";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MIN = 360;
const MAX = 900;

export const OffcanvasResizeDemo = () => {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(DEFAULT_OFFCANVAS_WIDTH);

  return (
    <DemoPage
      title="Offcanvas redimensionable"
      subtitle="Arrastrá el borde izquierdo del panel (o usá las flechas con el tirador enfocado)."
    >
      <DemoCard title="Drawer derecho resizable">
        <div className="kapiuara-cluster">
          <KapiuaraButton variant="primary" onClick={() => setOpen(true)}>
            Abrir panel
          </KapiuaraButton>
        </div>
      </DemoCard>
      <KapiuaraOffcanvas
        open={open}
        onClose={() => setOpen(false)}
        title="Panel regulable"
        subtitle="Cambiá el ancho arrastrando el borde"
        width={DEFAULT_OFFCANVAS_WIDTH}
        resizable
        minWidth={MIN}
        maxWidth={MAX}
        onResize={setWidth}
        footer={
          <KapiuaraButton variant="primary" onClick={() => setOpen(false)}>
            Cerrar
          </KapiuaraButton>
        }
      >
        <p className="demo-doc">
          Ancho actual: <strong>{width}px</strong>
        </p>
        <p className="demo-doc">
          Mínimo: {MIN}px · Máximo: {MAX}px
        </p>
      </KapiuaraOffcanvas>
    </DemoPage>
  );
};

export default OffcanvasResizeDemo;
