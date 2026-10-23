import { createCheckControl, type KapiCheckControlProps } from "./checkControl";

export type KapiRadioProps = KapiCheckControlProps;

/** Radio (`.kapi-check`). Agrupá con el mismo `name`. Props nativas al `<input>`; `className` a la etiqueta. */
export const KapiRadio = createCheckControl("radio", "KapiRadio");
