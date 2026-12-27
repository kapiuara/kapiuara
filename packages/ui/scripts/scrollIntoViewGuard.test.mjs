/* jsdom no trae `scrollIntoView`: una llamada sin `?.` rompe las pruebas de la app que usa el componente. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const SRC = join(import.meta.dirname, "../src");

it("scrollIntoView se llama siempre con `?.(`", () => {
  const files = readdirSync(SRC, { recursive: true }).filter(
    (f) => /\.tsx?$/.test(f) && !/\.test\.|(^|[\\/])test[\\/]/.test(f)
  );
  expect(files.length).toBeGreaterThan(100);
  expect(files.filter((f) => /\.scrollIntoView\(/.test(readFileSync(join(SRC, f), "utf8")))).toEqual([]);
});
