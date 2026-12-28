import {
  useLayoutEffect,
  useRef,
  type HTMLAttributeAnchorTarget,
  type MouseEvent,
  type ReactNode
} from "react";
import { POINT_MENU_PLACEMENT } from "../../hooks/rightClick";
import type { KapiCloseReason } from "../closeReason";
import { usePlacement } from "../../hooks/usePlacement";
import { estimateMenuHeight } from "./menuButtonLogic";
import { MenuList } from "./menuList";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses, type KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CONTEXT_MENU_SLOTS } from "./contextMenuSlots";
import type { KapiMenuItemTone } from "../tone";
import type { KapiRender } from "../renderSlot";

export { menuItemClass } from "./menuList";
import "./KapiContextMenu.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useDismiss } from "../../hooks/useDismiss";
import { useFocusReturn } from "../../hooks/useFocusReturn";

/**
 * Ítem de un menú de acciones (KapiContextMenu, KapiMenuButton, menús de KapiTable y KapiShell): un
 * separador, un encabezado de sección o un ítem accionable. Los campos del ítem accionable se pueden
 * combinar (p. ej. `href` + `shortcut` + `description`), salvo `items`: un ítem con submenú solo abre
 * su submenú (no navega ni llama a `onClick`).
 */
export type KapiMenuItem =
  | { sep: true }
  | { sep?: false | undefined; header: string }
  | {
      sep?: false | undefined;
      /** Texto del ítem. Puede ser un nodo (ícono + texto, resaltado…): en ese caso conviene `textValue`. */
      label: ReactNode;
      /**
       * Texto plano del ítem cuando `label` no es un string: lo usa el typeahead y es el nombre
       * accesible (`aria-label`). Con `label` de texto no hace falta.
       */
      textValue?: string | undefined;
      /** Identificador estable: es la `key` de React y se publica como `data-menu-id` (tests, analítica). */
      id?: string | undefined;
      /** Ícono (lucide-react) antes del texto. */
      icon?: ReactNode | undefined;
      /**
       * Se llama al activar el ítem (click, Enter o Espacio), con el evento del click. Con `href`, un
       * `event.preventDefault()` cancela la navegación nativa: es el gancho para navegar con el router
       * de la app. El menú se cierra igual (salvo `keepOpen`).
       */
      onClick?: ((event?: MouseEvent<HTMLElement>) => void) | undefined;
      /** Color del ítem: `danger` para una acción destructiva (texto en el color de peligro). */
      tone?: KapiMenuItemTone | undefined;
      /** Atenuado y no ejecutable: anuncia `aria-disabled`, ignora click/Enter y las flechas lo saltean. */
      disabled?: boolean | undefined;
      /** Marca el ítem como el actual (la página o sección donde estás): `aria-current` y un acento visual. */
      current?: boolean | undefined;
      /**
       * Destino del ítem: se dibuja como enlace (`<a role="menuitem">`), así funcionan el clic del medio,
       * «Abrir en una pestaña nueva» y el Ctrl/Cmd+clic. Para navegar sin recargar, `onClick` con
       * `event.preventDefault()` y la navegación del router.
       */
      href?: string | undefined;
      /** `target` del enlace (solo con `href`). Con `"_blank"` suma el aviso de pestaña nueva (clave `link`). */
      target?: HTMLAttributeAnchorTarget | undefined;
      /** `rel` del enlace (solo con `href`). @default `"noopener noreferrer"` con `target="_blank"` */
      rel?: string | undefined;
      /** `download` del enlace (solo con `href`): `true` o el nombre sugerido del archivo. */
      download?: boolean | string | undefined;
      /**
       * El elemento que dibuja el ítem: el `<Link>` de tu router, para navegar sin recargar la página. El
       * ítem conserva `role="menuitem"` y el resto del contrato de teclado; las clases se unen, los estilos
       * se funden y los handlers corren los dos (primero el tuyo). La librería no le pone `href`, y `href`
       * se ignora si hay `render`. `onClick` se llama igual (después del tuyo) y el menú se cierra.
       */
      render?: KapiRender | undefined;
      /**
       * Atajo de teclado que se muestra a la derecha como pista y se anuncia con `aria-keyshortcuts`
       * (usa los nombres de tecla de ARIA: `Control+S`, `Shift+Delete`). Solo informa: no registra el
       * atajo (para eso, `useHotkey`).
       */
      shortcut?: string | undefined;
      /** Segunda línea en texto atenuado (descripción accesible del ítem, `aria-describedby`). */
      description?: ReactNode | undefined;
      /**
       * Estado de un ítem marcable: con `checked` (aunque sea `false`) el ítem es `menuitemcheckbox`
       * (o `menuitemradio` con `type: "radio"`), anuncia `aria-checked` y dibuja la marca. Es
       * controlado: `onClick` cambia el estado en la app.
       */
      checked?: boolean | undefined;
      /**
       * Tipo de ítem marcable. Los `"radio"` seguidos (entre separadores o encabezados) forman un grupo
       * de opción única: la app marca uno solo. @default `"checkbox"` cuando hay `checked`
       */
      type?: "checkbox" | "radio" | undefined;
      /**
       * Deja el menú abierto después de activar el ítem (útil para marcar varias opciones seguidas). Por
       * defecto todo ítem cierra el menú, como indica WAI-ARIA.
       */
      keepOpen?: boolean | undefined;
      /**
       * Submenú: el ítem anuncia `aria-haspopup="menu"`, muestra un chevron y abre los ítems al costado
       * (ArrowRight, Enter, Espacio, click o hover). ArrowLeft y Escape lo cierran y vuelven al ítem.
       */
      items?: KapiMenuItem[] | undefined;
    };

/**
 * Partes del menú que acepta `classNames` (`backdrop`, `item`, `header`, `separator`, `check`,
 * `text`, `label`, `description`, `shortcut`, `chevron`). El marcado de los ítems lo dibuja el
 * renderer compartido de todos los menús, así que estas partes son también las que emiten
 * `KapiMenuButton` y los `items` propios de `KapiAccountMenu`; el porqué está en
 * `contextMenuSlots.ts`.
 */
export type KapiContextMenuClassNames = KapiClassNames<"contextMenu">;

/** `className`/`style`/`id` van al menú (`role="menu"`); la posición calculada gana sobre `style`. */
export type KapiContextMenuProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta el menú (controlado). Con `false` no se monta nada. */
  open: boolean;
  /** Posición (clientX/clientY) donde se abrió; se clampea al viewport. */
  x: number;
  /** Coordenada vertical (clientY) donde se abrió; se clampea al viewport. */
  y: number;
  /** Ítems del menú, en orden (acciones y separadores). */
  items: readonly KapiMenuItem[];
  /** Pedido de cierre (Escape, click afuera o tras elegir un ítem). El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
  /** Nombre accesible del menú (`aria-label`). Sin la prop usa `labels.menu`. */
  "aria-label"?: string | undefined;
  /** Textos fijos (clave `contextMenu`). */
  labels?: KapiLabelsOverride<KapiContextMenuLabels> | undefined;
  /**
   * Clases por parte (`backdrop`, `item`, `header`, `separator`, `check`, `text`, `label`,
   * `description`, `shortcut`, `chevron`): `classNames={{ item: "mi-item" }}`. Se suman a las
   * propias, sin reemplazarlas. Cada parte además lleva `data-slot="contextMenu-<parte>"`.
   */
  classNames?: KapiContextMenuClassNames | undefined;
};

export type KapiContextMenuLabels = { menu: string };

export const DEFAULT_CONTEXT_MENU_LABELS: KapiContextMenuLabels = { menu: "Menú contextual" };

const MENU_WIDTH = 210;

/**
 * Menú contextual custom. Se abre con doble click derecho (ver
 * `useGlobalRightClick` / `useDragScroll({ onMenu })`). Controlado con `open` + `onClose`: cada
 * apertura monta el menú de cero (el foco va al primer ítem y vuelve al cerrar).
 */
export const KapiContextMenu = ({ open, ...props }: KapiContextMenuProps) =>
  open ? <ContextMenuList {...props} /> : null;

const ContextMenuList = ({
  x,
  y,
  items,
  onClose,
  className,
  classNames,
  style,
  id,
  ref,
  labels,
  "aria-label": ariaLabel
}: Omit<KapiContextMenuProps, "open">) => {
  const tx = useLabels("contextMenu", DEFAULT_CONTEXT_MENU_LABELS, labels);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuRefs = useMergedRefs(menuRef, ref);

  // Guarda dónde estaba el foco al montar (antes de que la lista lo lleve al primer ítem) y lo devuelve
  // al desmontar, salvo que ya se haya ido a otro lado (Tab).
  useFocusReturn(true, { container: menuRef, restoreOnDeactivate: "if-lost" });
  // Escape por la pila compartida: dentro de un modal cierra solo el menú, con el foco donde esté (con el
  // foco en el menú no llega a los ancestros de la app). El clic afuera es del backdrop, que además se
  // traga el clic (no llega a lo que está debajo).
  const onLayerKeyDown = useDismiss(true, {
    zones: [menuRef],
    outside: false,
    onDismiss: (reason) => onClose(reason)
  });

  // Motor único con ancla punto: tamaño medido (el estimado sólo mientras no hay medida), acotado en
  // ambos ejes y sin vuelta. Visible desde el primer render: el primer ítem toma el foco al montar.
  const { placement, maxHeight, update } = usePlacement({
    open: true,
    anchor: () => ({ x, y }),
    floatingRef: menuRef,
    estimate: { width: MENU_WIDTH, height: estimateMenuHeight(items) },
    ...POINT_MENU_PLACEMENT,
    hideUntilPlaced: false
  });
  useLayoutEffect(() => {
    update();
  }, [x, y, items.length, update]);
  const left = placement?.left ?? x;
  const top = placement?.top ?? y;

  return (
    <>
      <div
        {...slot(CONTEXT_MENU_SLOTS, "backdrop", classNames)}
        onMouseDown={() => onClose("outside")}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose("outside");
        }}
      />
      {/* left/top/width son dinámicos (posición del cursor): el único inline inevitable */}
      <MenuList
        ref={menuRefs}
        id={id}
        className={joinClasses("kapi-ctxmenu", className)}
        classNames={classNames}
        style={{
          ...style,
          left,
          top,
          width: MENU_WIDTH,
          transitionProperty: "none",
          ...(maxHeight === null ? null : { "--kapi-float-max": `${maxHeight}px` })
        }}
        aria-label={ariaLabel ?? tx.menu}
        items={items}
        focusRequest={1}
        onKeyDown={onLayerKeyDown}
        // Este `onClose` es sólo el Tab. `menuKeyboardLogic` da `returnFocus: false` para Tab y
        // `true` para Escape, y `MenuList` manda el `true` a `onKeyDown` (de ahí lo toma
        // `useDismiss`, que reporta `escape` más arriba). Un Tab se fue con el foco, así que es
        // `outside`, igual que un clic afuera; decir `escape` sería inventar una tecla.
        onClose={() => onClose("outside")}
        onActivate={(item, event) => {
          item.onClick?.(event);
          if (!item.keepOpen) onClose("item-selected");
        }}
      />
    </>
  );
};
