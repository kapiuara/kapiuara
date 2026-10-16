import { useState } from "react";
import { CapyPagination } from "@capy/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="capy-subtitle">{children}</h2>;

export const PaginationDemo = () => {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [page2, setPage2] = useState(3);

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
    </DemoPage>
  );
};
