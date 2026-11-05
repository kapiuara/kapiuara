export declare const BASE_CSS: string;
export declare const CSS_IMPORT_PREFIX: string;
export declare const cssImportsOf: (source: string) => string[];
export declare const cssPathFrom: (modulePath: string, specifier: string) => string;
export declare const cssEntryName: (cssPath: string) => string;
export declare const withCssImports: (code: string, cssPaths: string[]) => string;
export declare const missingCssPieces: (
  modules: Record<string, { code: string; css: string[] }>,
  emitted: Set<string>
) => string[];
