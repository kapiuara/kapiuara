import { useState } from "react";
import { CapyLocaleProvider, CapyPagination, type CapyLabelOverrides } from "@capy/ui";
import { DemoPage } from "./DemoPage";

// Fuera del render: un objeto nuevo por render re-renderizaría a todos los consumidores.
const ENGLISH: CapyLabelOverrides = {
  pagination: {
    rowsPerPage: "Rows per page",
    prevPage: "Previous page",
    nextPage: "Next page",
    of: "of",
    nav: "Pagination"
  }
};

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

export const PaginationDemo = () => {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [page2, setPage2] = useState(3);
  const [page3, setPage3] = useState(1);

  return (
    <DemoPage title="Paginación" subtitle="CapyPagination: paginador standalone sobre computePagination.">
      <SectionTitle>Con selector de tamaño</SectionTitle>
      <div className="capy-card" style={{ padding: "12px 18px 16px" }}>
        <CapyPagination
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

      <SectionTitle>Mínimo (sin selector)</SectionTitle>
      <div className="capy-card" style={{ padding: "12px 18px 16px" }}>
        <CapyPagination page={page2} pageSize={5} total={42} onPageChange={setPage2} />
      </div>

      <SectionTitle>Sin resultados y una sola página</SectionTitle>
      <div className="capy-card" style={{ padding: "12px 18px 16px", display: "grid", gap: 8 }}>
        <CapyPagination page={1} pageSize={10} total={0} onPageChange={() => {}} />
        <CapyPagination page={1} pageSize={10} total={7} onPageChange={() => {}} />
      </div>

      <SectionTitle>Textos en inglés con CapyLocaleProvider</SectionTitle>
      <div className="capy-card" style={{ padding: "12px 18px 16px" }}>
        <CapyLocaleProvider locale="en" labels={ENGLISH}>
          <CapyPagination page={page3} pageSize={10} total={248} onPageChange={setPage3} />
        </CapyLocaleProvider>
      </div>
    </DemoPage>
  );
};
