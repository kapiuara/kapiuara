// Pure transform behind scripts/layer-css.mjs (tested in layerCss.test.mjs).

// Leading statements only: CSS allows `@charset`/`@import` solely before any other rule.
const LEADING = /^\s*(@charset\s[^;]*;|@import\s(?:url\([^)]*\)|"[^"]*"|'[^']*'|[^;])*;)/;

/**
 * Wraps a stylesheet in `@layer kapiuara { … }`. Leading `@charset` and `@import` statements are
 * hoisted above the layer, since they are invalid inside a block.
 * @param {string} css
 * @returns {string}
 */
export const layerCss = (css) => {
  const hoisted = [];
  let rest = css;
  for (let match = LEADING.exec(rest); match; match = LEADING.exec(rest)) {
    hoisted.push(match[1]);
    rest = rest.slice(match[0].length);
  }
  const head = hoisted.length > 0 ? `${hoisted.join("\n")}\n` : "";
  return `${head}@layer kapiuara {\n${rest.trim()}\n}\n`;
};
