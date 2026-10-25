// Types of the virtual module served by scripts/vitePropsDoc.mjs (see scripts/propsDoc.mjs).
declare module "virtual:kapi-props-doc" {
  export type PropDoc = {
    name: string;
    /** Type text as written in the source (`| undefined` stripped). */
    type: string;
    /**
     * The values of the prop's RESOLVED type when it is a union of string literals, else `null`.
     * `type` above is the text as written, so an alias like `KapiButtonVariant` hides its values;
     * esto los recupera para que el playground ofrezca la lista real en vez de una caja de texto.
     */
    literals: string[] | null;
    required: boolean;
    /** `@default` tag, else the destructuring default; `null` when none. */
    default: string | null;
    description: string;
    deprecated: string | null;
  };
  export type ComponentDoc = {
    name: string;
    description: string;
    deprecated: string | null;
    /** Path relative to `src/`. */
    file: string;
    props: PropDoc[];
    /** Native attributes passed through to the element, summarized; `null` when none. */
    native: { count: number; sources: string[] } | null;
  };
  export const PROPS_DOC: { components: ComponentDoc[] };
}
