// Vite plugin that serves the props reference as the virtual module `virtual:kapiuara-props-doc`
// (`export const PROPS_DOC`). It runs the extractor at dev/build time, so nothing generated is
// committed; every source file under `root` is watched so the reference follows edits in dev.
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

export const PROPS_DOC_MODULE = "virtual:kapiuara-props-doc";
const RESOLVED = "\0" + PROPS_DOC_MODULE;

/** @param {{ entry: string; tsconfig: string; root: string }} options absolute paths */
export const propsDocPlugin = ({ entry, tsconfig, root }) => ({
  name: "kapiuara-props-doc",
  resolveId(id) {
    return id === PROPS_DOC_MODULE ? RESOLVED : null;
  },
  load(id) {
    if (id !== RESOLVED) return null;
    const program = createProgramFromConfig(entry, tsconfig);
    for (const file of program.getSourceFiles()) {
      if (file.fileName.startsWith(root) && !file.isDeclarationFile) this.addWatchFile(file.fileName);
    }
    return `export const PROPS_DOC = ${JSON.stringify(extractPropsDoc(program, entry, { root }))};\n`;
  }
});
