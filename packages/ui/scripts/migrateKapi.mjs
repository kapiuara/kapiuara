// Migra los call sites de @kapiuara/ui de una versión vieja a la actual.
//
// La librería no mantiene compatibilidad entre versiones y no deja alias: cuando una prop cambia
// de nombre, el nombre viejo deja de existir. En TypeScript eso lo frena el typecheck. En
// JavaScript no lo frena NADA: `variant="primary"` en un `KapiButton` deja de ser un valor
// conocido, el componente cae a su aspecto por defecto, y lo que se ve es un botón contorneado
// donde había uno relleno. Sin error, sin warning, sin una línea en consola.
//
// Pasó de verdad, migrando un portal real: el botón «Guardar» cambió de relleno a contorno y
// costó una bisección encontrarlo. Este codemod existe por eso: la librería ya traía uno para
// migrar DESDE Mantine y no tenía ninguno para sus propios renombres, que es al revés de como
// debería ser.
//
// La tabla sale del CHANGELOG, sección «Quitado (rompe)» de la 0.26.0 y la 0.27.0.

import ts from "typescript";
import { listSourceFiles, unifiedDiff } from "./migrateMantine.mjs";

export { listSourceFiles, unifiedDiff };

export const KAPI = "@kapiuara/ui";

/** Los seis tonos. Un `variant` combinado los nombra al final: `outline-danger`, `tonal-success`. */
const TONOS = ["neutral", "primary", "success", "info", "warning", "danger"];

/** Las formas de `KapiButton` / `KapiMenuButton`. */
const FORMAS = ["solid", "outline", "tonal", "ghost"];

/**
 * `variant` combinado -> `{ tone, variant }`. Se genera y no se escribe a mano: la tabla del
 * CHANGELOG lista cuatro ejemplos y la regla es la misma para las 24 combinaciones.
 */
export const VARIANT_BOTON = new Map([
  // Lo generado va PRIMERO y los casos especiales después: en un `Map` la última entrada con la
  // misma clave gana, y `tonal` es a la vez una forma y un combinado viejo.
  ...FORMAS.map((f) => [f, { variant: f }]),
  ...FORMAS.flatMap((f) => TONOS.map((t) => [`${f}-${t}`, { tone: t, variant: f }])),
  ...TONOS.map((t) => [t, { tone: t }]),
  // `default` era el botón neutro sólido, que hoy es el que sale sin pedir nada.
  ["default", {}],
  ["primary", { tone: "primary" }],
  // `tonal` SOLO, sin color, era el tonal primario y no el tonal neutro.
  ["tonal", { tone: "primary", variant: "tonal" }]
]);

/**
 * Renombres de prop por componente. `null` como destino significa que la prop se borra porque su
 * valor pasó a ser el único posible.
 */
export const PROPS = new Map([
  ["KapiAlert", new Map([["variant", "tone"]])],
  ["KapiConfirm", new Map([["variant", "tone"]])],
  ["KapiAvatar", new Map([["color", "tone"]])],
  ["KapiAvatarGroup", new Map([["color", "tone"]])],
  ["KapiCountdown", new Map([["badgeTone", "badgeVariant"]])],
  ["KapiChatDivider", new Map([["tone", "variant"]])]
]);

/** Tipos exportados que cambiaron de nombre. */
export const TIPOS = new Map([
  ["KapiAlertVariant", "KapiAlertTone"],
  ["KapiConfirmVariant", "KapiConfirmTone"],
  ["KapiAlertDialogVariant", "KapiAlertDialogTone"],
  ["KapiAvatarColor", "KapiAvatarTone"],
  ["KapiSegmentedColor", "KapiSegmentedTone"],
  ["KapiBadgeVariant", "KapiTone"],
  ["KapiBadgeTone", "KapiBadgeAppearance"],
  ["KapiButtonVariant", "KapiButtonAppearance"],
  ["KapiLegacyButtonVariant", "KapiButtonAppearance"]
]);

/** El rojo se llama `danger`. `error` ya no es un alias. */
export const TONO_ERROR = new Map([
  ["error", "danger"],
  ["warn", "warning"],
  ["ok", "success"]
]);

const parse = (source, filename) =>
  ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

const nombreDeAtributo = (attr) => (ts.isJsxAttribute(attr) ? attr.name.getText() : "");

const literal = (attr) => {
  const v = attr.initializer;
  if (!v) return null;
  if (ts.isStringLiteral(v)) return v.text;
  if (ts.isJsxExpression(v) && v.expression && ts.isStringLiteral(v.expression)) return v.expression.text;
  return null;
};

const nombreDeElemento = (abre) => {
  const tag = abre.tagName;
  return ts.isIdentifier(tag) ? tag.text : tag.getText();
};

/**
 * Reescribe una fuente. Devuelve `{ text, changed, cambios, pendientes }`:
 * `cambios` describe lo aplicado y `pendientes` lo que hay que mirar a mano, con línea y motivo.
 */
export const migrateKapi = (source, { filename = "input.jsx" } = {}) => {
  const sinCambios = (extra = {}) => ({
    text: source,
    changed: false,
    cambios: [],
    pendientes: [],
    ...extra
  });
  if (!source.includes(KAPI)) return sinCambios();

  const sf = parse(source, filename);
  /** @type {{inicio: number, fin: number, texto: string}[]} */
  const ediciones = [];
  const cambios = [];
  const pendientes = [];

  const linea = (nodo) => sf.getLineAndCharacterOfPosition(nodo.getStart(sf)).line + 1;

  const reemplazar = (nodo, texto, descripcion) => {
    ediciones.push({ inicio: nodo.getStart(sf), fin: nodo.getEnd(), texto });
    cambios.push({ linea: linea(nodo), descripcion });
  };

  const visitarApertura = (abre) => {
    const comp = nombreDeElemento(abre);
    const attrs = abre.attributes.properties;

    // 1. `variant` combinado de botón -> `tone` + `variant`.
    if (comp === "KapiButton" || comp === "KapiMenuButton") {
      for (const attr of attrs) {
        if (nombreDeAtributo(attr) !== "variant") continue;
        const valor = literal(attr);
        if (valor === null) {
          pendientes.push({
            linea: linea(attr),
            que: `${comp} variant`,
            motivo: "el valor no es un texto literal, no se puede separar en tono y forma",
            consejo: "separalo a mano: el color va en `tone` y la forma en `variant`"
          });
          continue;
        }
        /*
         * `tonal` solo es AMBIGUO y no se toca: en la API vieja quería decir el tonal PRIMARIO y
         * en la nueva quiere decir el tonal NEUTRO. El mismo texto con dos sentidos según de qué
         * versión venga el archivo, y el codemod no tiene cómo saberlo. Adivinar acá es cambiar
         * un color sin que nadie lo pida, así que se reporta y lo decide quien migra.
         */
        if (valor === "tonal") {
          pendientes.push({
            linea: linea(attr),
            que: `${comp} variant="tonal"`,
            motivo: "ambiguo: antes era el tonal PRIMARIO y ahora es el tonal NEUTRO",
            consejo: 'si venís de 0.25 o anterior va `tone="primary" variant="tonal"`; si ya migraste, dejalo'
          });
          continue;
        }
        // Una forma que YA es de las nuevas, y no un combinado, no se toca.
        if (FORMAS.includes(valor) && !valor.includes("-")) continue;
        const destino = VARIANT_BOTON.get(valor);
        if (!destino) {
          pendientes.push({
            linea: linea(attr),
            que: `${comp} variant="${valor}"`,
            motivo: "no está en la tabla de renombres del CHANGELOG",
            consejo: "revisalo a mano contra la 0.26.0"
          });
          continue;
        }
        const partes = [
          destino.tone ? `tone="${destino.tone}"` : "",
          destino.variant ? `variant="${destino.variant}"` : ""
        ].filter(Boolean);
        reemplazar(
          attr,
          partes.join(" "),
          partes.length === 0
            ? `${comp}: \`variant="${valor}"\` se borra (hoy es el botón por defecto)`
            : `${comp}: \`variant="${valor}"\` -> \`${partes.join(" ")}\``
        );
      }
    }

    // 2. `KapiBadge` intercambió `tone` y `variant`: el color va en uno y la forma en el otro.
    if (comp === "KapiBadge") {
      for (const attr of attrs) {
        const n = nombreDeAtributo(attr);
        const valor = literal(attr);
        if (valor === null) continue;
        if (n === "variant" && TONOS.includes(valor)) {
          reemplazar(attr, `tone="${valor}"`, `KapiBadge: \`variant="${valor}"\` -> \`tone\``);
        } else if (n === "tone" && (valor === "solid" || valor === "subtle")) {
          reemplazar(attr, `variant="${valor}"`, `KapiBadge: \`tone="${valor}"\` -> \`variant\``);
        }
      }
    }

    // 3. Renombres simples de prop.
    const tabla = PROPS.get(comp);
    if (tabla) {
      for (const attr of attrs) {
        const n = nombreDeAtributo(attr);
        const nuevo = tabla.get(n);
        if (!nuevo || !ts.isJsxAttribute(attr)) continue;
        /*
         * El nombre Y el valor pueden estar mal a la vez: `variant="error"` tiene las dos cosas.
         * Arreglar sólo el nombre deja `tone="error"`, que tampoco existe — un renombre a medias
         * es peor que ninguno, porque parece hecho.
         */
        const valor = literal(attr);
        const valorNuevo = valor === null ? undefined : TONO_ERROR.get(valor);
        if (valorNuevo) {
          reemplazar(
            attr,
            `${nuevo}="${valorNuevo}"`,
            `${comp}: \`${n}="${valor}"\` -> \`${nuevo}="${valorNuevo}"\``
          );
          continue;
        }
        reemplazar(attr.name, nuevo, `${comp}: \`${n}\` -> \`${nuevo}\``);
      }
    }

    // 4. `danger: true` en ítems de menú ya no existe; hoy es `tone: "danger"`.
    // (Va por propiedades de objeto, abajo, porque son ítems y no atributos JSX.)

    // 5. El rojo se llama `danger`.
    for (const attr of attrs) {
      const n = nombreDeAtributo(attr);
      if (n !== "tone" && n !== "status" && n !== "badgeTone") continue;
      const valor = literal(attr);
      const nuevo = valor === null ? undefined : TONO_ERROR.get(valor);
      if (!nuevo) continue;
      reemplazar(
        attr,
        `${n}="${nuevo}"`,
        `${comp}: \`${n}="${valor}"\` -> \`${n}="${nuevo}"\` (el rojo se llama \`danger\`)`
      );
    }
  };

  const visitar = (nodo) => {
    if (ts.isJsxOpeningElement(nodo) || ts.isJsxSelfClosingElement(nodo)) visitarApertura(nodo);

    // `danger: true` dentro de un objeto de ítems.
    if (
      ts.isPropertyAssignment(nodo) &&
      ts.isIdentifier(nodo.name) &&
      nodo.name.text === "danger" &&
      nodo.initializer.kind === ts.SyntaxKind.TrueKeyword
    ) {
      reemplazar(nodo, 'tone: "danger"', '`danger: true` -> `tone: "danger"`');
    }

    // Tipos renombrados, en imports y en anotaciones.
    if (ts.isIdentifier(nodo)) {
      const nuevo = TIPOS.get(nodo.text);
      // Sólo si el identificador no es una propiedad de un objeto ajeno (`x.KapiAlertVariant`).
      if (nuevo && !(ts.isPropertyAccessExpression(nodo.parent) && nodo.parent.name === nodo)) {
        reemplazar(nodo, nuevo, `tipo \`${nodo.text}\` -> \`${nuevo}\``);
      }
    }

    ts.forEachChild(nodo, visitar);
  };
  visitar(sf);

  if (ediciones.length === 0) return sinCambios({ pendientes });

  // De atrás para adelante, así los offsets de las ediciones anteriores siguen valiendo.
  ediciones.sort((a, b) => b.inicio - a.inicio);
  let texto = source;
  for (const e of ediciones) texto = texto.slice(0, e.inicio) + e.texto + texto.slice(e.fin);

  return { text: texto, changed: texto !== source, cambios, pendientes };
};
