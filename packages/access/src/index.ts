// Barrel público. Gracias a "sideEffects": false + ESM, el bundler del consumidor
// elimina lo que no uses aunque importes desde acá (tree-shaking).
export * from "./core";
export * from "./nav";
export * from "./context";
export * from "./Can";
