// Lógica pura del modo mini del panel plegado (tira de íconos con tooltip).
import { isValidElement, type ReactNode } from "react";

/** Cómo queda el panel plegado: `hidden` lo oculta (con botón de reabrir); `mini` deja una tira de íconos. */
export type KapiPanelCollapsedMode = "hidden" | "mini";

/** El panel se dibuja en mini sólo plegado, con `collapsedMode="mini"` y fuera de móvil (ahí es un drawer). */
export const resolveMini = ({
  collapsedMode = "hidden",
  open,
  mobile
}: {
  collapsedMode?: KapiPanelCollapsedMode | "none" | undefined;
  open: boolean;
  mobile: boolean;
}): boolean => collapsedMode === "mini" && !open && !mobile;

/**
 * El panel no deja nada al plegar (ni tira ni botón de reabrir) sólo con `collapsedMode="none"`, plegado y fuera
 * de móvil: en móvil es un drawer y su botón de abrir sigue ahí, igual que con `hidden` y `mini`.
 */
export const resolveGone = ({
  collapsedMode = "hidden",
  open,
  mobile
}: {
  collapsedMode?: KapiPanelCollapsedMode | "none" | undefined;
  open: boolean;
  mobile: boolean;
}): boolean => collapsedMode === "none" && !open && !mobile;

/**
 * Texto plano de un `ReactNode` (para el tooltip y la inicial de un ítem cuya etiqueta es JSX). Sólo sigue
 * `children`: una etiqueta que es un componente que arma su texto desde otras props (p. ej. `<T id="…" />`)
 * da "" (en mini conviene pasar la etiqueta como texto o un ícono).
 */
export const nodeText = (node: ReactNode): string => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return "";
};

/** Inicial que reemplaza al ícono en mini: primera letra o dígito, en mayúscula. */
export const miniInitial = (text: string): string => text.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "";

/** Texto del tooltip en mini: el título y, si hay, el aviso ("Mi trabajo · 22 esperando tu acción"). */
export const miniTooltipLabel = (title: string, notice: string | null): string =>
  notice === null ? title : `${title} · ${notice}`;
