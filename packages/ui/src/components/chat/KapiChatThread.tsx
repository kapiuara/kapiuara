import { useCallback, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { assignRef } from "../inputs/fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiNavBadge } from "../navigation/KapiNavBadge";
import { isAtScrollEnd, shouldFollowBottom } from "./chatLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CHAT_THREAD_SLOTS } from "./chatThreadSlots";
import "./chat.css";

/** Textos de la píldora de mensajes nuevos. */
export type KapiChatThreadLabels = {
  /** Texto de la píldora (el número de nuevos va aparte, en el badge). */
  unseen: string;
  /** Acción de la píldora: bajar al final del hilo. */
  toBottom: string;
};

export const DEFAULT_CHAT_THREAD_LABELS: KapiChatThreadLabels = {
  unseen: "Mensajes nuevos",
  toBottom: "Ir al final del hilo"
};

/** Partes de `KapiChatThread` que acepta `classNames` (`root`, `scroll`, `content`, `pill`). */
export type KapiChatThreadClassNames = KapiClassNames<"chatThread">;

/**
 * Atributos nativos (`className`, `style`, `id`, `data-*`…) van al contenedor; el contenido scrollea en
 * una zona interior enfocable (`ref`).
 */
export type KapiChatThreadProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Los renglones del hilo (burbujas y separadores), en orden. */
  children: ReactNode;
  /** Mensajes nuevos que el usuario todavía no vio; con el hilo despegado del fondo dibuja la píldora. @default 0 */
  unseen?: number | undefined;
  /** Cambiá este valor para bajar al fondo sí o sí (p. ej. al enviar un mensaje propio). */
  followKey?: string | number | undefined;
  /** Avisa cuando el usuario llega al fondo o se despega de él. */
  onAtBottomChange?: ((atBottom: boolean) => void) | undefined;
  /** Textos de la píldora de mensajes nuevos (clave `chatThread`). */
  labels?: KapiLabelsOverride<KapiChatThreadLabels> | undefined;
  /** Ref al elemento que scrollea. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `scroll`, `content`, `pill`). Se suman a las propias. */
  classNames?: KapiChatThreadClassNames | undefined;
};

/**
 * Hilo de chat que scrollea: sigue al fondo cuando entra contenido (salvo que el usuario haya subido a
 * leer), baja siempre al cambiar `followKey` y muestra una píldora con los mensajes nuevos cuando está
 * despegado del fondo. La detección de scroll es `useScrollEdges` (`edges.end === false` es "al fondo").
 */
export const KapiChatThread = ({
  children,
  unseen = 0,
  followKey,
  onAtBottomChange,
  labels,
  ref,
  className,
  classNames,
  ...rest
}: KapiChatThreadProps) => {
  const tx = useLabels("chatThread", DEFAULT_CHAT_THREAD_LABELS, labels);
  const { ref: scrollRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const contentRef = useRef<HTMLDivElement>(null);
  const atBottom = !edges.end;

  // "Pegado al fondo", leído de los eventos de scroll y no del estado de React. Cuando cambia un tamaño,
  // `useScrollEdges` actualiza `edges` antes de que corran los ResizeObserver de acá, así que ese estado
  // ya diría "despegado" justo cuando hay que decidir si seguir al fondo. Un cambio de tamaño no emite
  // `scroll`: este ref conserva lo que el usuario dejó. Mientras el propio hilo baja (`following`), los
  // eventos intermedios de un scroll suave no cuentan; cualquier gesto del usuario lo corta.
  const stuck = useRef(true);
  const following = useRef(false);

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node;
      assignRef(ref, node);
    },
    [scrollRef, ref]
  );

  const scrollToBottom = useCallback(
    (instant: boolean) => {
      const el = scrollRef.current;
      if (!el) return;
      const behavior: ScrollBehavior = instant || prefersReducedMotion(el) ? "auto" : "smooth";
      stuck.current = true;
      following.current = !isAtScrollEnd(el);
      if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior });
      else el.scrollTop = el.scrollHeight;
    },
    [scrollRef]
  );

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const end = isAtScrollEnd(el);
      if (following.current) {
        if (end) following.current = false;
        return;
      }
      stuck.current = end;
    };
    const userTakesOver = () => {
      following.current = false;
    };
    const gestures = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    el.addEventListener("scroll", onScroll, { passive: true });
    gestures.forEach((g) => el.addEventListener(g, userTakesOver, { passive: true }));
    return () => {
      el.removeEventListener("scroll", onScroll);
      gestures.forEach((g) => el.removeEventListener(g, userTakesOver));
    };
  }, [scrollRef]);

  // Un hilo recién montado empieza en el último mensaje, sin animar.
  useLayoutEffect(() => {
    scrollToBottom(true);
  }, [scrollToBottom]);

  // Crece el contenido: baja sólo si el usuario estaba al fondo.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (shouldFollowBottom({ atBottom: stuck.current, outgoing: false })) scrollToBottom(false);
    });
    ro.observe(content);
    return () => ro.disconnect();
  }, [scrollToBottom]);

  // Se achica la zona visible (teclado del celular, panel o ventana más bajos): si estaba al fondo, sigue
  // ahí. Sin esto el último mensaje queda tapado, porque el contenido no cambió de tamaño. Sin animar: es
  // mantener la posición, no un movimiento.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (stuck.current) scrollToBottom(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [scrollRef, scrollToBottom]);

  // `followKey` cambia (no en el primer render): baja sí o sí.
  const lastKey = useRef(followKey);
  useLayoutEffect(() => {
    if (Object.is(lastKey.current, followKey)) return;
    lastKey.current = followKey;
    if (shouldFollowBottom({ atBottom: stuck.current, outgoing: true })) scrollToBottom(false);
  }, [followKey, scrollToBottom]);

  // Avisa sólo cuando el valor cambia, no en cada scroll.
  const reported = useRef(true);
  useLayoutEffect(() => {
    if (reported.current === atBottom) return;
    reported.current = atBottom;
    onAtBottomChange?.(atBottom);
  }, [atBottom, onAtBottomChange]);

  const showPill = !atBottom && unseen > 0;
  return (
    <div {...rest} {...slot(CHAT_THREAD_SLOTS, "root", classNames, className)}>
      <div ref={setRefs} {...slot(CHAT_THREAD_SLOTS, "scroll", classNames)} tabIndex={0}>
        <div ref={contentRef} {...slot(CHAT_THREAD_SLOTS, "content", classNames)}>
          {children}
        </div>
      </div>
      {showPill && (
        <button
          type="button"
          {...slot(CHAT_THREAD_SLOTS, "pill", classNames)}
          aria-label={`${tx.unseen}: ${unseen}. ${tx.toBottom}`}
          onClick={() => scrollToBottom(false)}
        >
          <span aria-hidden="true">{tx.unseen}</span>
          <KapiNavBadge value={unseen} announce={false} />
        </button>
      )}
    </div>
  );
};
