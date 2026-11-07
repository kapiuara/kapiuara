import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProgramFromConfig, extractPropsDoc } from "./propsDoc.mjs";

/*
 * Las convenciones de API, hechas gate.
 *
 * Por qué existe. El resto de las convenciones del design system ya se sostienen solas:
 * `publicApi.test.ts` fija los exports nombre por nombre, `cssOwnership` impide dos dueños de una
 * clase, `tokensSource` prohíbe declarar tokens fuera del paquete, `gapSource` caza un largo sin
 * unidad, `deprecationPointer` exige que un `@deprecated` diga con qué reemplazarlo. Todo eso es
 * mecánico y está cubierto.
 *
 * Lo que NO estaba cubierto es justo lo que define cómo se SIENTE usar la librería: que `tone`
 * sea siempre un color, que el contrato de apertura de un overlay sea el mismo en todos, que
 * `onChange` entregue el valor salvo cuando el componente es un `<input>` de verdad. Esas reglas
 * estaban escritas en CLAUDE.md y sostenidas por disciplina, no por un test.
 *
 * Y la disciplina ya falló una vez: `KapiChatDivider` usaba `tone="day" | "unread"`, que no es un
 * color, y pasó todos los gates durante meses porque ninguno miraba eso. Una convención que nadie
 * verifica es una convención que se erosiona; este archivo la convierte en un error de CI.
 *
 * `propsDocCoverage.test.mjs` verifica que cada prop TENGA descripción. Este verifica que cada
 * prop CUMPLA la convención. Comparten el mismo extractor, que ya resuelve los literales detrás
 * de un alias de tipo (`literals`) y resume el passthrough nativo (`native`).
 *
 * Cómo agregar una excepción: va al mapa que corresponda, con el motivo escrito. Una excepción
 * sin motivo no sirve de nada dentro de seis meses, que es exactamente el problema que este
 * archivo vino a resolver.
 */

const PKG = join(import.meta.dirname, "..");
const SRC = join(PKG, "src") + "/";

/**
 * Valores que puede tomar un color semántico. Son los de `KapiTone` (`src/components/tone.ts`)
 * más `error`, el alias viejo de `danger` que todavía se acepta, y `auto`, con el que
 * `KapiAvatar` deriva el color del nombre.
 */
const TONOS = new Set(["neutral", "primary", "success", "info", "warning", "danger", "error", "auto"]);

/** Vocabulario de tamaño. `full` sólo lo usan los modales, que ocupan la pantalla entera. */
const TAMANOS = new Set(["sm", "md", "lg", "full"]);

/**
 * Props `tone` que aceptan valores que no son un color, con el motivo. Las props `@deprecated` no
 * entran acá: son el eje viejo por definición y el gate las saltea solo.
 */
const TONO_EXENTO = new Map([
  [
    "KapiBadge.tone",
    "retrocompatibilidad: antes de la convergencia el color iba en `variant` y la forma en " +
      "`tone`, así que las dos props siguen aceptando los dos ejes hasta 1.0. `resolveBadgeLook` " +
      "decide cuál es cuál."
  ],
  [
    "KapiConfirm.tone",
    "`question` es el rol semántico de un diálogo que pregunta (el default, sin color de alarma). " +
      "Es un tono de verdad, sólo que propio de este componente."
  ]
]);

/**
 * Componentes con `open` que no siguen el contrato de overlay, con el motivo. Son los que tienen
 * `open` sin SER un overlay descartable.
 */
const APERTURA_EXENTA = new Map([
  [
    "KapiLoading",
    "el usuario no puede cerrarlo: tapa la pantalla mientras algo carga y lo baja quien lo subió. " +
      "La convención pide `onClose` sólo si el usuario puede cerrar."
  ],
  [
    "KapiRailAccount",
    "no es un overlay: es el botón que lo dispara. Su `open` sólo alimenta `aria-expanded`; el " +
      "menú lo pone la app (normalmente `KapiAccountMenu`, que sí tiene `open`/`onClose`)."
  ]
]);

/** Primer parámetro declarado de una prop función, o `null` si no se puede leer. */
const primerParametro = (type) => {
  const m = /\(([^)]*)\)\s*=>/.exec(type ?? "");
  if (!m) return null;
  const arg = m[1].split(",")[0]?.trim();
  if (!arg) return null;
  const i = arg.indexOf(":");
  return i === -1 ? arg : arg.slice(i + 1).trim();
};

const leerComponentes = () => {
  const program = createProgramFromConfig(join(SRC, "index.ts"), join(PKG, "tsconfig.json"));
  const { components } = extractPropsDoc(program, join(SRC, "index.ts"), { root: SRC });
  expect(components.length).toBeGreaterThan(0);
  return components;
};

/** Props propias que siguen vivas (una `@deprecated` es un alias y no se juzga por la convención). */
const vivas = (component) => component.props.filter((p) => !p.deprecated);

/**
 * Tipos nativos cuyo `onChange` es el del propio elemento: son los tres controles de formulario
 * que React tipa con su propio `onChange`, así que el componente lo reenvía tal cual.
 */
const PASSTHROUGH_DE_CONTROL = ["InputHTMLAttributes", "TextareaHTMLAttributes", "SelectHTMLAttributes"];

/**
 * Mensaje si el componente rompe el contrato de `onChange`, o `null` si lo cumple.
 *
 * Vive aparte y es puro para poder probarlo con componentes sintéticos, y esa prueba no es un
 * lujo: la primera versión de esta regla detectaba el evento con `/\bEvent</`, y ese `\b` no
 * matchea nunca —en `ChangeEvent<…>` no hay límite de palabra entre la `e` y la `E`—, así que el
 * gate pasaba en verde sin mirar un solo componente. Un gate que no puede fallar no es un gate.
 */
export const violaContratoDeOnChange = (component) => {
  const onChange = vivas(component).find((p) => p.name === "onChange");
  if (!onChange) return null;
  const arg = primerParametro(onChange.type);
  if (!arg || !/Event</.test(arg)) return null;
  if (component.native?.sources?.some((s) => PASSTHROUGH_DE_CONTROL.includes(s))) return null;
  return (
    `${component.name}.onChange entrega \`${arg}\` sin ser un envoltorio de un control nativo ` +
    `(${component.file}). Entregá el valor ya tipado, o declará el passthrough de ` +
    `\`${PASSTHROUGH_DE_CONTROL.join("` / `")}\`.`
  );
};

describe("convenciones de API", () => {
  const components = leerComponentes();

  it("`tone` siempre es un color semántico", () => {
    const malas = [];
    for (const c of components) {
      for (const p of vivas(c)) {
        if (!/^tone$|Tone$/.test(p.name) || !p.literals?.length) continue;
        if (TONO_EXENTO.has(`${c.name}.${p.name}`)) continue;
        const ajenos = p.literals.filter((v) => !TONOS.has(v));
        if (ajenos.length) {
          malas.push(
            `${c.name}.${p.name} acepta [${ajenos.join(" | ")}], que no son colores (${c.file}). ` +
              `Un eje que no es color se llama \`variant\`; si de verdad es un color, sumalo a ` +
              `\`KapiTone\` en src/components/tone.ts.`
          );
        }
      }
    }
    expect(malas).toEqual([]);
  });

  it("un overlay se abre y se cierra siempre igual", () => {
    // Dos contratos, y cuál toca lo decide si el componente sabe manejar su propio estado:
    // con `defaultOpen` es la tríada genérica `open`/`defaultOpen`/`onOpenChange`; sin él, la app
    // es la dueña y avisa con `onClose`. Mezclarlos deja al consumidor adivinando.
    const malas = [];
    for (const c of components) {
      const n = vivas(c).map((p) => p.name);
      if (!n.includes("open") || APERTURA_EXENTA.has(c.name)) continue;
      const sinControlar = n.includes("defaultOpen");
      const onOpenChange = n.includes("onOpenChange");
      const onClose = n.includes("onClose");
      const problema = sinControlar
        ? !onOpenChange
          ? "tiene `defaultOpen` pero no `onOpenChange`"
          : onClose
            ? "mezcla los dos contratos: tiene `defaultOpen` y `onClose`"
            : null
        : !onClose
          ? "tiene `open` sin `defaultOpen` ni `onClose`, así que nadie puede enterarse del cierre"
          : null;
      if (problema) malas.push(`${c.name} ${problema} (${c.file}).`);
    }
    expect(malas).toEqual([]);
  });

  it("`onChange` entrega el valor, salvo en los envoltorios de un control nativo", () => {
    // Un compuesto entrega lo que el consumidor eligió ya tipado; un envoltorio de un control
    // nativo entrega el evento, como lo haría el elemento pelado. La diferencia se nota al
    // escribir el handler, así que la regla es que se pueda deducir de qué componente es.
    expect(components.map(violaContratoDeOnChange).filter(Boolean)).toEqual([]);
  });

  it("la regla de `onChange` puede fallar de verdad", () => {
    // Prueba del gate, no de la librería: si la regla deja de detectar un evento de React, la
    // prueba de arriba sigue en verde y nadie se entera. Acá se le dan casos a mano.
    const falso = (type, sources) => ({
      name: "KapiFalso",
      file: "falso.tsx",
      native: { sources },
      props: [{ name: "onChange", type }]
    });

    // Detecta: evento de React en un componente que no envuelve un control nativo.
    expect(violaContratoDeOnChange(falso("(event: ChangeEvent<HTMLDivElement>) => void", []))).toMatch(
      /KapiFalso\.onChange/
    );
    expect(violaContratoDeOnChange(falso("(event: React.FormEvent<HTMLFormElement>) => void", []))).toMatch(
      /KapiFalso\.onChange/
    );

    // Deja pasar: los tres envoltorios de control nativo, y cualquier `onChange` de valor.
    expect(
      violaContratoDeOnChange(
        falso("(event: ChangeEvent<HTMLInputElement>) => void", ["InputHTMLAttributes"])
      )
    ).toBeNull();
    expect(
      violaContratoDeOnChange(
        falso("(event: ChangeEvent<HTMLTextAreaElement>) => void", ["TextareaHTMLAttributes"])
      )
    ).toBeNull();
    expect(violaContratoDeOnChange(falso("(value: string) => void", []))).toBeNull();
  });

  it("`size` usa un solo vocabulario", () => {
    const malas = [];
    for (const c of components) {
      for (const p of vivas(c)) {
        if (p.name !== "size" || !p.literals?.length) continue;
        const ajenos = p.literals.filter((v) => !TAMANOS.has(v));
        if (ajenos.length) {
          malas.push(
            `${c.name}.size acepta [${ajenos.join(" | ")}] (${c.file}). El vocabulario es ` +
              `${[...TAMANOS].join(" · ")}; un subconjunto está bien, un nombre nuevo no.`
          );
        }
      }
    }
    expect(malas).toEqual([]);
  });

  it("cada excepción nombra el componente que la pide", () => {
    // Una excepción que sobrevive al componente que la justificaba es ruido que nadie borra.
    const nombres = new Set(components.map((c) => c.name));
    const huerfanas = [
      ...[...TONO_EXENTO.keys()].map((k) => k.split(".")[0]),
      ...APERTURA_EXENTA.keys()
    ].filter((n) => !nombres.has(n));
    expect(huerfanas).toEqual([]);
  });
});
