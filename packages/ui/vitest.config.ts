import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Dos niveles: LÓGICA pura (`*Logic.test.ts`, el grueso) y tests DOM (`*.test.tsx`) con
// testing-library + axe para lo que la lógica no cubre: foco, ARIA, teclado, portales.
// vitest.setup.ts carga polyfills de jsdom (dialog, matchMedia, ResizeObserver…) y matchers.
//
// Esa división es también la del rendimiento, y por eso hay dos proyectos: levantar jsdom era el
// 53% del tiempo de la suite (un entorno por archivo, 198 veces), y la lógica pura no lo necesita.
// Cada archivo sigue aislado en su propio entorno: no se comparte jsdom entre archivos (eso haría
// los tests dependientes del orden, porque los polyfills y el tema guardan estado global).

/* Lógica que SÍ usa globals de navegador: van al proyecto jsdom aunque se llamen `*Logic`. No usan
   testing-library ni matchers de jest-dom, sólo el entorno. La lista sale de buscar globals de
   navegador en los `*Logic.test.ts` (`document`, `localStorage`, `navigator`, `createObjectURL`,
   `HTMLElement`…); si agregás uno nuevo que los use, el proyecto `logic` lo pone en rojo con un
   `ReferenceError` que nombra el global, y se suma acá.
   Ojo con `onlineStatusLogic`: pasaría en node porque Node ya trae un `navigator` mínimo, pero un
   test sobre el estado de conexión tiene que correr contra el del navegador. */
const LOGIC_WITH_DOM = [
  "src/hooks/focusLogic.test.ts",
  "src/hooks/downloadLogic.test.ts",
  // `isOwnDragTarget` recibe elementos de verdad (`closest` sobre un árbol).
  "src/hooks/dragScrollLogic.test.ts",
  "src/hooks/onlineStatusLogic.test.ts",
  "src/components/inputs/fieldLogic.test.ts",
  // Prueba que el portapapeles salga de la ventana DUEÑA del elemento: necesita una ventana real.
  "src/components/inputs/copyLogic.test.ts",
  "src/components/feedback/tourLogic.test.ts"
];

export default defineConfig({
  // visual/catalogRoutes.test.ts importa el catálogo del demo, que usa "@kapiuara/ui": se resuelve al
  // código fuente (como en vite.demo.config.ts), así no depende de que dist/ esté compilado.
  resolve: { alias: { "@kapiuara/ui": fileURLToPath(new URL("./src/index.ts", import.meta.url)) } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "logic",
          environment: "node",
          // Sin setupFiles: el setup es de los tests DOM y los polyfills tocan window/document.
          include: ["src/**/*Logic.test.ts", "scripts/**/*.test.mjs"],
          exclude: LOGIC_WITH_DOM
        }
      },
      {
        extends: true,
        test: {
          // SSR sin framework: `renderToString` en node (sin window/document), como un servidor.
          name: "ssr",
          environment: "node",
          include: ["src/**/*.ssr.test.tsx"]
        }
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
          // visual/: solo los *.test.ts (los *.spec.ts son de Playwright). demo/: flujos de las
          // pantallas de ejemplo. `!(*Logic)` deja los de lógica pura para el proyecto de arriba.
          include: [
            "src/**/!(*Logic).test.ts",
            "src/**/*.test.tsx",
            "visual/**/*.test.ts",
            "demo/**/*.test.{ts,tsx}",
            ...LOGIC_WITH_DOM
          ],
          exclude: ["src/**/*.ssr.test.tsx"]
        }
      }
    ]
  }
});
