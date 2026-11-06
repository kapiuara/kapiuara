import type { KapiSelectGroup, KapiSelectOption } from "@kapiuara/ui";
import type { ComponentDoc, PropDoc } from "virtual:kapi-props-doc";

/** `components/inputs/KapiButton.tsx` → `inputs`. */
export const categoryOf = (doc: ComponentDoc): string => doc.file.split("/").at(-2) ?? "otros";

/** Opciones del selector agrupadas por la carpeta del componente, igual que `src/components`. */
export const groupByCategory = (docs: ComponentDoc[]): KapiSelectGroup[] => {
  // `KapiSelectGroup["options"]` es de sólo lectura: se arma con un arreglo propio y mutable.
  const groups = new Map<string, { label: string; options: KapiSelectOption[] }>();
  for (const doc of docs) {
    const label = categoryOf(doc);
    const group = groups.get(label) ?? { label, options: [] };
    group.options.push({ value: doc.name, label: doc.name });
    groups.set(label, group);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
};

/**
 * Qué control le toca a cada prop del playground, decidido desde la doc generada.
 *
 * `none` no es un fallo: la mayoría de las props interesantes de esta librería reciben nodos,
 * funciones o arreglos, y un control genérico no puede inventarlos. Lleva el motivo para que la
 * vista lo diga en vez de mostrar una caja rota.
 */
export type PlaygroundControl =
  | { kind: "boolean" }
  | { kind: "choice"; options: string[] }
  | { kind: "text" }
  | { kind: "number" }
  | { kind: "none"; reason: string };

/** `children` se trata como texto: es lo que el 90% de los componentes espera en el playground. */
const TEXT_CHILDREN = /^(ReactNode|ReactElement|string)$/;

export const controlFor = (prop: PropDoc): PlaygroundControl => {
  // Los literales mandan sobre el texto del tipo: un alias esconde sus valores y éstos no.
  if (prop.literals && prop.literals.length > 0) return { kind: "choice", options: prop.literals };

  const type = prop.type.trim();
  if (type === "boolean") return { kind: "boolean" };
  if (type === "string") return { kind: "text" };
  if (type === "number") return { kind: "number" };
  if (prop.name === "children" && TEXT_CHILDREN.test(type)) return { kind: "text" };

  if (type.includes("=>")) return { kind: "none", reason: "es una función" };
  if (type.endsWith("[]") || type.startsWith("Array<")) return { kind: "none", reason: "es una lista" };
  if (type.startsWith("Ref<") || type === "Ref") return { kind: "none", reason: "es una ref" };
  if (type.includes("ReactNode") || type.includes("ReactElement"))
    return { kind: "none", reason: "recibe contenido" };
  return { kind: "none", reason: `no se puede editar desde acá (${type})` };
};

/** El valor que el componente arranca mostrando: el `@default` documentado si se puede leer. */
export const initialValue = (prop: PropDoc): string | number | boolean | undefined => {
  const raw = prop.default;
  if (raw === null) return undefined;
  if (raw === "true") return true;
  if (raw === "false") return false;
  const quoted = /^"(.*)"$|^'(.*)'$/.exec(raw);
  if (quoted) return quoted[1] ?? quoted[2] ?? "";
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return undefined;
};

/** `true` cuando el valor elegido es el que el componente ya usaría solo. */
const isDefault = (prop: PropDoc, value: unknown): boolean => {
  const base = initialValue(prop);
  if (base === undefined) return value === undefined || value === "" || value === false;
  return base === value;
};

const attribute = (name: string, value: unknown): string | null => {
  if (value === undefined || value === null || value === "") return null;
  if (value === true) return name;
  if (value === false) return `${name}={false}`;
  if (typeof value === "number") return `${name}={${value}}`;
  return `${name}="${String(value)}"`;
};

/**
 * El JSX que corresponde a los valores elegidos. Omite lo que ya es el default, porque copiar
 * `variant="default"` en el código del consumidor es ruido: lo que importa es lo que cambiaste.
 */
export const snippetFor = (component: string, values: Record<string, unknown>, props: PropDoc[]): string => {
  const children = values.children;
  const attrs: string[] = [];
  for (const prop of props) {
    if (prop.name === "children") continue;
    if (isDefault(prop, values[prop.name])) continue;
    const text = attribute(prop.name, values[prop.name]);
    if (text) attrs.push(text);
  }

  const open = attrs.length === 0 ? `<${component}` : `<${component} ${attrs.join(" ")}`;
  const body = typeof children === "string" && children !== "" ? String(children) : null;
  const oneLine = body ? `${open}>${body}</${component}>` : `${open} />`;
  if (oneLine.length <= 92 || attrs.length === 0) return oneLine;

  // Una línea por prop cuando no entra: así se lee y se copia igual.
  const indented = attrs.map((a) => `  ${a}`).join("\n");
  return body
    ? `<${component}\n${indented}\n>\n  ${body}\n</${component}>`
    : `<${component}\n${indented}\n/>`;
};
