import { useEffect, useRef } from "react";
import { matchesHotkey, parseHotkey } from "./hotkeyLogic";

export type UseHotkeyOptions = {
  /** Listen only while true. Default true. */
  enabled?: boolean | undefined;
  /** Call `preventDefault()` on a match (blocks e.g. the browser's Ctrl+K). Default true. */
  preventDefault?: boolean | undefined;
  /** Also fire while typing in inputs, textareas or contenteditable. Default true when the combo has a modifier, false otherwise. */
  allowInInputs?: boolean | undefined;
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
  const { enabled = true, preventDefault = true, allowInInputs } = options;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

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
