export declare const SRC: string;
export declare const collectSrcCss: (srcDir?: string) => {
  modules: Map<string, string[]>;
  files: Set<string>;
};
