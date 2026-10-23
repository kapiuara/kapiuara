import { useState } from "react";
import { KapiuaraLocaleProvider, KapiuaraPagination, type KapiuaraLabelOverrides } from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

// Fuera del render: un objeto nuevo por render re-renderizaría a todos los consumidores.
const ENGLISH: KapiuaraLabelOverrides = {
  pagination: {
    rowsPerPage: "Rows per page",
    prevPage: "Previous page",
    nextPage: "Next page",
    of: "of",
    nav: "Pagination"
  }
};

const SectionTitle = ({ children }: { children: string }) => (
  <h2 className="kapiuara-subtitle">{children}</h2>
);

export const PaginationDemo = () => {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [page2, setPage2] = useState(3);
  const [page3, setPage3] = useState(1);

  return (
    <DemoPage title="Paginación" subtitle="KapiuaraPagination: paginador standalone sobre computePagination.">
      <SectionTitle>Con selector de tamaño</SectionTitle>
      <div className="kapiuara-card" style={{ padding: "12px 18px 16px" }}>
        <KapiuaraPagination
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
      <div className="kapiuara-card" style={{ padding: "12px 18px 16px" }}>
        <KapiuaraPagination page={page2} pageSize={5} total={42} onPageChange={setPage2} />
      </div>

      <SectionTitle>Sin resultados y una sola página</SectionTitle>
      <div className="kapiuara-card" style={{ padding: "12px 18px 16px", display: "grid", gap: 8 }}>
        <KapiuaraPagination page={1} pageSize={10} total={0} onPageChange={() => {}} />
        <KapiuaraPagination page={1} pageSize={10} total={7} onPageChange={() => {}} />
      </div>

      <SectionTitle>Textos en inglés con KapiuaraLocaleProvider</SectionTitle>
      <div className="kapiuara-card" style={{ padding: "12px 18px 16px" }}>
        <KapiuaraLocaleProvider locale="en" labels={ENGLISH}>
          <KapiuaraPagination page={page3} pageSize={10} total={248} onPageChange={setPage3} />
        </KapiuaraLocaleProvider>
      </div>
    </DemoPage>
  );
};
