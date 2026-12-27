/* jsdom no trae `scrollIntoView`: una llamada sin `?.` rompe las pruebas de la app que usa el componente. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");

it("scrollIntoView se llama sólo si existe", () => {
  const files = execFileSync("git", ["ls-files", "src"], { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.|\/test\//.test(f));
  const bare = files.filter((f) => {
    const code = readFileSync(join(ROOT, f), "utf8");
    return /\.scrollIntoView\(/.test(code) && !/typeof \w+\.scrollIntoView === "function"/.test(code);
  });
  expect(bare).toEqual([]);
});
