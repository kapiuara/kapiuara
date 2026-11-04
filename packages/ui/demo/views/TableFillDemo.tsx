import { useEffect, useRef, useState } from "react";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { DemoPage } from "./DemoPage";

type Person = { id: number; name: string; career: string; year: number };

const CAREERS = ["Arquitectura", "Legales", "Operaciones", "Administración", "Atención"];
const FIRST = ["Ana", "Bruno", "Carla", "Diego", "Elena", "Franco", "Gabriela", "Hugo", "Inés", "Joaquín"];
const LAST = ["Pérez", "Silva", "Gómez", "Rodríguez", "Martínez", "López", "Díaz", "Sosa", "Romero", "Núñez"];

const ROWS: Person[] = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  name: `${FIRST[i % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`,
  career: CAREERS[i % CAREERS.length] ?? "",
  year: (i % 5) + 1
}));

const COLUMNS: KapiTableColumn<Person>[] = [
  { key: "name", label: "Nombre", flex: true },
  { key: "career", label: "Especialidad", width: 180 },
  { key: "year", label: "Año", width: 80, align: "right" }
];

const PAGE_SIZE = 20;
/** Piso para que en una ventana muy baja el ejemplo siga mostrando header, filas y footer. */
const MIN_FRAME_HEIGHT = 320;

/**
 * Alto que le queda al marco hasta el fondo del contenedor que scrollea (`main.kapi-content`), no de la
 * ventana: un `calc(100vh - …)` tendría que adivinar lo que miden la cabecera y el texto de arriba, y se
 * desfasa con cada cambio de ancho. Se mide dónde empieza el marco dentro del contenido y se le descuenta
 * el padding de abajo; se vuelve a medir cuando el contenedor cambia de tamaño.
 */
const useFrameHeight = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(MIN_FRAME_HEIGHT);
  useEffect(() => {
    const frame = ref.current;
    const scroller = frame?.closest("main");
    if (!frame || !scroller) return;
    const measure = () => {
      const top =
        frame.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const bottom = parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
      setHeight(Math.max(MIN_FRAME_HEIGHT, Math.round(scroller.clientHeight - top - bottom)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    // Las webfonts cambian el alto del texto que está ARRIBA del marco, y con eso corren dónde
    // empieza: medido, `top` pasa de 300 a 308 cuando entra la webfont. El ResizeObserver no alcanza,
    // porque el scroller NO cambia de tamaño por eso, así que sin este remedición el marco queda
    // con el alto que tenía antes de la fuente y entra una fila de más. Es la misma especialidad que
    // `KapiPageHeader` resuelve igual.
    let vivo = true;
    void document.fonts?.ready.then(() => {
      if (vivo) measure();
    });
    return () => {
      vivo = false;
      observer.disconnect();
    };
  }, []);
  return [ref, height] as const;
};

export const TableFillDemo = () => {
  const [page, setPage] = useState(1);
  const rows = ROWS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const [frameRef, frameHeight] = useFrameHeight();
  return (
    <DemoPage
      title="Tabla que llena el alto"
      subtitle="Con fill, la tabla ocupa todo el alto disponible de su contenedor y scrollea por dentro"
    >
      <p className="demo-doc">
        <code>fill</code> hace que la tabla ocupe el alto de su padre, y eso sólo funciona si el padre tiene
        un alto definido: un padre con alto automático se estira con su contenido y no hay nada que llenar.
        Acá el marco toma el alto que queda hasta el fondo de la ventana, y la página trae 20 filas: el header
        y el footer quedan fijos y el cuerpo scrollea por dentro. Con <code>fill</code> se ignora{" "}
        <code>maxHeight</code>.
      </p>
      {/* El marco sólo aporta el ALTO, que es lo que `fill` necesita del padre. El borde y el
          fondo los pone la card de la propia tabla: dibujarlos a mano acá daba una tabla sin el
          estilo del sistema adentro de una caja ajena. */}
      <div ref={frameRef} style={{ height: frameHeight, display: "flex", flexDirection: "column" }}>
        <KapiTable
          card
          fill
          columns={COLUMNS}
          rows={rows}
          pagination={{ page, pageSize: PAGE_SIZE, total: ROWS.length, onPageChange: setPage }}
        />
      </div>
    </DemoPage>
  );
};

export default TableFillDemo;
