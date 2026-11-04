import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * KapiDataTable existe para que una tabla que sólo muestra datos no cargue lo pesado de KapiTable.
 * Este test recorre los imports de runtime (los `import type` se borran al compilar) y falla si el
 * grafo llega a un módulo de esas funciones.
 */
const here = dirname(fileURLToPath(import.meta.url));

const HEAVY = [
  "data/KapiTable.tsx",
  "data/KapiTableFilter.tsx",
  "data/KapiPaginationFooter.tsx",
  "data/KapiTableRow.tsx",
  "inputs/KapiSelect.tsx",
  "inputs/KapiChecklist.tsx",
  "inputs/KapiInput.tsx",
  "overlays/KapiContextMenu.tsx",
  "overlays/KapiMenuButton.tsx",
  "feedback/KapiBulkBar.tsx",
  "hooks/useDragScroll.ts",
  "hooks/useAsyncTasks.ts"
];

const IMPORT = /^\s*import\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["'](\.[^"']+)["']/gm;

const resolveModule = (from: string, spec: string): string | null => {
  const base = resolve(dirname(from), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
    if (/\.(ts|tsx)$/.test(candidate) && existsSync(candidate)) return candidate;
  }
  return null;
};

/** Módulos `.ts`/`.tsx` alcanzables por imports de runtime desde `entry`. */
const runtimeGraph = (entry: string): Set<string> => {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const next = resolveModule(file, match[1] as string);
      if (next) queue.push(next);
    }
  }
  return seen;
};

const heavyIn = (entry: string) => {
  const graph = runtimeGraph(resolve(here, entry));
  const src = resolve(here, "../..");
  return HEAVY.filter((h) => graph.has(resolve(src, h.startsWith("hooks/") ? h : `components/${h}`)));
};

describe("KapiDataTable · peso", () => {
  it("no importa selección, menús, filtro, paginación, redimensionado ni la tabla completa", () => {
    expect(heavyIn("KapiDataTable.tsx")).toEqual([]);
  });

  it("el recorrido sí detecta esos módulos en KapiTable (el test no pasa por no ver nada)", () => {
    expect(heavyIn("KapiTable.tsx")).toEqual(
      expect.arrayContaining([
        "data/KapiTableFilter.tsx",
        "inputs/KapiSelect.tsx",
        "overlays/KapiMenuButton.tsx"
      ])
    );
  });
});
