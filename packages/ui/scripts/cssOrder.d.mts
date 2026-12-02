export type CssDecl = { value: string; important: boolean };
export type CssRule = {
  selector: string;
  specificity: [number, number, number];
  props: Map<string, CssDecl>;
  context: string;
};
export type CssSubject = { classes: Set<string>; withRoots: Set<string>; pseudoElement: string };
export type CssOrderTie = {
  file: string;
  selector: string;
  baseFile: string;
  baseSelector: string;
  props: string[];
};
export declare const stripComments: (css: string) => string;
export declare const splitTopLevel: (text: string, isCut: (ch: string) => boolean) => string[];
export declare const parseRules: (css: string) => CssRule[];
export declare const specificity: (selector: string) => [number, number, number];
export declare const subjectOf: (selector: string) => CssSubject;
export declare const findOrderTies: (
  base: { file: string; css: string }[],
  colocated: { file: string; css: string }[]
) => CssOrderTie[];
export declare const tieKey: (tie: CssOrderTie) => string;
