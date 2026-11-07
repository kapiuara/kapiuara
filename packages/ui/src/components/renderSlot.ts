import { cloneElement, isValidElement, type HTMLAttributes, type ReactElement } from "react";
import { joinClasses } from "./rootProps";

/*
 * Composición por slot: dejar que el consumidor elija el elemento que el componente dibuja.
 *
 * Por qué hace falta. La librería ya resuelve "esto es un link" con una prop `href` (lo hacen seis
 * componentes de navegación), pero un `href` sólo produce un `<a>` nativo. No alcanza para el caso
 * real más común: poner un `KapiButton` sobre el `<Link>` del router, que es un COMPONENTE, no un
 * elemento. Hoy eso obliga a copiar las clases a mano y queda desincronizado al primer cambio.
 *
 * El campo convergió en `render` (Base UI lo usa en lugar del `asChild` de Radix, y shadcn/ui lo
 * heredó al cambiar su primitiva por defecto). Acá se sigue esa forma.
 *
 * Cómo se fusionan las props, siguiendo la MISMA regla de passthrough que el resto de la librería
 * (ver "Passthrough nativo" en CLAUDE.md), para que `render` no estrene una filosofía aparte:
 *
 * - `className`: se unen las dos. La del componente va primero, así la del consumidor puede pisar
 *   con la misma especificidad.
 * - `style`: se funden; en una propiedad repetida gana la del consumidor.
 * - handlers: corren los dos, PRIMERO el del consumidor; si llama a `preventDefault`, el interno
 *   no corre. Es literalmente la regla que ya rige para `{...rest}`.
 * - el resto: gana lo del elemento del consumidor, salvo lo que el componente necesita para
 *   funcionar y pasa en `fijas` (rol, estado ARIA): eso no se negocia.
 */

/** Props que el componente calculó para su elemento. */
export type SlotProps = HTMLAttributes<HTMLElement> & Record<string, unknown>;

const esHandler = (clave: string, valor: unknown): valor is (e: unknown) => void =>
  typeof valor === "function" && /^on[A-Z]/.test(clave);

/** Encadena dos handlers: primero el del consumidor; si frena el evento, el interno no corre. */
export const chainHandlers = (
  delConsumidor: ((e: unknown) => void) | undefined,
  interno: ((e: unknown) => void) | undefined
): ((e: unknown) => void) | undefined => {
  if (!delConsumidor) return interno;
  if (!interno) return delConsumidor;
  return (event: unknown) => {
    delConsumidor(event);
    const e = event as { defaultPrevented?: boolean };
    if (!e?.defaultPrevented) interno(event);
  };
};

/**
 * Fusiona las props del componente con las del elemento que trajo el consumidor.
 *
 * `fijas` son las que el componente necesita para funcionar (rol, `aria-*` de estado, `type` de un
 * botón): se aplican al final y no se pueden pisar. Sin eso, un `render` descuidado convierte un
 * control accesible en un `<div>` mudo y nada lo avisa.
 */
export const mergeSlotProps = (
  propias: SlotProps,
  delConsumidor: SlotProps,
  fijas: SlotProps = {}
): SlotProps => {
  const out: SlotProps = { ...propias };

  for (const [clave, valor] of Object.entries(delConsumidor)) {
    const mia = out[clave];
    if (clave === "className") out[clave] = joinClasses(String(mia ?? ""), String(valor ?? ""));
    else if (clave === "style") out[clave] = { ...(mia as object), ...(valor as object) };
    else if (esHandler(clave, valor)) out[clave] = chainHandlers(valor, mia as never);
    else out[clave] = valor;
  }

  // Una `fija` en `undefined` NO borra: el componente la arma con spread condicional o la deja
  // en `undefined` cuando no aplica, y pisar con eso tiraría lo que se acababa de fusionar. Pasó:
  // `onClick: undefined` (botón no apagado) borraba los dos handlers encadenados.
  for (const [clave, valor] of Object.entries(fijas)) {
    if (valor !== undefined) out[clave] = valor;
  }
  return out;
};

/**
 * Lo que el consumidor puede pasar en `render`: un elemento ya armado, o una función que recibe
 * las props calculadas y devuelve el elemento. La función sirve cuando hay que repartirlas a mano
 * (un componente que no reenvía lo que no conoce).
 */
export type KapiRender = ReactElement | ((props: SlotProps) => ReactElement);

/**
 * Produce el elemento final: el del consumidor si pasó `render`, o el que arma `propio`.
 *
 * Las props del componente se fusionan con las del elemento recibido por `mergeSlotProps`, así el
 * `render` hereda exactamente las mismas reglas que el passthrough nativo y no estrena otra
 * filosofía. `fijas` son las que el componente necesita para funcionar y no se negocian.
 */
export const renderSlot = (
  render: KapiRender | undefined,
  propias: SlotProps,
  fijas: SlotProps,
  propio: (props: SlotProps) => ReactElement
): ReactElement => {
  // Las TRES ramas arman las props con `mergeSlotProps`, nunca con un spread suelto. Un spread
  // aplica las `fijas` en `undefined` y borra lo que se acababa de fusionar: el bug ya documentado
  // arriba vivía también acá, porque el arreglo se aplicó sólo a `mergeSlotProps` y las otras dos
  // ramas lo reimplementaban a mano. Una regla escrita dos veces se arregla una sola.
  const conFijas = (deLConsumidor: SlotProps) => mergeSlotProps(propias, deLConsumidor, fijas);

  if (render === undefined) return propio(conFijas({}));
  if (typeof render === "function") return render(conFijas({}));
  if (!isValidElement(render)) return propio(conFijas({}));
  return cloneElement(render, conFijas((render.props ?? {}) as SlotProps));
};
