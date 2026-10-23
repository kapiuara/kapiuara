import type { Plugin } from "vite";

export declare const PROPS_DOC_MODULE: "virtual:kapiuara-props-doc";
export declare const propsDocPlugin: (options: { entry: string; tsconfig: string; root: string }) => Plugin;
