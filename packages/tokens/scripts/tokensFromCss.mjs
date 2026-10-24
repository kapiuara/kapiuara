// Generator for src/tokens.ts: tokens.css is the hand-authored source of truth, the TS mirror is
// derived from it. Pure text in, pure text out — gen-tokens.mjs does the IO, the drift test in
// tokensSync.test.mjs runs the same pipeline and compares against what is on disk.
//
// tokens.css holds only custom properties and comments (no nested rules), so a flat scan over each
// block is enough. Comments carry the design system's documentation, so they become JSDoc: a comment
// on the same line as a declaration documents that token, and a comment on its own line documents the
// token right after it (the first of its group).

import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import prettier from "prettier";

const LIGHT_SELECTOR = ".kapi";
const DARK_SELECTOR = '.kapi[data-theme="dark"]';

const PACKAGE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

/** tokens.css, the hand-authored source of truth. */
export const TOKENS_CSS_PATH = join(PACKAGE_DIR, "tokens.css");

/** src/tokens.ts, generated from it. */
export const TOKENS_TS_PATH = join(PACKAGE_DIR, "src", "tokens.ts");

/** Collapses a comment body to a single line (the CSS wraps them over several). */
const collapse = (text) =>
  text
    .split("\n")
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");

/**
 * Body of the block whose selector is exactly `selector`; token blocks never nest.
 * Anchored at the start of a line: the blocks sit at column 0, so a selector quoted inside an
 * indented comment (the header mentions both of them) can never be picked up as the block.
 */
const blockBody = (css, selector) => {
  const anchored = new RegExp(`^${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{`, "m");
  const found = anchored.exec(css);
  if (!found) throw new Error(`tokens.css: missing block \`${selector}\``);
  const start = found.index + found[0].length;
  const end = css.indexOf("}", start);
  if (end < 0) throw new Error(`tokens.css: block \`${selector}\` is never closed`);
  return css.slice(start, end);
};

/**
 * Splits a block body into declarations and comments, keeping the line each one lands on so a
 * trailing comment can be told apart from a group comment.
 */
const scan = (body) => {
  const items = [];
  let buffer = "";
  let line = 1;
  let index = 0;

  const flush = (endLine) => {
    const text = buffer.trim();
    buffer = "";
    if (!text) return;
    const colon = text.indexOf(":");
    if (colon < 0) return;
    const property = text.slice(0, colon).trim();
    const value = text.slice(colon + 1).replace(/;$/, "").trim().replace(/\s+/g, " ");
    items.push({ kind: "decl", property, value, endLine });
  };

  while (index < body.length) {
    if (body.startsWith("/*", index)) {
      const close = body.indexOf("*/", index + 2);
      const raw = body.slice(index + 2, close < 0 ? body.length : close);
      items.push({ kind: "comment", text: collapse(raw), startLine: line });
      line += (raw.match(/\n/g) ?? []).length;
      index = close < 0 ? body.length : close + 2;
      continue;
    }
    const char = body[index];
    if (char === ";") {
      buffer += char;
      flush(line);
      index += 1;
      continue;
    }
    if (char === "\n") line += 1;
    buffer += char;
    index += 1;
  }
  flush(line);
  return items;
};

/** Documentation for the declaration at `position`, or undefined when it carries none. */
const docFor = (items, position) => {
  const declaration = items[position];
  const next = items[position + 1];
  if (next?.kind === "comment" && next.startLine === declaration.endLine) return next.text;

  const previous = items[position - 1];
  if (previous?.kind !== "comment") return undefined;
  // A comment that trails an earlier declaration documents that one, not this one.
  const beforePrevious = items[position - 2];
  if (beforePrevious?.kind === "decl" && beforePrevious.endLine === previous.startLine) return undefined;
  return previous.text;
};

/** Custom properties of one block, in source order, each with its documentation. */
const tokensOf = (css, selector) => {
  const items = scan(blockBody(css, selector));
  const tokens = [];
  items.forEach((item, position) => {
    if (item.kind !== "decl" || !item.property.startsWith("--")) return;
    const doc = docFor(items, position);
    tokens.push({ name: item.property, value: item.value, ...(doc ? { doc } : {}) });
  });
  return tokens;
};

/**
 * Reads the two token blocks of tokens.css.
 * @returns {{ light: {name: string, value: string, doc?: string}[], dark: {name: string, value: string, doc?: string}[] }}
 */
export const parseTokensCss = (css) => ({
  light: tokensOf(css, LIGHT_SELECTOR),
  dark: tokensOf(css, DARK_SELECTOR)
});

const entry = ({ name, value, doc }) =>
  `${doc ? `  /** ${doc} */\n` : ""}  ${JSON.stringify(name)}: ${JSON.stringify(value)}`;

/** Renders src/tokens.ts from the parsed blocks. Unformatted: formatTokensTs applies Prettier. */
export const renderTokensTs = ({ light, dark }) => {
  const names = light.map(({ name }) => `  | ${JSON.stringify(name)}`).join("\n");
  const unknownInDark = dark.filter((token) => !light.some(({ name }) => name === token.name));
  if (unknownInDark.length > 0) {
    throw new Error(
      `tokens.css: dark overrides a token the light block never defines: ${unknownInDark
        .map(({ name }) => name)
        .join(", ")}`
    );
  }
  return `// GENERADO desde tokens.css por scripts/gen-tokens.mjs. No editar a mano: corré
// \`pnpm --filter @kapiuara/tokens gen\`. \`pnpm check\` falla si este archivo quedó desactualizado.

/** Nombre de un token CSS del design system. */
export type KapiTokenName =
${names};

/** Valores del tema claro, por nombre de token. Espejo del bloque \`.kapi\` de tokens.css. */
export const tokens: Readonly<Record<KapiTokenName, string>> = {
${light.map(entry).join(",\n")}
};

/** Overrides del tema oscuro: sólo los tokens que cambian en \`.kapi[data-theme="dark"]\`. */
export const tokensDark: Readonly<Partial<Record<KapiTokenName, string>>> = {
${dark.map(entry).join(",\n")}
};
`;
};

/** Applies the package's Prettier config, so the generated file passes `format:check`. */
export const formatTokensTs = async (source) => {
  const options = await prettier.resolveConfig(TOKENS_TS_PATH);
  return prettier.format(source, { ...options, filepath: TOKENS_TS_PATH, parser: "typescript" });
};

/** The full pipeline: tokens.css on disk to the src/tokens.ts it should contain. */
export const buildTokensTs = async () => {
  const css = await readFile(TOKENS_CSS_PATH, "utf8");
  return formatTokensTs(renderTokensTs(parseTokensCss(css)));
};
