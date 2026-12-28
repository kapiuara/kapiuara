import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, URL } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/* User-facing text quotes with plain "…". Comments may keep «…»: only strings and JSX text are read. */
const PACKAGES = fileURLToPath(new URL("../../", import.meta.url));
// Development warning on the console, not text on screen.
const EXEMPT = new Set(["ui/src/hooks/fontCheckLogic.ts"]);

const sources = ["ui/src", "forms/src"].flatMap((root) =>
  readdirSync(join(PACKAGES, root), { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => join(PACKAGES, root, file))
);

const angleQuotes = (file) => {
  const code = readFileSync(file, "utf8");
  if (!/[«»]/.test(code)) return [];
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    const isText = ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateLiteralToken(node);
    if (isText && /[«»]/.test(node.text)) {
      const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      found.push(`${relative(PACKAGES, file)}:${line}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

describe("user-facing quotes", () => {
  it("no string of the packages uses angle quotes", () => {
    expect(sources.length).toBeGreaterThan(100);
    const found = sources.filter((file) => !EXEMPT.has(relative(PACKAGES, file))).flatMap(angleQuotes);
    expect(found).toEqual([]);
  });
});
