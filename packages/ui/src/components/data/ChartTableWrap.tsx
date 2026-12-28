import type { HTMLAttributes } from "react";
import { useScrollEdges } from "../../hooks/useScrollEdges";

/**
 * El contenedor de la tabla de datos de un gráfico. Si la tabla no entra a lo ancho se puede enfocar y
 * recorrer con las flechas; si entra, no suma una parada de teclado que no hace nada.
 */
export const ChartTableWrap = ({ label, ...rest }: HTMLAttributes<HTMLDivElement> & { label: string }) => {
  const { ref, edges } = useScrollEdges<HTMLDivElement>();
  const scrolls = edges.start || edges.end;
  return <div {...rest} ref={ref} {...(scrolls && { tabIndex: 0, role: "group", "aria-label": label })} />;
};
