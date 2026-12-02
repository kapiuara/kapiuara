import type { HTMLAttributes, ReactNode, Ref } from "react";
import { NavHostContext } from "../navigation/navContext";
import { renderSlot, type KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import { APP_BAR_SLOTS } from "./appBarSlots";
import { compactMode, type KapiCompact } from "./appBarLogic";
import { gapValue, type KapiGap } from "./layoutPrimitives";
import { useReopenHost } from "./reopenBus";
import { ReopenBusButton } from "./reopenBusButton";
import { REOPEN_PRIORITY } from "./reopenBusLogic";
import "./KapiAppBar.css";

export type { KapiCompact } from "./appBarLogic";

/**
 * Partes de `KapiAppBar` que acepta `classNames`: `root`, `inner`, `leading`, `brand`, `title`,
 * `nav`, `end`, `actions` y `account`.
 */
export type KapiAppBarClassNames = { [P in keyof typeof APP_BAR_SLOTS.parts]?: string | undefined };

type OwnKeys = "title" | "children";

/** Los atributos nativos (`id`, `style`, `aria-*`, `data-*`…) van a la raíz. */
export type KapiAppBarProps = Omit<HTMLAttributes<HTMLElement>, OwnKeys> & {
  /** Ref a la raíz de la barra. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Antes de la marca: una hamburguesa, un «volver». Dentro de `KapiAppFrame`, en el celular, el
   * botón que reabre un `KapiContextSlot` plegado aparece acá solo, antes de lo que pongas: no hace
   * falta pasarlo ni reservarle lugar.
   */
  leading?: ReactNode;
  /** Logo del producto, a la izquierda del título. Si es una imagen, con `alt=""`: el nombre lo da `title`. */
  brand?: ReactNode;
  /**
   * Nombre del producto. En modo compacto se esconde a la vista pero sigue en el árbol de
   * accesibilidad, así el enlace de la marca conserva su nombre.
   */
  title?: ReactNode;
  /** Destino del logo y el título (normalmente el inicio): los vuelve un `<a href>` nativo. */
  brandHref?: string | undefined;
  /**
   * El elemento que dibuja el enlace de la marca: el `<Link>` de tu router (`brandRender={<Link to="/" />}`).
   * Gana sobre `brandHref`.
   */
  brandRender?: KapiRender | undefined;
  /**
   * Navegación, normalmente un `KapiNav` horizontal: adentro de la barra toma su alto entero y deja
   * su línea propia, así la barra del activo cae sobre el borde de abajo de la cabecera. En modo
   * compacto se esconde: en el celular la navegación va abajo o en un panel.
   */
  nav?: ReactNode;
  /** Herramientas a la derecha (lanzador de apps, notificaciones, tema, ayuda). Siguen en el celular. */
  actions?: ReactNode;
  /** Disparador de cuenta al final, normalmente un `KapiAccountButton`. */
  account?: ReactNode;
  /**
   * Ancho máximo del contenido de la barra, centrado: el de la columna de la página, así el logo
   * queda alineado con el borde del contenido. Número = px, string = largo CSS CON unidad. El fondo
   * y la línea de abajo siguen yendo de borde a borde.
   */
  maxWidth?: KapiGap | undefined;
  /**
   * Cuándo se compacta (esconde el título y la navegación; las herramientas quedan): `"auto"` en el
   * celular (≤ 768px), `true` siempre, `false` nunca.
   * @default "auto"
   */
  compact?: KapiCompact | undefined;
  /**
   * Elemento de la raíz. `div` porque lo normal es ponerla en el `header` de `KapiAppFrame`, que ya
   * es el `<header>`; suelta, `"header"` la vuelve el landmark de la página.
   * @default "div"
   */
  as?: "div" | "header" | undefined;
  /** Clases por parte: `classNames={{ title: "mi-titulo" }}`. Se suman a las propias. */
  classNames?: KapiAppBarClassNames | undefined;
};

/**
 * Cabecera de app al estilo de las de Google: marca a la izquierda, navegación opcional y, a la
 * derecha, herramientas y cuenta. Es la misma en todos los productos de la familia aunque cambie el
 * color: el alto, los espacios y la línea salen de los tokens.
 *
 * ```tsx
 * <KapiAppFrame
 *   header={
 *     <KapiAppBar
 *       brand={<img src={logo} alt="" />}
 *       title="Mi producto"
 *       brandRender={<Link to="/" />}
 *       nav={<KapiNav aria-label="Secciones" items={secciones} activeId={actual} />}
 *       actions={<KapiAppLauncher items={apps} onSelect={abrir} />}
 *       account={<KapiAccountButton user={usuario} menu={{ onLogout: salir }} />}
 *     />
 *   }
 * >
 *   <Outlet />
 * </KapiAppFrame>
 * ```
 */
export function KapiAppBar({
  ref,
  leading,
  brand,
  title,
  brandHref,
  brandRender,
  nav,
  actions,
  account,
  maxWidth,
  compact,
  as: Root = "div",
  className,
  classNames,
  style,
  ...rest
}: KapiAppBarProps) {
  const max = gapValue(maxWidth);
  const vars = (max === undefined ? {} : { "--kapi-appbar-max": max }) as Record<string, string>;
  const hasBrand = brand != null || title != null;
  const brandContent = (
    <>
      {brand}
      {title != null && <span {...slot(APP_BAR_SLOTS, "title", classNames)}>{title}</span>}
    </>
  );
  const brandAttrs = slot(APP_BAR_SLOTS, "brand", classNames);
  const isLink = brandRender !== undefined || brandHref !== undefined;
  // El botón de reabrir el panel plegado: lo publica `KapiContextSlot` por el bus de `KapiAppFrame`
  // (ver `reopenBus.ts`). Acá no tapa nada y no se va con el scroll.
  const reabrir = useReopenHost(REOPEN_PRIORITY.appBar);

  return (
    <Root
      {...rest}
      ref={ref as Ref<HTMLDivElement>}
      {...slot(APP_BAR_SLOTS, "root", classNames, className)}
      data-compact={compactMode(compact)}
      style={{ ...vars, ...style }}
    >
      <div {...slot(APP_BAR_SLOTS, "inner", classNames)}>
        {(leading != null || reabrir) && (
          <div {...slot(APP_BAR_SLOTS, "leading", classNames)}>
            {reabrir && <ReopenBusButton info={reabrir} className="kapi-paneltoggle" />}
            {leading}
          </div>
        )}
        {hasBrand &&
          (isLink ? (
            // La clase va en las propias (se UNE con la del `<Link>`); `data-slot` y el contenido no se negocian.
            renderSlot(
              brandRender,
              {
                className: brandAttrs.className,
                ...(brandRender === undefined ? { href: brandHref } : {})
              },
              { "data-slot": brandAttrs["data-slot"], children: brandContent },
              (props) => <a {...props} />
            )
          ) : (
            <div {...brandAttrs}>{brandContent}</div>
          ))}
        {nav != null && (
          <div {...slot(APP_BAR_SLOTS, "nav", classNames)}>
            <NavHostContext.Provider value="bar">{nav}</NavHostContext.Provider>
          </div>
        )}
        {(actions != null || account != null) && (
          <div {...slot(APP_BAR_SLOTS, "end", classNames)}>
            {actions != null && <div {...slot(APP_BAR_SLOTS, "actions", classNames)}>{actions}</div>}
            {account != null && <div {...slot(APP_BAR_SLOTS, "account", classNames)}>{account}</div>}
          </div>
        )}
      </div>
    </Root>
  );
}
