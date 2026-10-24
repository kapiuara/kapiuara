// Regenerates src/tokens.ts from tokens.css. Run it after touching a token:
//   pnpm --filter @kapiuara/tokens gen
// tokensSync.test.mjs runs the same pipeline in `pnpm check` and fails if the mirror drifted.

import { writeFile } from "node:fs/promises";
import { relative } from "node:path";

import { buildTokensTs, TOKENS_TS_PATH } from "./tokensFromCss.mjs";

await writeFile(TOKENS_TS_PATH, await buildTokensTs(), "utf8");
console.log(`${relative(process.cwd(), TOKENS_TS_PATH)} regenerado desde tokens.css.`);
