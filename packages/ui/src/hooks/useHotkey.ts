import { useEffect, useRef } from "react";
import { matchesHotkey, parseHotkey } from "./hotkeyLogic";
import { hotkeyRegistry } from "./hotkeyRegistry";

export type UseHotkeyOptions = {
  /** Listen only while true. Default true. */
  enabled?: boolean | undefined;
  /** Call `preventDefault()` on a match (blocks e.g. the browser's Ctrl+K). Default true. */
  preventDefault?: boolean | undefined;
  /** Also fire while typing in inputs, textareas or contenteditable. Default true when the combo has a modifier, false otherwise. */
  allowInInputs?: boolean | undefined;
  /**
   * What the shortcut does. Pass it to list the shortcut in `KapiShortcutsHelp`; without it the
   * shortcut still works but stays out of the help, because an entry with no description would be
   * a key with no explanation.
   */
  description?: string | undefined;
  /** Heading the shortcut is listed under in the help ("Navegación", "Edición"). */
  group?: string | undefined;
};

/**
 * Global keyboard shortcut. `combo` is `+`-separated: modifiers `mod` (Ctrl or Cmd), `ctrl`, `meta`/`cmd`,
 * `alt`, `shift`, then the key: `"mod+k"`, `"ctrl+shift+p"`, `"/"`. The handler may be an inline function.
 *
 * @example useHotkey("mod+k", () => setOpen((o) => !o));
 */
export const useHotkey = (
  combo: string,
  handler: (event: KeyboardEvent) => void,
  options: UseHotkeyOptions = {}
) => {
  const { enabled = true, preventDefault = true, allowInInputs, description, group } = options;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  // Se registra en la ayuda sólo mientras está activo: un atajo apagado que siguiera listado
  // prometería una tecla que no hace nada.
  useEffect(() => {
    if (!enabled || description === undefined) return undefined;
    return hotkeyRegistry.register({ combo, description, ...(group === undefined ? {} : { group }) });
  }, [combo, enabled, description, group]);

  useEffect(() => {
    if (!enabled) return undefined;
    const parsed = parseHotkey(combo);
    if (!parsed) return undefined;
    const hasModifier = parsed.mod || parsed.ctrl || parsed.meta || parsed.alt;
    const inInputsOk = allowInInputs ?? hasModifier;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || !matchesHotkey(event, parsed)) return;
      if (!inInputsOk) {
        const t = event.target;
        if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))
          return;
      }
      if (preventDefault) event.preventDefault();
      handlerRef.current(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [combo, enabled, preventDefault, allowInInputs]);
};
