import type { HTMLAttributes, ReactNode, Ref } from "react";
import { KapiCopyButton } from "../inputs/KapiCopyButton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CODE_BLOCK_SLOTS } from "./codeBlockSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import "./KapiCodeBlock.css";

/** Textos de `KapiCodeBlock`; se pisan con `labels` o el `KapiLocaleProvider`. */
export type KapiCodeBlockLabels = {
  /** Nombre accesible de la región, con `{lang}` = el lenguaje si se pasó. */
  region: string;
};

export const DEFAULT_CODE_BLOCK_LABELS: KapiCodeBlockLabels = {
  region: "Bloque de código {lang}"
};

/** Tamaño de la barra de `KapiCodeBlock` (título y botón de copiar). */
export type KapiCodeBlockSize = "sm" | "md";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<figure>` raíz. */
export type KapiCodeBlockProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
  /** Ref al `<figure>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** El código, tal cual. Es lo que se copia, aunque `children` dibuje otra cosa. */
  code: string;
  /**
   * El código ya resaltado. Sin esto se dibuja `code` plano.
   *
   * El resaltado lo inyecta la app a propósito: un highlighter adentro rompería la regla de cero
   * dependencias de runtime, y además cada app ya tiene el suyo. Lo que se COPIA sigue saliendo de
   * `code`, así que el resaltado nunca puede ensuciar el portapapeles.
   */
  children?: ReactNode;
  /**
   * Lenguaje, para el rótulo y el `data-lang`. No cambia el dibujo. El `<pre>` entra al orden del
   * tab (una línea larga scrollea y el teclado tiene que poder llegar) con el mismo nombre.
   */
  lang?: string | undefined;
  /** Título sobre el bloque (nombre de archivo, ruta). */
  title?: ReactNode;
  /** Oculta el botón de copiar. @default false */
  noCopy?: boolean | undefined;
  /** Avisa el resultado REAL de copiar: `true` sólo si el portapapeles aceptó. */
  onCopy?: ((ok: boolean) => void) | undefined;
  /** Numera las líneas. @default false */
  lineNumbers?: boolean | undefined;
  /**
   * Tamaño de la barra: `sm` la compacta (menos relleno y un botón de copiar más chico), para
   * documentos con muchos bloques cortos. El código no cambia de tamaño.
   * @default "md"
   */
  size?: KapiCodeBlockSize | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiCodeBlockLabels> | undefined;
  /** Clases por parte (`root`, `bar`, `title`, `copy`, `pre`, `numbers`, `code`). */
  classNames?: KapiClassNames<"codeBlock"> | undefined;
};

/**
 * Bloque de código con botón de copiar.
 *
 * Dos cosas que no se deducen del markup. **Lo que se copia es `code`, no lo que se ve**: si la
 * app inyecta su resaltado por `children`, el portapapeles igual recibe el texto limpio, sin los
 * `<span>` del highlighter ni los números de línea. Y **el botón confirma sólo si copió de
 * verdad**, porque usa `KapiCopyButton`: en http sin TLS el portapapeles no existe y un «Copiado»
 * ahí sería mentira.
 */
export function KapiCodeBlock({
  code,
  children,
  lang,
  title,
  noCopy = false,
  onCopy,
  lineNumbers = false,
  size = "md",
  labels,
  classNames,
  className,
  ...rest
}: KapiCodeBlockProps) {
  const tx = useLabels("codeBlock", DEFAULT_CODE_BLOCK_LABELS, labels);
  const lineas = lineNumbers ? code.split("\n") : null;
  const name = tx.region.replace("{lang}", lang ?? "").trim();
  return (
    <figure
      {...rest}
      {...slot(CODE_BLOCK_SLOTS, "root", classNames, size === "sm" && "kapi-codeblock--sm", className)}
      data-lang={lang}
      aria-label={name}
    >
      {(title !== undefined || !noCopy) && (
        <figcaption {...slot(CODE_BLOCK_SLOTS, "bar", classNames)}>
          <span {...slot(CODE_BLOCK_SLOTS, "title", classNames)}>{title}</span>
          {!noCopy && (
            <KapiCopyButton
              value={code}
              size="sm"
              variant="ghost"
              {...(onCopy ? { onCopy } : {})}
              {...slot(CODE_BLOCK_SLOTS, "copy", classNames)}
            />
          )}
        </figcaption>
      )}
      {/* Focusable with a name: a long line scrolls the `<pre>` sideways, and without focus the
          keyboard cannot reach the end of it (axe `scrollable-region-focusable`). `group` and not
          `region`: two blocks of the same language would repeat a landmark name. */}
      <pre {...slot(CODE_BLOCK_SLOTS, "pre", classNames)} tabIndex={0} role="group" aria-label={name}>
        {lineas && (
          // `aria-hidden`: los números son orientación visual; leerlos intercalados con el código
          // convierte el bloque en una lista de cifras.
          <span {...slot(CODE_BLOCK_SLOTS, "numbers", classNames)} aria-hidden="true">
            {lineas.map((_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </span>
        )}
        <code {...slot(CODE_BLOCK_SLOTS, "code", classNames)}>{children ?? code}</code>
      </pre>
    </figure>
  );
}
