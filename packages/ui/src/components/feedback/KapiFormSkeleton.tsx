import type { HTMLAttributes, Ref } from "react";
import { KapiGrid } from "../layout/KapiGrid";
import { KapiStack } from "../layout/KapiStack";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiSkeleton } from "./KapiSkeleton";

const DEFAULT_LABELS = { message: "Cargando…" };

/** Atributos nativos (`id`, `data-*`, `aria-label`…) van al `<div>` raíz. */
export type KapiFormSkeletonProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Cuántos campos dibuja.
   * @default 4
   */
  fields?: number | undefined;
  /**
   * En cuántas columnas, como `KapiGrid cols`: en un lugar angosto queda una sola.
   * @default 1
   */
  cols?: number | undefined;
};

/**
 * El lugar de un formulario que está cargando: una etiqueta y un control por campo, con el alto de los
 * controles de verdad. A los lectores de pantalla les dice «Cargando…» (clave `loading` del idioma).
 */
export function KapiFormSkeleton({ fields = 4, cols = 1, ...rest }: KapiFormSkeletonProps) {
  const tx = useLabels("loading", DEFAULT_LABELS);
  const count = Math.max(1, Math.floor(fields) || 1);
  return (
    <div role="status" {...rest}>
      <span className="kapi-sr-only">{tx.message}</span>
      <KapiGrid cols={cols}>
        {Array.from({ length: count }, (_, i) => (
          <KapiStack key={i} density="compact">
            <KapiSkeleton width={i % 2 === 0 ? "35%" : "50%"} height={12} radius={6} />
            <KapiSkeleton height="var(--kapi-ctl-h)" radius="var(--kapi-radius-md)" />
          </KapiStack>
        ))}
      </KapiGrid>
    </div>
  );
}
