import { useState } from "react";
import { KapiLocaleProvider, KapiPagination, type KapiLabelOverrides } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

// Fuera del render: un objeto nuevo por render re-renderizaría a todos los consumidores.
const ENGLISH: KapiLabelOverrides = {
  pagination: {
    rowsPerPage: "Rows per page",
    firstPage: "First page",
    prevPage: "Previous page",
    nextPage: "Next page",
    lastPage: "Last page",
    of: "of",
    nav: "Pagination"
  }
};

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

export const PaginationDemo = () => {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [page2, setPage2] = useState(3);
  const [page3, setPage3] = useState(1);
  const [page4, setPage4] = useState(2);
  const [page5, setPage5] = useState(10);

  return (
    <DemoPage title="Paginación" subtitle="KapiPagination: paginador standalone sobre computePagination.">
      <SectionTitle>Con selector de tamaño</SectionTitle>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiPagination
          aria-label="Paginación con selector de tamaño"
          page={page}
          pageSize={size}
          total={248}
          onPageChange={setPage}
          pageSizeOptions={[10, 25, 50]}
          onPageSizeChange={(n) => {
            setSize(n);
            setPage(1);
          }}
        />
      </div>

      <SectionTitle>Sin los botones de los extremos</SectionTitle>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiPagination
          aria-label="Paginación sin primera ni última"
          page={page4}
          pageSize={10}
          total={30}
          onPageChange={setPage4}
          showEdges={false}
        />
      </div>

      <SectionTitle>Mínimo (sin selector)</SectionTitle>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiPagination
          aria-label="Paginación compacta"
          page={page2}
          pageSize={5}
          total={42}
          onPageChange={setPage2}
        />
      </div>

      <SectionTitle>Sin resultados y una sola página</SectionTitle>
      <div className="kapi-card" style={{ padding: "12px 18px 16px", display: "grid", gap: 8 }}>
        <KapiPagination
          aria-label="Paginación sin resultados"
          page={1}
          pageSize={10}
          total={0}
          onPageChange={() => {}}
        />
        <KapiPagination
          aria-label="Paginación de una sola página"
          page={1}
          pageSize={10}
          total={7}
          onPageChange={() => {}}
        />
      </div>

      <SectionTitle>Textos en inglés con KapiLocaleProvider</SectionTitle>
      <div className="kapi-card" style={{ padding: "12px 18px 16px" }}>
        <KapiLocaleProvider locale="en" labels={ENGLISH}>
          <KapiPagination
            aria-label="Paginación con salto de página"
            page={page3}
            pageSize={10}
            total={248}
            onPageChange={setPage3}
          />
        </KapiLocaleProvider>
      </div>

      <SectionTitle>2.1 · numbered sin siblings: en un teléfono suelta los vecinos sola</SectionTitle>
      <div className="kapi-card">
        <KapiPagination
          aria-label="Paginación que se adapta al ancho"
          variant="numbered"
          showRange={false}
          showEdges={false}
          page={page5}
          pageSize={10}
          total={200}
          onPageChange={setPage5}
        />
      </div>
    </DemoPage>
  );
};
