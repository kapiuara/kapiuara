import { useEffect } from "react";
import { fontWarningMessage, missingFontFamilies, parseFontFamilyList } from "./fontCheckLogic";
import { computedStyleOf, docOf } from "./ownerDocument";

/** Los tokens de tipografía que pinta una raíz `.kapi`. */
const FONT_TOKENS = ["--kapi-font", "--kapi-font-heading"] as const;

/** Familias ya avisadas, por documento: una vez por familia aunque haya varias raíces. */
const warnedByDoc = new WeakMap<Document, Set<string>>();

/** `FontFaceSet` mínimo que se usa (jsdom no lo trae, y un navegador viejo puede no tener `check`). */
type FontSet = {
  ready?: Promise<unknown>;
  check?: (font: string) => boolean;
  forEach?: (cb: (face: { family: string; status: string }) => void) => void;
};

/**
 * ¿La familia está disponible? Declarada por la app con `@font-face` (y no falló), o instalada en el
 * sistema según `check`. Una declarada pero sin usar todavía está `unloaded` y `check` diría `false`:
 * por eso primero se miran las caras declaradas.
 */
const availability = (fonts: FontSet & { check: (font: string) => boolean }) => {
  const declared = new Set<string>();
  const failed = new Set<string>();
  fonts.forEach?.((face) => {
    const name = parseFontFamilyList(face.family)[0]?.toLowerCase();
    if (name === undefined) return;
    (face.status === "error" ? failed : declared).add(name);
  });
  return (family: string) => {
    const key = family.toLowerCase();
    if (declared.has(key)) return true;
    if (failed.has(key)) return false;
    return fonts.check(`16px "${family.replace(/["\\]/g, "\\$&")}"`);
  };
};

/**
 * Aviso de desarrollo: la tipografía de la raíz (`--kapi-font`, `--kapi-font-heading`) no cargó y el
 * texto sale en la genérica del sistema, que es un fallo que nadie ve. Espera a `document.fonts.ready`
 * del documento dueño de la raíz, avisa una vez por familia y no toca el render. En producción, en
 * SSR o sin `document.fonts.check`, no hace nada. Interno: lo usan `KapiRoot` y `KapiShell`.
 *
 * `fontKey` cambia cuando cambia la fuente de la raíz (la marca, la elección de la persona), para
 * volver a chequear.
 */
export const useFontCheck = (element: HTMLElement | null, fontKey: string): void => {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || element === null) return;
    const doc = docOf(element);
    const fonts = (doc as (Document & { fonts?: FontSet }) | null)?.fonts;
    if (!doc || !fonts || typeof fonts.check !== "function") return;
    let active = true;
    const run = () => {
      if (!active) return;
      try {
        const style = computedStyleOf(element);
        const isAvailable = availability(fonts as FontSet & { check: (font: string) => boolean });
        let warned = warnedByDoc.get(doc);
        if (!warned) warnedByDoc.set(doc, (warned = new Set()));
        for (const token of FONT_TOKENS) {
          const stack = style.getPropertyValue(token).trim() || element.style.getPropertyValue(token).trim();
          const missing = missingFontFamilies(stack, isAvailable);
          if (!missing) continue;
          const key = missing.join(",").toLowerCase();
          if (warned.has(key)) continue;
          warned.add(key);
          console.warn(fontWarningMessage(token, missing));
        }
      } catch {
        // Un chequeo de desarrollo nunca rompe la app.
      }
    };
    Promise.resolve(fonts.ready).then(run, () => {});
    return () => {
      active = false;
    };
  }, [element, fontKey]);
};
