import { defineToneFamilies } from "@kapiuara/ui";

/**
 * Familias de tono del demo. Es lo que haría un front con sus colores propios: las declara una vez
 * (`defineToneFamilies` conserva los nombres como literales) y se las pasa a `KapiShell`.
 *
 *  - `ocean` define las dos mitades a mano: el azul oscuro de siempre sobre fondo claro y uno claro
 *    sobre fondo oscuro.
 *  - `ember` sólo define el color claro: el oscuro se adapta solo hasta ser legible.
 */
export const DEMO_TONE_FAMILIES = defineToneFamilies({
  ocean: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" }
});

// Ampliación de módulo: lo que hace `tone="ocean"` un valor válido y autocompletable en el
// compilador. Es el mismo texto que el README le pide a una app, contra el nombre del paquete.
declare module "@kapiuara/ui" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- así se declara en la app
  interface KapiCustomTones extends Record<keyof typeof DEMO_TONE_FAMILIES, true> {}
}
