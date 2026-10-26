import { useState } from "react";
import { KapiTable, type KapiTableColumn } from "../../src/components/data/KapiTable";
import { DemoPage } from "./DemoPage";

type Person = { id: number; name: string; career: string; year: number };

const CAREERS = ["Arquitectura", "Derecho", "Medicina", "Contador Público", "Psicología"];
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
  { key: "career", label: "Carrera", width: 180 },
  { key: "year", label: "Año", width: 80, align: "right" }
];

const PAGE_SIZE = 20;

export const TableFillDemo = () => {
  const [page, setPage] = useState(1);
  const rows = ROWS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <DemoPage
      title="Tabla que llena el alto"
      subtitle="Con fill, la tabla ocupa todo el alto disponible de su contenedor y scrollea por dentro"
    >
      <p className="demo-doc">
        El marco de abajo tiene alto fijo (520 px) y la página trae 20 filas: la tabla llena el marco, el
        header y el footer quedan fijos, y el cuerpo scrollea por dentro. Ojo: <code>fill</code> sólo rellena
        si el padre tiene alto definido, y con <code>fill</code> se ignora <code>maxHeight</code>.
      </p>
      {/* El marco sólo aporta el ALTO, que es lo que `fill` necesita del padre. El borde y el
          fondo los pone la card de la propia tabla: dibujarlos a mano acá daba una tabla sin el
          estilo del sistema adentro de una caja ajena. */}
      <div style={{ height: 520, display: "flex", flexDirection: "column" }}>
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
