import { lazy, Suspense } from "react";

// Igual que la referencia: arrastra toda la doc generada, así que va fuera del chunk principal.
const PlaygroundDemo = lazy(() => import("./PlaygroundDemo").then((m) => ({ default: m.PlaygroundDemo })));

/** Entrada perezosa de la vista "Playground". */
export const Playground = () => (
  <Suspense fallback={<p>Cargando playground…</p>}>
    <PlaygroundDemo />
  </Suspense>
);
