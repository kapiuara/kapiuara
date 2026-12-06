import type { HTMLAttributes, ReactNode, Ref } from "react";
import { NavHostContext } from "../navigation/navContext";
import { renderSlot, type KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import { APP_BAR_SLOTS } from "./appBarSlots";
import { compactMode, type KapiCompact } from "./appBarLogic";
import { resolveContentWidth, type KapiContentWidth } from "./frameLogic";
import "./KapiAppBar.css";

export type { KapiCompact } from "./appBarLogic";

/** Cómo lleva la barra el color del sistema: nada, una franja arriba o el fondo entero en tono. */
export type KapiAppBarAccent = "none" | "stripe" | "tonal";

/**
 * Partes de `KapiAppBar` que acepta `classNames`: `root`, `inner`, `leading`, `brand`, `title`,
 * `nav`, `end`, `actions` y `account`.
 */
export type KapiAppBarClassNames = { [P in keyof typeof APP_BAR_SLOTS.parts]?: string | undefined };

type OwnKeys = "title" | "children";

/** Alineación vertical del contenido de `nav` en el alto de la barra. */
export type KapiAppBarNavAlign = "stretch" | "center" | "start" | "end";

/** Los atributos nativos (`id`, `style`, `aria-*`, `data-*`…) van a la raíz. */
export type KapiAppBarProps = Omit<HTMLAttributes<HTMLElement>, OwnKeys> & {
  /** Ref a la raíz de la barra. */
  ref?: Ref<HTMLElement> | undefined;
  /**
   * Antes de la marca: una hamburguesa, un «volver». La barra NO aloja el botón que reabre un
   * `KapiContextSlot` plegado: en el celular ese botón es siempre un flotante del propio slot.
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
   * compacto se esconde: en el celular la navegación va abajo o en un panel. Lo que va adentro se
   * estira al alto de la barra; con otro contenido (unas migas, un texto) céntralo con
   * `navAlign="center"`.
   */
  nav?: ReactNode;
  /**
   * Alineación vertical de lo que va en `nav`: `stretch` (el alto entero, para un `KapiNav`),
   * `center` (unas migas, un texto), `start` o `end`.
   * @default "stretch"
   */
  navAlign?: KapiAppBarNavAlign | undefined;
  /**
   * Búsqueda en la barra (un campo, un `KapiSearchTrigger`): va antes de las herramientas, con un
   * ancho tope (`--kapi-appbar-search-width`, default 32rem) y encoge si falta lugar. Sigue en el
   * celular.
   */
  search?: ReactNode;
  /**
   * Título corto que se ve SÓLO con la barra compacta, cuando el `title` se esconde (sigue para el
   * lector de pantalla, así que este es `aria-hidden`): el nombre del sitio junto a la marca en el
   * celular. Se corta con «…» si no entra.
   */
  shortTitle?: ReactNode;
  /** Herramientas a la derecha (lanzador de apps, notificaciones, tema, ayuda). Siguen en el celular. */
  actions?: ReactNode;
  /** Disparador de cuenta al final, normalmente un `KapiAccountButton`. */
  account?: ReactNode;
  /**
   * Ancho máximo del contenido de la barra, centrado: el de la columna de la página, así el logo
   * queda alineado con el borde del contenido. Número = px, string = largo CSS CON unidad. El fondo
   * y la línea de abajo siguen yendo de borde a borde. Acepta la misma escala que `contentWidth` de
   * `KapiAppFrame` (`"sm"` · `"md"` · `"lg"` · `"xl"`, los tokens `--kapi-width-*`), `"full"`, un
   * número (px) o un largo CSS con unidad.
   */
  maxWidth?: KapiContentWidth | undefined;
  /**
   * El color del sistema en la barra, para reconocer de un vistazo en qué sistema estás:
   * `"stripe"` dibuja una franja arriba (`--kapi-appbar-accent-size`, 3px) y `"tonal"` tiñe el fondo
   * (`--kapi-primary-soft`). Los dos salen de `--kapi-primary`, o sea del `accent` de la raíz; se
   * ajustan con `--kapi-appbar-accent` y `--kapi-appbar-tonal-bg`. `"none"` deja la barra neutra.
   * @default "none"
   */
  accent?: KapiAppBarAccent | undefined;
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
 * Variables CSS (en una raíz `.kapi`, en `brandTheme.tokens` o con `style`; nunca pisando
 * selectores): `--kapi-appbar-nav-align` alinea el contenido de `nav` en el alto de la barra
 * (`stretch` por defecto; `center` para unas migas o un texto suelto).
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
  navAlign,
  search,
  shortTitle,
  actions,
  account,
  maxWidth,
  compact,
  accent = "none",
  as: Root = "div",
  className,
  classNames,
  style,
  ...rest
}: KapiAppBarProps) {
  const max = resolveContentWidth(maxWidth);
  const vars = {
    ...(max === undefined ? {} : { "--kapi-appbar-max": max }),
    ...(navAlign === undefined ? {} : { "--kapi-appbar-nav-align": navAlign })
  } as Record<string, string>;
  const hasBrand = brand != null || title != null || shortTitle != null;
  const brandContent = (
    <>
      {brand}
      {title != null && <span {...slot(APP_BAR_SLOTS, "title", classNames)}>{title}</span>}
      {shortTitle != null && (
        <span {...slot(APP_BAR_SLOTS, "shortTitle", classNames)} aria-hidden="true">
          {shortTitle}
        </span>
      )}
    </>
  );
  const brandAttrs = slot(APP_BAR_SLOTS, "brand", classNames);
  const isLink = brandRender !== undefined || brandHref !== undefined;
  return (
    <Root
      {...rest}
      ref={ref as Ref<HTMLDivElement>}
      {...slot(APP_BAR_SLOTS, "root", classNames, className)}
      data-compact={compactMode(compact)}
      {...(accent === "none" ? {} : { "data-accent": accent })}
      style={{ ...vars, ...style }}
    >
      <div {...slot(APP_BAR_SLOTS, "inner", classNames)}>
        {leading != null && <div {...slot(APP_BAR_SLOTS, "leading", classNames)}>{leading}</div>}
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
        {search != null && <div {...slot(APP_BAR_SLOTS, "search", classNames)}>{search}</div>}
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
