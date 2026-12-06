import { useState } from "react";
import { KapiButton } from "@kapiuara/ui";
import { KapiOffcanvas, DEFAULT_OFFCANVAS_WIDTH } from "../../src/components/overlays/KapiOffcanvas";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MIN = 360;
const MAX = 900;

export const OffcanvasResizeDemo = () => {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(DEFAULT_OFFCANVAS_WIDTH);
  const [hoja, setHoja] = useState(false);

  return (
    <DemoPage
      title="Offcanvas redimensionable"
      subtitle="Arrastrá el borde izquierdo del panel (o usá las flechas con el tirador enfocado)."
    >
      <DemoCard title="Drawer derecho resizable">
        <div className="kapi-cluster">
          <KapiButton tone="primary" onClick={() => setOpen(true)}>
            Abrir panel
          </KapiButton>
        </div>
      </DemoCard>
      <KapiOffcanvas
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
          <KapiButton tone="primary" onClick={() => setOpen(false)}>
            Cerrar
          </KapiButton>
        }
      >
        <p className="demo-doc">
          Ancho actual: <strong>{width}px</strong>
        </p>
        <p className="demo-doc">
          Mínimo: {MIN}px · Máximo: {MAX}px
        </p>
      </KapiOffcanvas>
      <DemoCard title="2.0 · sheetBelow: una hoja desde abajo en un teléfono">
        <KapiButton onClick={() => setHoja(true)}>Abrir filtros</KapiButton>
        <KapiOffcanvas
          open={hoja}
          onClose={() => setHoja(false)}
          title="Filtros"
          width="narrow"
          sheetBelow="sm"
        >
          En una pantalla ancha sale desde la derecha con 420px; en un teléfono, desde abajo con 85 % de alto.
        </KapiOffcanvas>
      </DemoCard>
    </DemoPage>
  );
};

export default OffcanvasResizeDemo;
