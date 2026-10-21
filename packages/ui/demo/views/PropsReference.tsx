import { lazy, Suspense } from "react";

// The props reference carries the whole generated doc: loaded on demand, outside the main chunk.
const PropsReferenceDemo = lazy(() =>
  import("./PropsReferenceDemo").then((m) => ({ default: m.PropsReferenceDemo }))
);

/** Lazy entry of the "Referencia de props" view. */
export const PropsReference = () => (
  <Suspense fallback={<p>Cargando referencia…</p>}>
    <PropsReferenceDemo />
  </Suspense>
);
